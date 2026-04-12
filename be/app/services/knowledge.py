import re
import tempfile
from pathlib import Path

from langchain_community.document_loaders import (
    TextLoader,
    UnstructuredHTMLLoader,
    UnstructuredMarkdownLoader,
)
from sqlalchemy.ext.asyncio import AsyncSession

from app.ml.tasks.extraction import run_extraction
from app.core.crypto import decrypt, encrypt
from app.models import AIConfig, Document, Entity, Event, Span
from app.repositories import ai_config as ai_config_repo
from app.repositories import graph, spans


_RELATION_RE = re.compile(r"^[A-Z_][A-Z0-9_]*$")


def _validate_offsets(start_offset: int, end_offset: int) -> None:
    if start_offset < 0 or end_offset <= start_offset:
        raise ValueError("Invalid selection offsets.")


async def _create_span_record(
    session: AsyncSession,
    document_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
) -> Span:
    _validate_offsets(start_offset, end_offset)
    span = Span(
        document_id=document_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )
    session.add(span)
    await session.flush()
    return span


async def create_document(
    session: AsyncSession, title: str | None, body: str
) -> Document:
    document = Document(title=title, body=body)
    session.add(document)
    await session.flush()
    await graph.ensure_document_node(session, document.id)
    await session.commit()
    await session.refresh(document)
    return document


async def update_document(
    session: AsyncSession, document: Document, title: str | None, body: str
) -> Document:
    document.title = title
    document.body = body
    session.add(document)
    await session.commit()
    await session.refresh(document)
    return document


def load_file_content(file_path: Path, filename: str) -> str:
    suffix = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    loader_map = {
        "txt": TextLoader,
        "md": UnstructuredMarkdownLoader,
        "markdown": UnstructuredMarkdownLoader,
        "html": UnstructuredHTMLLoader,
        "htm": UnstructuredHTMLLoader,
    }
    loader_cls = loader_map.get(suffix)
    if not loader_cls:
        raise ValueError(f"Unsupported file type: .{suffix}")
    loader = loader_cls(str(file_path))
    documents = loader.load()
    return "\n".join(doc.page_content for doc in documents)


async def upload_document(
    session: AsyncSession, file_content: bytes, filename: str
) -> Document:
    suffix = Path(filename).suffix.lower()
    if suffix not in (".txt", ".md", ".markdown", ".html", ".htm"):
        raise ValueError(f"Unsupported file type: {suffix}")
    title = Path(filename).stem or None
    with tempfile.NamedTemporaryFile(
        delete=False, suffix=suffix, prefix="eliceus_upload_"
    ) as tmp:
        tmp.write(file_content)
        tmp_path = Path(tmp.name)
    try:
        body = load_file_content(tmp_path, filename)
    finally:
        tmp_path.unlink(missing_ok=True)
    return await create_document(session, title=title, body=body)


async def create_span(
    session: AsyncSession,
    document_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
) -> Span:
    span = await _create_span_record(
        session,
        document_id=document_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )
    await session.commit()
    await session.refresh(span)
    return span


async def create_entity_from_span(
    session: AsyncSession,
    document_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
    label: str | None,
    type: str | None,
    properties: dict | None,
    embedding: list[float] | None,
) -> Entity:
    span = await _create_span_record(
        session,
        document_id=document_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )

    entity = Entity(
        label=label or text,
        type=type,
        properties=properties,
        embedding=embedding,
    )
    session.add(entity)
    await session.flush()

    await graph.ensure_document_node(session, document_id)
    await graph.ensure_entity_node(session, entity.id)
    await graph.create_mentions_edge(
        session,
        document_id=document_id,
        entity_id=entity.id,
        span_id=span.id,
        start_offset=start_offset,
        end_offset=end_offset,
    )
    await session.commit()
    await session.refresh(entity)
    return entity


async def create_event_from_span(
    session: AsyncSession,
    document_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
    label: str | None,
    type: str | None,
    properties: dict | None,
    embedding: list[float] | None,
) -> Event:
    await _create_span_record(
        session,
        document_id=document_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )

    span_matches = await spans.list_spans_in_range(
        session, document_id, start_offset, end_offset
    )
    entity_ids = await graph.get_entity_ids_for_spans(
        session, document_id, [match.id for match in span_matches]
    )
    if not entity_ids:
        raise ValueError("Event requires at least one entity within the selection.")

    event = Event(
        label=label or text,
        type=type,
        properties=properties,
        embedding=embedding,
    )
    session.add(event)
    await session.flush()

    await graph.ensure_document_node(session, document_id)
    await graph.ensure_event_node(session, event.id)
    await graph.create_event_occurs_in(session, event.id, document_id)
    for entity_id in entity_ids:
        await graph.ensure_entity_node(session, entity_id)
        await graph.create_event_involves(session, event.id, entity_id)

    await session.commit()
    await session.refresh(event)
    return event


async def create_link(
    session: AsyncSession,
    from_type: str,
    from_id: int,
    to_type: str,
    to_id: int,
    relation: str,
) -> None:
    if not _RELATION_RE.match(relation):
        raise ValueError("Invalid relation name.")

    type_map = {
        "entity": "Entity",
        "event": "Event",
        "document": "Document",
    }
    from_label = type_map.get(from_type.lower())
    to_label = type_map.get(to_type.lower())
    if not from_label or not to_label:
        raise ValueError("Invalid node type.")

    await graph.create_relation(session, from_label, from_id, to_label, to_id, relation)
    await session.commit()


async def get_or_create_ai_config(session: AsyncSession, document_id: int) -> AIConfig:
    config = await ai_config_repo.get_ai_config(session, document_id)
    if config:
        return config
    config = AIConfig(document_id=document_id)
    config = await ai_config_repo.create_ai_config(session, config)
    await session.commit()
    await session.refresh(config)
    return config


def _ai_config_to_read(config: AIConfig) -> dict:
    return {
        "id": config.id,
        "document_id": config.document_id,
        "provider": config.provider,
        "api_endpoint": config.api_endpoint,
        "has_api_key": bool(config.api_key_encrypted),
        "model": config.model,
        "prompt_template": config.prompt_template,
        "entity_types": config.entity_types,
        "event_types": config.event_types,
        "instructions": config.instructions,
        "created_at": config.created_at,
        "updated_at": config.updated_at,
    }


async def save_ai_config(
    session: AsyncSession,
    document_id: int,
    provider: str | None = None,
    api_endpoint: str | None = None,
    api_key: str | None = None,
    model: str | None = None,
    prompt_template: str | None = None,
    entity_types: list[str] | None = None,
    event_types: list[str] | None = None,
    instructions: str | None = None,
) -> AIConfig:
    config = await ai_config_repo.get_ai_config(session, document_id)
    if not config:
        config = AIConfig(document_id=document_id)

    if provider is not None:
        config.provider = provider
    if api_endpoint is not None:
        config.api_endpoint = api_endpoint
    if api_key is not None:
        config.api_key_encrypted = encrypt(api_key) if api_key else None
    elif api_key == "" and config.api_key_encrypted is not None:
        # Explicitly clear the key
        config.api_key_encrypted = None
    if model is not None:
        config.model = model
    if prompt_template is not None:
        config.prompt_template = prompt_template
    if entity_types is not None:
        config.entity_types = entity_types
    if event_types is not None:
        config.event_types = event_types
    if instructions is not None:
        config.instructions = instructions

    if config.id is None:
        config = await ai_config_repo.create_ai_config(session, config)
    else:
        config = await ai_config_repo.update_ai_config(session, config)
    await session.commit()
    await session.refresh(config)
    return config


async def delete_ai_config(session: AsyncSession, document_id: int) -> None:
    await ai_config_repo.delete_ai_config(session, document_id)
    await session.commit()


async def perform_extraction(session: AsyncSession, document: Document) -> dict:
    config = await get_or_create_ai_config(session, document.id)

    # API key is only required for OpenAI-compatible providers
    # Local models don't need an API key
    if config.provider in ("auto", "openai_api") and not config.api_key_encrypted:
        # For auto mode, check if we'd fall back to OpenAI without a key
        if not config.api_endpoint or not config.api_endpoint.startswith("http"):
            if not config.model.endswith(".gguf"):
                raise ValueError(
                    "No API key configured for this document. "
                    "Provide an API key for OpenAI models, or switch to a local model."
                )

    result = await run_extraction(config, document.body)

    extraction = result.get("extraction")
    warnings = result.get("warnings", [])
    validation_errors = result.get("validation_errors", [])

    if validation_errors:
        warnings.extend(f"Validation: {e}" for e in validation_errors)

    if not extraction:
        return {
            "entities": [],
            "events": [],
            "relations": [],
            "warnings": warnings or ["No extraction produced."],
        }

    return {
        "entities": [e.model_dump() for e in extraction.entities],
        "events": [e.model_dump() for e in extraction.events],
        "relations": [r.model_dump() for r in extraction.relations],
        "warnings": warnings,
    }
