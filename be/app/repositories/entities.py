from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import Entity, Span


async def get_entity(session: AsyncSession, entity_id: int) -> Entity | None:
    result = await session.exec(select(Entity).where(Entity.id == entity_id))
    return result.first()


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
    result = await session.exec(select(Span).where(Span.entity_id == entity.id))
    spans = list(result.all())
    for span in spans:
        await session.delete(span)
    await session.delete(entity)
    await session.commit()
