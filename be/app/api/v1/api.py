from fastapi import APIRouter

from app.api.v1.endpoints import (
    ai_config,
    documents,
    entities,
    events,
    export,
    extraction,
    graph,
    links,
    models,
    spans,
)

api_router = APIRouter()
api_router.include_router(documents.router)
api_router.include_router(spans.router)
api_router.include_router(entities.router)
api_router.include_router(events.router)
api_router.include_router(links.router)
api_router.include_router(graph.router)
api_router.include_router(ai_config.router)
api_router.include_router(extraction.router)
api_router.include_router(models.router)
api_router.include_router(export.router)
