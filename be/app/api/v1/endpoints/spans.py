from fastapi import APIRouter, HTTPException

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Span
from app.schemas import SpanCreate, SpanRead
from app.services import knowledge

router = APIRouter(prefix="/spans", tags=["spans"])


@router.post("", response_model=SpanRead)
async def create_span(payload: SpanCreate, session: SessionDep) -> Span:
    await get_document_or_404(session, payload.document_id)
    try:
        span = await knowledge.create_span(
            session,
            document_id=payload.document_id,
            start_offset=payload.start_offset,
            end_offset=payload.end_offset,
            text=payload.text,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return span
