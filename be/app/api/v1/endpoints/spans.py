from fastapi import APIRouter, HTTPException

from app.api.deps import get_document_or_404, get_span_or_404
from app.db.db import SessionDep
from app.models import Span
from app.repositories import spans as span_repo
from app.schemas import SpanCreate, SpanRead, SpanUpdate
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


@router.patch("/{span_id}", response_model=SpanRead)
async def update_span(span_id: int, payload: SpanUpdate, session: SessionDep) -> Span:
    span = await get_span_or_404(session, span_id)
    updates = payload.model_dump(exclude_unset=True)
    if "end_offset" in updates and "start_offset" not in updates:
        if updates["end_offset"] <= span.start_offset:
            raise HTTPException(
                status_code=400, detail="end_offset must be greater than start_offset."
            )
    if "start_offset" in updates and "end_offset" not in updates:
        if updates["start_offset"] >= span.end_offset:
            raise HTTPException(
                status_code=400, detail="start_offset must be less than end_offset."
            )
    updated = await span_repo.update_span(
        session,
        span,
        start_offset=updates.get("start_offset"),
        end_offset=updates.get("end_offset"),
        text=updates.get("text"),
    )
    return updated
