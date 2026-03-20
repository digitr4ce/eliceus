from fastapi import APIRouter, HTTPException

from app.db.db import SessionDep
from app.repositories import documents, spans
from app.schemas import DocumentCreate, DocumentRead, SpanRead
from app.services import knowledge

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("", response_model=DocumentRead)
async def create_document(payload: DocumentCreate, session: SessionDep) -> DocumentRead:
    document = await knowledge.create_document(
        session, title=payload.title, body=payload.body
    )
    return DocumentRead.model_validate(document)


@router.get("/{document_id}", response_model=DocumentRead)
async def get_document(document_id: int, session: SessionDep) -> DocumentRead:
    document = await documents.get_document(session, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    return DocumentRead.model_validate(document)


@router.get("", response_model=list[DocumentRead])
async def list_documents(
    session: SessionDep, limit: int = 50, offset: int = 0
) -> list[DocumentRead]:
    results = await documents.list_documents(session, limit=limit, offset=offset)
    return [DocumentRead.model_validate(doc) for doc in results]


@router.get("/{document_id}/spans", response_model=list[SpanRead])
async def list_document_spans(
    document_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[SpanRead]:
    document = await documents.get_document(session, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    results = await spans.list_spans_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )
    return [SpanRead.model_validate(span) for span in results]
