from fastapi import HTTPException

from app.db.db import SessionDep
from app.models import Collection, Document, DocumentPart
from app.repositories import collections, document_parts, documents


# TODO: This is really similar code. Simplify.
async def get_collection_or_404(session: SessionDep, collection_id: int) -> Collection:
    collection = await collections.get_collection(session, collection_id)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found.")
    return collection


async def get_document_or_404(session: SessionDep, document_id: int) -> Document:
    document = await documents.get_document(session, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    return document


async def get_document_part_or_404(session: SessionDep, part_id: int) -> DocumentPart:
    part = await document_parts.get_document_part(session, part_id)
    if not part:
        raise HTTPException(status_code=404, detail="Document part not found.")
    return part
