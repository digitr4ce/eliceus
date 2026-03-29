from fastapi import APIRouter

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Document, Span
from app.repositories import documents, spans
from app.schemas import DocumentCreate, DocumentRead, SpanRead
from app.services import knowledge

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("", response_model=DocumentRead)
async def create_document(payload: DocumentCreate, session: SessionDep) -> Document:
    document = await knowledge.create_document(
        session, title=payload.title, body=payload.body
    )
    return document


@router.get("/{document_id}", response_model=DocumentRead)
async def get_document(document_id: int, session: SessionDep) -> Document:
    document = await get_document_or_404(session, document_id)
    return document


@router.get("", response_model=list[DocumentRead])
async def list_documents(
    session: SessionDep, limit: int = 50, offset: int = 0
) -> list[Document]:
    results = await documents.list_documents(session, limit=limit, offset=offset)
    return results


@router.get("/{document_id}/spans", response_model=list[SpanRead])
async def list_document_spans(
    document_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[Span]:
    await get_document_or_404(session, document_id)
    results = await spans.list_spans_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )
    return results
