from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from app.api.deps import (
    get_collection_for_document_part_or_404,
    get_document_part_or_404,
    get_event_or_404,
)
from app.db.db import SessionDep
from app.models import Event, Span
from app.repositories import events as event_repo
from app.repositories import graph as graph_repo
from app.schemas import EventFromSpanCreate, EventRead, EventUpdate
from app.services import knowledge

router = APIRouter(prefix="/events", tags=["events"])


@router.get("", response_model=list[EventRead])
async def list_events(
    session: SessionDep,
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> list[Event]:
    result = await session.execute(
        select(Event).order_by(Event.id.desc()).offset(offset).limit(limit)
    )
    return list(result.scalars().all())


@router.post("", response_model=EventRead)
async def create_event(payload: EventFromSpanCreate, session: SessionDep) -> Event:
    await get_document_part_or_404(session, payload.document_part_id)
    try:
        event = await knowledge.create_event_from_span(
            session=session,
            document_part_id=payload.document_part_id,
            start_offset=payload.start_offset,
            end_offset=payload.end_offset,
            text=payload.text,
            label=payload.label,
            type=payload.type,
            properties=payload.properties,
            embedding=payload.embedding,
            from_entity_id=payload.from_entity_id,
            to_entity_id=payload.to_entity_id,
            involved_entity_ids=payload.involved_entity_ids,
        )
        await session.commit()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return event


@router.get("/{event_id}", response_model=EventRead)
async def get_event(event_id: int, session: SessionDep) -> Event:
    return await get_event_or_404(session, event_id)


@router.put("/{event_id}", response_model=EventRead)
async def update_event(
    event_id: int, payload: EventUpdate, session: SessionDep
) -> Event:
    event = await get_event_or_404(session, event_id)
    updates = payload.model_dump(exclude_unset=True)
    result = await event_repo.update_event(
        session,
        event,
        label=updates.get("label"),
        type=updates.get("type"),
        properties=updates.get("properties"),
    )
    if "type" in updates and updates["type"]:
        span_result = await session.execute(
            select(Span).where(Span.event_id == event_id).limit(1)
        )
        span = span_result.scalar_one_or_none()
        if span:
            collection = await get_collection_for_document_part_or_404(
                session, span.document_part_id
            )
            await knowledge._ensure_type_on_collection(
                session, collection, updates["type"], "event_types"
            )
    if "involved_entity_ids" in updates:
        current_ids = await graph_repo.get_involved_entity_ids_for_event(session, event_id)
        new_ids = set(updates["involved_entity_ids"])
        for eid in new_ids - set(current_ids):
            await graph_repo.ensure_entity_node(session, eid)
            await graph_repo.create_event_involves(session, event_id, eid)
        for eid in set(current_ids) - new_ids:
            await graph_repo.delete_event_involves(session, event_id, eid)
        await session.commit()
    return result


@router.delete("/{event_id}", status_code=204)
async def delete_event(event_id: int, session: SessionDep) -> None:
    event = await get_event_or_404(session, event_id)
    await event_repo.delete_event(session, event)
