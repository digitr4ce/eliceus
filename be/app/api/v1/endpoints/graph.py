from fastapi import APIRouter
from app.db.db import SessionDep
from app.repositories import graph as graph_repo
from app.schemas.graph import GraphExportModel

router = APIRouter(prefix="/graph", tags=["graph"])

@router.get("", response_model=GraphExportModel)
async def get_full_graph(session: SessionDep) -> GraphExportModel:
    graph_data = await graph_repo.fetch_full_graph(session)
    return GraphExportModel.model_validate(graph_data)
