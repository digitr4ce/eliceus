from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Document


async def create_document(session: AsyncSession, document: Document) -> Document:
    session.add(document)
    await session.flush()
    await session.refresh(document)
    return document


async def get_document(session: AsyncSession, document_id: int) -> Document | None:
    result = await session.execute(
        select(Document).where(Document.id == document_id)
    )
    return result.scalar_one_or_none()


async def list_documents(session: AsyncSession, limit: int, offset: int) -> list[Document]:
    result = await session.execute(
        select(Document).limit(limit).offset(offset)
    )
    return list(result.scalars().all())
