import json
from typing import AsyncIterable

from fastapi import APIRouter, HTTPException
from fastapi.sse import EventSourceResponse

from app.api.deps import get_collection_or_404
from app.db.db import SessionDep
from app.models import Collection, Entity, Event
from app.repositories import collections as coll_repo
from app.repositories import documents as doc_repo
from app.repositories import graph
from app.schemas import (
    CollectionCreate,
    CollectionRead,
    CollectionUpdate,
    ExtractionRequest,
    ExtractionResponse,
    ExtractionStreamEvent,
)
from app.services import knowledge

router = APIRouter(prefix="/collections", tags=["collections"])

# TODO: This function feels kinda useless. Look over the standards in FastAPI. I might create a standards doc for eliceus.
def _collection_to_read(collection: Collection) -> CollectionRead:
    return CollectionRead(
        id=collection.id,
        title=collection.title,
        description=collection.description,
        metadata=collection.metadata_,
        provider=collection.provider,
        endpoint=collection.endpoint,
        model=collection.model,
        entity_types=collection.entity_types,
        event_types=collection.event_types,
        instructions=collection.instructions,
        prompt_template=collection.prompt_template,
        api_key_masked=knowledge.get_collection_masked_key(collection),
        created_at=collection.created_at,
    )


@router.get("", response_model=list[CollectionRead])
async def list_collections(
    session: SessionDep, limit: int = 50, offset: int = 0
) -> list[CollectionRead]:
    results = await coll_repo.list_collections(session, limit=limit, offset=offset)
    return [_collection_to_read(c) for c in results]


@router.post("", response_model=CollectionRead)
async def create_collection(payload: CollectionCreate, session: SessionDep) -> CollectionRead:
    collection = await knowledge.create_collection(
        session,
        title=payload.title,
        description=payload.description,
        metadata=payload.metadata,
        provider=payload.provider,
        api_key=payload.api_key,
        endpoint=payload.endpoint,
        model=payload.model,
        entity_types=payload.entity_types,
        event_types=payload.event_types,
        instructions=payload.instructions,
        prompt_template=payload.prompt_template,
    )
    return _collection_to_read(collection)


@router.get("/{collection_id}", response_model=CollectionRead)
async def get_collection(collection_id: int, session: SessionDep) -> CollectionRead:
    collection = await get_collection_or_404(session, collection_id)
    return _collection_to_read(collection)


@router.put("/{collection_id}", response_model=CollectionRead)
async def update_collection(
    collection_id: int, payload: CollectionUpdate, session: SessionDep
) -> CollectionRead:
    collection = await get_collection_or_404(session, collection_id)
    updates = payload.model_dump(exclude_unset=True)
    collection = await knowledge.update_collection(session, collection, **updates)
    return _collection_to_read(collection)


@router.delete("/{collection_id}", status_code=204)
async def delete_collection(collection_id: int, session: SessionDep) -> None:
    collection = await get_collection_or_404(session, collection_id)
    await session.delete(collection)
    await session.commit()


@router.get("/{collection_id}/documents", response_model=list)
async def list_collection_documents(
    collection_id: int, session: SessionDep, limit: int = 50, offset: int = 0
):
    await get_collection_or_404(session, collection_id)
    from app.schemas.document import DocumentRead

    docs = await doc_repo.list_documents_for_collection(
        session, collection_id, limit=limit, offset=offset
    )
    return docs


@router.get("/{collection_id}/entities", response_model=list[Entity])
async def list_collection_entities(
    collection_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Entity]:
    await get_collection_or_404(session, collection_id)
    return await graph.list_entities_for_collection(
        session, collection_id=collection_id, limit=limit, offset=offset
    )


@router.get("/{collection_id}/events", response_model=list[Event])
async def list_collection_events(
    collection_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Event]:
    await get_collection_or_404(session, collection_id)
    return await graph.list_events_for_collection(
        session, collection_id=collection_id, limit=limit, offset=offset
    )


@router.post("/{collection_id}/extract", response_model=ExtractionResponse)
async def run_extraction(
    collection_id: int, payload: ExtractionRequest, session: SessionDep
) -> ExtractionResponse:
    collection = await get_collection_or_404(session, collection_id)
    try:
        result = await knowledge.run_extraction(
            session, collection, payload.document_part_id
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return ExtractionResponse(**result)


@router.post("/{collection_id}/extract/stream", response_class=EventSourceResponse)
async def stream_extraction(
    collection_id: int, payload: ExtractionRequest, session: SessionDep
) -> AsyncIterable[ExtractionStreamEvent]:
    collection = await get_collection_or_404(session, collection_id)
    async for event in knowledge.run_extraction_stream(session, collection, payload.document_part_id):
        yield event
