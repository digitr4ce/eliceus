from fastapi import HTTPException

from app.db.db import SessionDep
from app.models import Collection, Document, DocumentPart, Entity, Event, Span
from app.repositories import (
    collections,
    document_parts,
    documents,
    entities,
    events,
    spans,
)


# TODO: This is really similar code. Simplify.
async def get_collection_or_404(session: SessionDep, collection_id: int) -> Collection:
    collection = await collections.get_collection(session, collection_id)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found.")
    return collection


async def get_document_or_404(session: SessionDep, document_id: int) -> Document:
    document = await documents.get_document(session, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    return document


async def get_document_part_or_404(session: SessionDep, part_id: int) -> DocumentPart:
    part = await document_parts.get_document_part(session, part_id)
    if not part:
        raise HTTPException(status_code=404, detail="Document part not found.")
    return part


async def get_entity_or_404(
    session: SessionDep, entity_id: int, detail: str = "Entity not found."
) -> Entity:
    entity = await entities.get_entity(session, entity_id)
    if not entity:
        raise HTTPException(status_code=404, detail=detail)
    return entity


async def get_event_or_404(
    session: SessionDep, event_id: int, detail: str = "Event not found."
) -> Event:
    event = await events.get_event(session, event_id)
    if not event:
        raise HTTPException(status_code=404, detail=detail)
    return event


async def get_span_or_404(
    session: SessionDep, span_id: int, detail: str = "Span not found."
) -> Span:
    span = await spans.get_span(session, span_id)
    if not span:
        raise HTTPException(status_code=404, detail=detail)
    return span


async def get_collection_for_document_part_or_404(
    session: SessionDep, part_id: int
) -> Collection:
    part = await get_document_part_or_404(session, part_id)
    doc = await get_document_or_404(session, part.document_id)
    return await get_collection_or_404(session, doc.collection_id)
