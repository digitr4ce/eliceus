from sqlalchemy.orm import selectinload
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import Document


async def get_document(session: AsyncSession, document_id: int) -> Document | None:
    result = await session.exec(
        select(Document)
        .where(Document.id == document_id)
        .options(selectinload(Document.parts))
    )
    return result.first()

# TODOȘ Check what use we have for this
async def list_documents(session: AsyncSession, limit: int, offset: int) -> list[Document]:
    result = await session.exec(
        select(Document).order_by(Document.id).limit(limit).offset(offset)
    )
    return list(result.all())


async def list_documents_for_collection(
    session: AsyncSession, collection_id: int, limit: int, offset: int
) -> list[Document]:
    result = await session.exec(
        select(Document)
        .where(Document.collection_id == collection_id)
        .order_by(Document.position.asc(), Document.id.asc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())
