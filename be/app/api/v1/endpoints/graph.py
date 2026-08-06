from fastapi import APIRouter, HTTPException, Query
from app.db.db import SessionDep
from app.repositories import graph as graph_repo
from app.schemas.graph import CypherQueryRequest, CypherQueryResponse, GraphExportModel

router = APIRouter(prefix="/graph", tags=["graph"])

@router.get("", response_model=GraphExportModel)
async def get_full_graph(
    session: SessionDep,
    collection_id: int | None = Query(None),
    document_id: int | None = Query(None),
) -> GraphExportModel:
    graph_data = await graph_repo.fetch_graph(
        session, collection_id=collection_id, document_id=document_id
    )
    return GraphExportModel.model_validate(graph_data)

@router.post("/cypher", response_model=CypherQueryResponse)
async def run_cypher_query(
    body: CypherQueryRequest,
    session: SessionDep,
) -> CypherQueryResponse:
    try:
        result = await graph_repo.run_cypher_query(session, body.query, body.params or None)
    except Exception as exc:
        detail = str(exc)
        marker = detail.find(">: ")
        clean = detail[marker + 3:] if marker != -1 else detail
        sql_marker = clean.find("\n[SQL:")
        if sql_marker != -1:
            clean = clean[:sql_marker]
        raise HTTPException(status_code=400, detail=f"Cypher error: {clean}") from exc
    return CypherQueryResponse.model_validate(result)
