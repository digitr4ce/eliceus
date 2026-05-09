from fastapi import APIRouter

from app.api.v1.endpoints import (
    annotations,
    collections,
    document_parts,
    documents,
    embeddings,
    entities,
    events,
    graph,
    links,
    spans,
)

api_router = APIRouter()
api_router.include_router(collections.router)
api_router.include_router(documents.router)
api_router.include_router(document_parts.router)
api_router.include_router(spans.router)
api_router.include_router(entities.router)
api_router.include_router(events.router)
api_router.include_router(links.router)
api_router.include_router(graph.router)
api_router.include_router(annotations.router)
api_router.include_router(embeddings.router)
