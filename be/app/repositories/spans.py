from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Span


async def create_span(session: AsyncSession, span: Span) -> Span:
    session.add(span)
    await session.flush()
    await session.refresh(span)
    return span


async def list_spans_for_document(
    session: AsyncSession, document_id: int, limit: int, offset: int
) -> list[Span]:
    result = await session.execute(
        select(Span)
        .where(Span.document_id == document_id)
        .order_by(Span.start_offset.asc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


async def list_spans_in_range(
    session: AsyncSession, document_id: int, start_offset: int, end_offset: int
) -> list[Span]:
    result = await session.execute(
        select(Span).where(
            Span.document_id == document_id,
            Span.start_offset >= start_offset,
            Span.end_offset <= end_offset,
        )
    )
    return list(result.scalars().all())
