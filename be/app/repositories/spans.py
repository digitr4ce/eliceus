from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Span


async def list_spans_for_document_part(
    session: AsyncSession, document_part_id: int, limit: int, offset: int
) -> list[Span]:
    result = await session.execute(
        select(Span)
        .where(Span.document_part_id == document_part_id)
        .order_by(Span.start_offset.asc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def list_spans_in_range(
    session: AsyncSession, document_part_id: int, start_offset: int, end_offset: int
) -> list[Span]:
    result = await session.execute(
        select(Span).where(
            Span.document_part_id == document_part_id,
            Span.start_offset >= start_offset,
            Span.end_offset <= end_offset,
        )
    )
    return list(result.scalars().all())
