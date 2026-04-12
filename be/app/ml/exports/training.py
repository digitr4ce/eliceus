"""ML training format exports.

Supports BIO/IOB2 tagging, instruction-tuning JSONL, and spaCy training format.
"""

import json
from typing import Any

from app.ml.exports.base import ExportStrategy


class BIOExport(ExportStrategy):
    """Export as BIO/IOB2 tagged text for NER training.

    Each token is on its own line: TOKEN\tLABEL
    Sentences separated by blank lines.
    """

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        document_text: str = kwargs.get("document_text", "")
        if not document_text:
            return ""

        # Simple character-level BIO tagging
        # In production, you'd tokenize properly; here we do char-level for simplicity
        lines: list[str] = []
        spans = []

        for entity in data.get("entities", []):
            spans.append((entity["start_offset"], entity["end_offset"], entity["type"]))
        for event in data.get("events", []):
            spans.append((event["start_offset"], event["end_offset"], event["type"]))

        spans.sort(key=lambda s: s[0])

        i = 0
        while i < len(document_text):
            char = document_text[i]
            if char == "\n":
                lines.append("")
                i += 1
                continue

            label = "O"
            for start, end, span_type in spans:
                if start <= i < end:
                    if i == start:
                        label = f"B-{span_type}"
                    else:
                        label = f"I-{span_type}"
                    break

            lines.append(f"{char}\t{label}")
            i += 1

        return "\n".join(lines)

    @property
    def format_name(self) -> str:
        return "bio"

    @property
    def content_type(self) -> str:
        return "text/plain"

    @property
    def file_extension(self) -> str:
        return "bio"


class JSONLExport(ExportStrategy):
    """Export as JSONL for instruction-tuning.

    Each line is a JSON object with "messages" key:
    {"messages": [{"role": "system", ...}, {"role": "user", ...}, {"role": "assistant", ...}]}
    """

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        document_text: str = kwargs.get("document_text", "")
        prompt_template: str = kwargs.get("prompt_template", "")
        instructions: str = kwargs.get("instructions", "")

        system_msg = {
            "role": "system",
            "content": "You are a knowledge graph extraction assistant. " + instructions,
        }

        user_msg = {
            "role": "user",
            "content": document_text,
        }

        assistant_content = json.dumps(data, ensure_ascii=False)
        assistant_msg = {
            "role": "assistant",
            "content": assistant_content,
        }

        example = {"messages": [system_msg, user_msg, assistant_msg]}
        return json.dumps(example, ensure_ascii=False)

    @property
    def format_name(self) -> str:
        return "jsonl"

    @property
    def content_type(self) -> str:
        return "application/x-jsonlines"

    @property
    def file_extension(self) -> str:
        return "jsonl"


class SpaCyExport(ExportStrategy):
    """Export as spaCy training format (JSON).

    Format: {"texts": [...], "annotations": [{"spans": [...]}]}
    """

    async def export(self, data: dict[str, Any], **kwargs: Any) -> str:
        document_text: str = kwargs.get("document_text", "")

        texts = [document_text]
        annotations = {
            "spans": [
                {
                    "start": span["start_offset"],
                    "end": span["end_offset"],
                    "label": span["type"],
                }
                for span in data.get("entities", [])
            ]
            + [
                {
                    "start": span["start_offset"],
                    "end": span["end_offset"],
                    "label": span["type"],
                }
                for span in data.get("events", [])
            ],
        }

        spacy_data = {
            "texts": texts,
            "annotations": [annotations],
        }

        return json.dumps(spacy_data, indent=2, ensure_ascii=False)

    @property
    def format_name(self) -> str:
        return "spacy"

    @property
    def content_type(self) -> str:
        return "application/json"

    @property
    def file_extension(self) -> str:
        return "spacy.json"
