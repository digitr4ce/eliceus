from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from app.api.deps import get_document_part_or_404
from app.db.db import SessionDep
from app.models import Event
from app.schemas import EventFromSpanCreate, EventRead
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
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return event
