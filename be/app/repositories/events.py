from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Event, Span

# TODO: These are basically the same with the entity repo. Maybe extract somehow?
async def get_event(session: AsyncSession, event_id: int) -> Event | None:
    result = await session.execute(select(Event).where(Event.id == event_id))
    return result.scalar_one_or_none()


async def update_event(
    session: AsyncSession,
    event: Event,
    label: str | None = None,
    type: str | None = None,
    properties: dict | None = None,
) -> Event:
    if label is not None:
        event.label = label
    if type is not None:
        event.type = type
    if properties is not None:
        event.properties = properties
    session.add(event)
    await session.commit()
    await session.refresh(event)
    return event


async def delete_event(session: AsyncSession, event: Event) -> None:
    span_result = await session.execute(select(Span).where(Span.event_id == event.id))
    spans = list(span_result.scalars().all())
    for span in spans:
        await session.delete(span)
    await session.delete(event)
    await session.commit()
