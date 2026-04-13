from fastapi import APIRouter

from app.api.deps import get_document_part_or_404
from app.db.db import SessionDep
from app.models import DocumentPart, Span
from app.repositories import document_parts, spans as span_repo
from app.schemas import (
    DocumentPartCreate,
    DocumentPartRead,
    DocumentPartUpdate,
    SpanRead,
)

router = APIRouter(prefix="/document-parts", tags=["document-parts"])


@router.get("/{part_id}", response_model=DocumentPartRead)
async def get_document_part(part_id: int, session: SessionDep) -> DocumentPart:
    return await get_document_part_or_404(session, part_id)


@router.put("/{part_id}", response_model=DocumentPartRead)
async def update_document_part(
    part_id: int, payload: DocumentPartUpdate, session: SessionDep
) -> DocumentPart:
    part = await get_document_part_or_404(session, part_id)
    updates = payload.model_dump(exclude_unset=True)
    for key, value in updates.items():
        if value is not None:
            setattr(part, key, value)
    return await document_parts.update_document_part(session, part)


@router.delete("/{part_id}", status_code=204)
async def delete_document_part(part_id: int, session: SessionDep) -> None:
    part = await get_document_part_or_404(session, part_id)
    await document_parts.delete_document_part(session, part)


@router.get("/{part_id}/spans", response_model=list[SpanRead])
async def list_part_spans(
    part_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[Span]:
    await get_document_part_or_404(session, part_id)
    return await span_repo.list_spans_for_document_part(
        session, document_part_id=part_id, limit=limit, offset=offset
    )
