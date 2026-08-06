from typing import Any
from pydantic import BaseModel

class NodeModel(BaseModel):
    id: str
    label: str
    text: str | None = None
    properties: dict[str, Any] = {}

class EdgeModel(BaseModel):
    id: str
    label: str
    start_id: str
    end_id: str
    properties: dict[str, Any] = {}

class GraphExportModel(BaseModel):
    nodes: list[NodeModel]
    edges: list[EdgeModel]

class CypherQueryRequest(BaseModel):
    query: str
    params: dict[str, Any] = {}

class CypherQueryResponse(BaseModel):
    graph: GraphExportModel | None = None
    rows: list[Any] = []
