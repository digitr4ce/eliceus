import json
from typing import AsyncIterable

from fastapi import APIRouter, HTTPException
from fastapi.sse import EventSourceResponse

from app.api.deps import get_collection_or_404
from app.core.crypto import get_masked
from app.db.db import SessionDep
from app.models import Collection, Entity, Event
from app.repositories import collections as coll_repo
from app.repositories import documents as doc_repo
from app.repositories import graph
from app.schemas import (
    ChatRequest,
    ChatStreamEvent,
    CollectionCreate,
    CollectionRead,
    CollectionUpdate,
    EntityFollowUpBatchResponse,
    EntityFollowUpRequest,
    ExtractionRequest,
    ExtractionResponse,
    ExtractionStreamEvent,
    SaveExtractionRequest,
    SaveExtractionResponse,
)
from app.services import knowledge
from sqlalchemy import select
from app.models import Document, DocumentPart, Span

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
        entity_type_colors=collection.entity_type_colors,
        entity_border_color=collection.entity_border_color,
        event_border_color=collection.event_border_color,
        api_key_masked=get_masked(collection.encrypted_api_key),
        embedding_provider=collection.embedding_provider,
        embedding_endpoint=collection.embedding_endpoint,
        embedding_model=collection.embedding_model,
        embedding_api_key_masked=get_masked(collection.encrypted_embedding_api_key),
        created_at=collection.created_at,
    )


@router.get("", response_model=list[CollectionRead])
async def list_collections(
    session: SessionDep, limit: int = 50, offset: int = 0
) -> list[CollectionRead]:
    results = await coll_repo.list_collections(session, limit=limit, offset=offset)
    return [_collection_to_read(c) for c in results]


@router.post("", response_model=CollectionRead)
async def create_collection(
    payload: CollectionCreate, session: SessionDep
) -> CollectionRead:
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
        entity_type_colors=payload.entity_type_colors,
        embedding_provider=payload.embedding_provider,
        embedding_api_key=payload.embedding_api_key,
        embedding_endpoint=payload.embedding_endpoint,
        embedding_model=payload.embedding_model,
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
    # TODO: Implement the infinite loading (?) on the FE. Or rather some sort of search.
    collection_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Entity]:
    await get_collection_or_404(session, collection_id)

    doc_result = await session.execute(
        select(Document.id).where(Document.collection_id == collection_id)
    )
    # TODO: r[0] seems like we could improve this
    doc_ids = [r[0] for r in doc_result.all()]
    if not doc_ids:
        return []

    part_result = await session.execute(
        select(DocumentPart.id).where(DocumentPart.document_id.in_(doc_ids))
    )
    part_ids = [r[0] for r in part_result.all()]
    if not part_ids:
        return []

    span_result = await session.execute(
        select(Span.entity_id)
        .where(Span.document_part_id.in_(part_ids), Span.entity_id.isnot(None))
        .distinct()
    )
    # TODO: Maybe we can get rid of this for r in X.all() pattern. Also profile this for speed.
    entity_ids = [r[0] for r in span_result.all() if r[0] is not None]
    if not entity_ids:
        return []

    result = await session.execute(
        select(Entity)
        .where(Entity.id.in_(entity_ids))
        .order_by(Entity.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


@router.get("/{collection_id}/events", response_model=list[Event])
async def list_collection_events(
    collection_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Event]:
    await get_collection_or_404(session, collection_id)
    # TODO: This is basically all the same logic like for entities. We must extract the common patterns.
    doc_result = await session.execute(
        select(Document.id).where(Document.collection_id == collection_id)
    )
    doc_ids = [r[0] for r in doc_result.all()]
    if not doc_ids:
        return []

    part_result = await session.execute(
        select(DocumentPart.id).where(DocumentPart.document_id.in_(doc_ids))
    )
    part_ids = [r[0] for r in part_result.all()]
    if not part_ids:
        return []

    span_result = await session.execute(
        select(Span.event_id)
        .where(Span.document_part_id.in_(part_ids), Span.event_id.isnot(None))
        .distinct()
    )
    event_ids = [r[0] for r in span_result.all() if r[0] is not None]
    if not event_ids:
        return []

    result = await session.execute(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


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
    async for event in knowledge.run_extraction_stream(
        session, collection, payload.document_part_id
    ):
        yield event


@router.post("/{collection_id}/extract/save", response_model=SaveExtractionResponse)
async def save_extraction_results(
    collection_id: int, payload: SaveExtractionRequest, session: SessionDep
) -> SaveExtractionResponse:
    collection = await get_collection_or_404(session, collection_id)
    try:
        result = await knowledge.save_extraction_results(
            session,
            collection,
            payload.document_part_id,
            {
                "entities": [ent.model_dump() for ent in payload.entities],
                "events": [ev.model_dump() for ev in payload.events],
                "relations": [r.model_dump() for r in payload.relations],
            },
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return SaveExtractionResponse(**result)


@router.post("/{collection_id}/extract/entity-follow-up", response_model=EntityFollowUpBatchResponse)
async def run_entity_follow_up(
    collection_id: int, payload: EntityFollowUpRequest, session: SessionDep
) -> EntityFollowUpBatchResponse:
    collection = await get_collection_or_404(session, collection_id)
    try:
        result = await knowledge.run_entity_follow_up(
            session, collection, payload.document_part_id, payload.event_ids
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return EntityFollowUpBatchResponse(**result)


@router.post("/{collection_id}/chat/stream", response_class=EventSourceResponse)
async def stream_chat(
    collection_id: int,
    payload: ChatRequest,
    session: SessionDep,
) -> AsyncIterable[ChatStreamEvent]:
    collection = await get_collection_or_404(session, collection_id)
    async for event in knowledge.run_chat_stream(
        session,
        collection,
        payload.messages,
        payload.document_part_id,
        top_k=payload.top_k or 5,
    ):
        yield event
