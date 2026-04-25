from fastapi import APIRouter, Query
from app.db.db import SessionDep
from app.repositories import graph as graph_repo
from app.schemas.graph import GraphExportModel

router = APIRouter(prefix="/graph", tags=["graph"])

@router.get("", response_model=GraphExportModel)
async def get_full_graph(
    session: SessionDep,
    collection_id: int | None = Query(None),
    document_id: int | None = Query(None),
) -> GraphExportModel:
    graph_data = await graph_repo.fetch_filtered_graph(
        session, collection_id=collection_id, document_id=document_id
    )
    return GraphExportModel.model_validate(graph_data)
