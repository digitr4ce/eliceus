"""Extraction task using the ML provider registry.

This module replaces the old ai/workflow.py extraction logic, using the
provider-agnostic MLModelProvider interface so extraction works with
OpenAI-compatible APIs, local llama.cpp models, or any future provider.
"""

from typing import Any, Literal

from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel

from app.core.config import settings
from app.ml.base import MLModelProvider
from app.models.ai_config import AIConfig
from app.schemas.extraction import ExtractionOutput

# ---------------------------------------------------------------------------
# Default prompt template
# ---------------------------------------------------------------------------

DEFAULT_PROMPT_TEMPLATE = """You are a knowledge graph extraction assistant. Analyze the document below and extract entities, events, and their relationships.

## Entity Types to Extract
{entity_types}

## Event Types to Extract
{event_types}

## Instructions
{instructions}

## Document
{document}

## Output Format
Return a JSON object with this exact structure:
{{
  "entities": [
    {{"label": "extracted text", "type": "entity type", "start_offset": 0, "end_offset": 0}}
  ],
  "events": [
    {{"label": "extracted text", "type": "event type", "start_offset": 0, "end_offset": 0}}
  ],
  "relations": [
    {{"source": "entity or event label", "target": "entity or event label", "relation": "relation type"}}
  ]
}}

Rules:
- start_offset and end_offset are character positions in the document text (0-indexed)
- Only extract types listed above
- Be precise with text boundaries
- If no items found for a category, return an empty array"""


# ---------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------


class ExtractionState(BaseModel):
    document_body: str = ""
    config: Any  # AIConfig (avoid circular import)
    prompt: str = ""
    extraction: ExtractionOutput | None = None
    validation_errors: list[str] = []
    retry_count: int = 0
    warnings: list[str] = []


# ---------------------------------------------------------------------------
# Prompt builder
# ---------------------------------------------------------------------------


def _build_prompt(config: AIConfig, document_body: str) -> str:
    template = config.prompt_template or DEFAULT_PROMPT_TEMPLATE
    entity_types_list = (
        "\n".join(f"- {t}" for t in config.entity_types)
        if config.entity_types
        else "- None specified"
    )
    event_types_list = (
        "\n".join(f"- {t}" for t in config.event_types)
        if config.event_types
        else "- None specified"
    )
    instructions = config.instructions or "Extract all relevant entities and events."
    return template.format(
        entity_types=entity_types_list,
        event_types=event_types_list,
        instructions=instructions,
        document=document_body or "No document provided.",
    )


# ---------------------------------------------------------------------------
# Nodes
# ---------------------------------------------------------------------------


def build_prompt_node(state: dict) -> dict:
    config: AIConfig = state["config"]
    prompt = _build_prompt(config, state["document_body"])
    return {"prompt": prompt}


async def extract_node(state: dict) -> dict:
    provider: MLModelProvider = state["provider"]

    messages = [
        SystemMessage(
            content="You are a knowledge graph extraction assistant. Always respond with valid JSON matching the required schema."
        ),
        HumanMessage(content=state["prompt"]),
    ]

    if state["validation_errors"] and state["retry_count"] > 0:
        feedback = "\n".join(f"- {e}" for e in state["validation_errors"])
        messages.append(
            HumanMessage(
                content=f"The previous extraction had validation errors. Please fix them:\n{feedback}"
            )
        )

    extraction = await provider.generate(
        [m.model_dump() if hasattr(m, "model_dump") else {"role": m.type, "content": m.content} for m in messages],
        response_schema=ExtractionOutput,
    )
    return {"extraction": extraction}


def validate_node(state: dict) -> dict:
    errors: list[str] = []
    warnings: list[str] = []
    extraction: ExtractionOutput | None = state["extraction"]
    doc_len = len(state["document_body"])

    if not extraction:
        return {"validation_errors": ["No extraction produced."], "warnings": warnings}

    for i, e in enumerate(extraction.entities):
        if e.start_offset < 0:
            errors.append(f"Entity '{e.label}' has negative start_offset.")
        if e.end_offset > doc_len:
            errors.append(
                f"Entity '{e.label}' has end_offset ({e.end_offset}) beyond document length ({doc_len})."
            )
        if e.start_offset >= e.end_offset:
            errors.append(f"Entity '{e.label}' has start_offset >= end_offset.")

    for i, e in enumerate(extraction.events):
        if e.start_offset < 0:
            errors.append(f"Event '{e.label}' has negative start_offset.")
        if e.end_offset > doc_len:
            errors.append(
                f"Event '{e.label}' has end_offset ({e.end_offset}) beyond document length ({doc_len})."
            )
        if e.start_offset >= e.end_offset:
            errors.append(f"Event '{e.label}' has start_offset >= end_offset.")

    entity_labels = {e.label for e in extraction.entities}
    event_labels = {e.label for e in extraction.events}
    all_labels = entity_labels | event_labels

    for r in extraction.relations:
        if r.source not in all_labels:
            warnings.append(
                f"Relation source '{r.source}' not found in extracted entities/events."
            )
        if r.target not in all_labels:
            warnings.append(
                f"Relation target '{r.target}' not found in extracted entities/events."
            )

    return {"validation_errors": errors, "warnings": warnings}


# ---------------------------------------------------------------------------
# Routing
# ---------------------------------------------------------------------------


def route_after_validation(state: dict) -> Literal["extract", "__end__"]:
    if state["validation_errors"] and state["retry_count"] < settings.AI_MAX_RETRIES:
        return "extract"
    return "__end__"


# ---------------------------------------------------------------------------
# Graph assembly
# ---------------------------------------------------------------------------


def build_extraction_graph() -> StateGraph:
    graph = StateGraph(ExtractionState)
    graph.add_node("build_prompt", build_prompt_node)
    graph.add_node("extract", extract_node)
    graph.add_node("validate", validate_node)

    graph.add_edge(START, "build_prompt")
    graph.add_edge("build_prompt", "extract")
    graph.add_edge("extract", "validate")
    graph.add_conditional_edges(
        "validate",
        route_after_validation,
        {"extract": "extract", "__end__": END},
    )

    return graph


_extraction_graph = build_extraction_graph()
extraction_workflow = _extraction_graph.compile()


async def run_extraction(config: AIConfig, document_body: str) -> dict:
    """Run the extraction workflow using the provider resolved from config."""
    from app.ml.registry import build_provider_from_config

    provider = build_provider_from_config(config)

    result = await extraction_workflow.ainvoke(
        {
            "document_body": document_body,
            "config": config,
            "prompt": "",
            "extraction": None,
            "validation_errors": [],
            "retry_count": 0,
            "warnings": [],
            "provider": provider,
        }
    )
    return result
