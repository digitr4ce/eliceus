from fastapi import APIRouter

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Document, Entity, Event, Span
from app.repositories import documents, spans
from app.repositories import graph
from app.schemas import DocumentCreate, DocumentRead, EntityRead, EventRead, SpanRead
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


@router.get("/{document_id}/entities", response_model=list[EntityRead])
async def list_document_entities(
    document_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Entity]:
    await get_document_or_404(session, document_id)
    return await graph.list_entities_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )


@router.get("/{document_id}/events", response_model=list[EventRead])
async def list_document_events(
    document_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Event]:
    await get_document_or_404(session, document_id)
    return await graph.list_events_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )


@router.get("/{document_id}/spans", response_model=list[SpanRead])
async def list_document_spans(
    document_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[Span]:
    await get_document_or_404(session, document_id)
    results = await spans.list_spans_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )
    return results


@router.get("/{document_id}/entities", response_model=list[EntityRead])
async def list_document_entities(
    document_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Entity]:
    await get_document_or_404(session, document_id)
    return await graph.list_entities_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )


@router.get("/{document_id}/events", response_model=list[EventRead])
async def list_document_events(
    document_id: int, session: SessionDep, limit: int = 500, offset: int = 0
) -> list[Event]:
    await get_document_or_404(session, document_id)
    return await graph.list_events_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )
