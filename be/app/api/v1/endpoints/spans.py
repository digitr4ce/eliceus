from fastapi import APIRouter, HTTPException

from app.db.db import SessionDep
from app.repositories import documents
from app.schemas import SpanCreate, SpanRead
from app.services import knowledge

router = APIRouter(prefix="/spans", tags=["spans"])


@router.post("", response_model=SpanRead)
async def create_span(payload: SpanCreate, session: SessionDep) -> SpanRead:
    document = await documents.get_document(session, payload.document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    span = await knowledge.create_span(
        session,
        document_id=payload.document_id,
        start_offset=payload.start_offset,
        end_offset=payload.end_offset,
        text=payload.text,
    )
    return SpanRead.model_validate(span)
