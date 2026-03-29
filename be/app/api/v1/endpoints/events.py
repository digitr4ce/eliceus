from fastapi import APIRouter, HTTPException

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Event
from app.schemas import EventFromSpanCreate, EventRead
from app.services import knowledge

router = APIRouter(prefix="/events", tags=["events"])


@router.post("", response_model=EventRead)
async def create_event(
    payload: EventFromSpanCreate, session: SessionDep
) -> Event:
    await get_document_or_404(session, payload.document_id)
    try:
        event = await knowledge.create_event_from_span(
            session=session,
            document_id=payload.document_id,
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
