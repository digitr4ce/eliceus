from fastapi import APIRouter, HTTPException, UploadFile

from app.api.deps import get_collection_or_404, get_document_or_404
from app.db.db import SessionDep
from app.models import Document, DocumentPart, Entity, Event, Span
from app.repositories import document_parts, documents, spans
from app.repositories import graph
from app.schemas import (
    DocumentCreate,
    DocumentPartCreate,
    DocumentPartRead,
    DocumentRead,
    DocumentReadWithParts,
    DocumentUpdate,
    EntityRead,
    EventRead,
    SpanRead,
)
from app.services import knowledge

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("", response_model=DocumentRead)
async def create_document(payload: DocumentCreate, session: SessionDep) -> Document:
    await get_collection_or_404(session, payload.collection_id)
    document = await knowledge.create_document(
        session, title=payload.title, body=payload.body, collection_id=payload.collection_id
    )
    return document


@router.post("/upload", response_model=DocumentRead)
async def upload_document_endpoint(
    file: UploadFile, collection_id: int, session: SessionDep
) -> Document:
    await get_collection_or_404(session, collection_id)
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")
    content = await file.read()
    try:
        document = await knowledge.upload_document(session, content, file.filename, collection_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return document


@router.get("/{document_id}", response_model=DocumentReadWithParts)
async def get_document(document_id: int, session: SessionDep) -> Document:
    document = await get_document_or_404(session, document_id)
    return document


@router.put("/{document_id}", response_model=DocumentRead)
async def update_document_endpoint(
    document_id: int, payload: DocumentUpdate, session: SessionDep
) -> Document:
    document = await get_document_or_404(session, document_id)
    document = await knowledge.update_document(
        session, document=document, title=payload.title
    )
    return document


@router.get("", response_model=list[DocumentRead])
async def list_documents(
    session: SessionDep, limit: int = 50, offset: int = 0
) -> list[Document]:
    results = await documents.list_documents(session, limit=limit, offset=offset)
    return results


@router.get("/{document_id}/parts", response_model=list[DocumentPartRead])
async def list_document_parts(
    document_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[DocumentPart]:
    await get_document_or_404(session, document_id)
    return await document_parts.list_parts_for_document(
        session, document_id=document_id, limit=limit, offset=offset
    )


@router.post("/{document_id}/parts", response_model=DocumentPartRead)
async def create_document_part_endpoint(
    document_id: int, payload: DocumentPartCreate, session: SessionDep
) -> DocumentPart:
    await get_document_or_404(session, document_id)
    return await knowledge.create_document_part(
        session,
        document_id=document_id,
        body=payload.body,
        position=payload.position,
    )


@router.get("/{document_id}/spans", response_model=list[SpanRead])
async def list_document_spans(
    document_id: int, session: SessionDep, limit: int = 200, offset: int = 0
) -> list[Span]:
    await get_document_or_404(session, document_id)
    all_parts = await document_parts.list_parts_for_document(session, document_id, limit=1000, offset=0)
    all_spans: list[Span] = []
    for part in all_parts:
        part_spans = await spans.list_spans_for_document_part(
            session, document_part_id=part.id, limit=limit, offset=offset
        )
        all_spans.extend(part_spans)
    return all_spans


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
