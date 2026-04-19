from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Entity, Span


async def get_entity(session: AsyncSession, entity_id: int) -> Entity | None:
    result = await session.execute(select(Entity).where(Entity.id == entity_id))
    return result.scalar_one_or_none()


async def update_entity(
    session: AsyncSession,
    entity: Entity,
    label: str | None = None,
    type: str | None = None,
    properties: dict | None = None,
) -> Entity:
    if label is not None:
        entity.label = label
    if type is not None:
        entity.type = type
    if properties is not None:
        entity.properties = properties
    session.add(entity)
    await session.commit()
    await session.refresh(entity)
    return entity


async def delete_entity(session: AsyncSession, entity: Entity) -> None:
    span_result = await session.execute(select(Span).where(Span.entity_id == entity.id))
    spans = list(span_result.scalars().all())
    for span in spans:
        await session.delete(span)
    await session.delete(entity)
    await session.commit()
