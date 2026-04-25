from typing import Any
from pydantic import BaseModel

class NodeModel(BaseModel):
    id: int
    label: str
    text: str | None = None
    properties: dict[str, Any] = {}

class EdgeModel(BaseModel):
    id: int
    label: str
    start_id: int
    end_id: int
    properties: dict[str, Any] = {}

class GraphExportModel(BaseModel):
    nodes: list[NodeModel]
    edges: list[EdgeModel]
