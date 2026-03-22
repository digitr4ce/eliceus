from fastapi import APIRouter

from app.api.v1.endpoints import documents, entities, events, links, spans, graph

api_router = APIRouter()
api_router.include_router(documents.router)
api_router.include_router(spans.router)
api_router.include_router(entities.router)
api_router.include_router(events.router)
api_router.include_router(links.router)
api_router.include_router(graph.router)
