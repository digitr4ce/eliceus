from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import DocumentPart


async def get_document_part(
    session: AsyncSession, part_id: int
) -> DocumentPart | None:
    result = await session.exec(
        select(DocumentPart).where(DocumentPart.id == part_id)
    )
    return result.first()


async def list_parts_for_document(
    session: AsyncSession, document_id: int, limit: int, offset: int
) -> list[DocumentPart]:
    result = await session.exec(
        select(DocumentPart)
        .where(DocumentPart.document_id == document_id)
        .order_by(DocumentPart.position.asc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())


async def create_document_part(
    session: AsyncSession, document_part: DocumentPart
) -> DocumentPart:
    session.add(document_part)
    await session.flush()
    await session.refresh(document_part)
    return document_part


async def update_document_part(
    session: AsyncSession, document_part: DocumentPart
) -> DocumentPart:
    session.add(document_part)
    await session.commit()
    await session.refresh(document_part)
    return document_part


async def delete_document_part(
    session: AsyncSession, document_part: DocumentPart
) -> None:
    await session.delete(document_part)
    await session.commit()


async def get_next_position(session: AsyncSession, document_id: int) -> int:
    from sqlalchemy import func

    result = await session.exec(
        select(func.coalesce(func.max(DocumentPart.position), -1) + 1).where(
            DocumentPart.document_id == document_id
        )
    )
    return result.one()
