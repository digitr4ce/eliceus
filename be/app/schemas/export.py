from typing import Literal

from pydantic import BaseModel


class ExportRequest(BaseModel):
    format: Literal[
        "json", "csv", "parquet",
        "bio", "jsonl", "spacy",
        "graphml", "graphson", "cypher",
        "custom",
    ] = "json"
    template: str | None = None  # Only used for "custom" format
    include_spans: bool = True
    include_entities: bool = True
    include_events: bool = True
    include_relations: bool = True
