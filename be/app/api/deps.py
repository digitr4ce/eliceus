from fastapi import HTTPException

from app.db.db import SessionDep
from app.models import Document
from app.repositories import documents


async def get_document_or_404(session: SessionDep, document_id: int) -> Document:
    document = await documents.get_document(session, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")
    return document
