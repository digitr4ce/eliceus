from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import Entity


async def create_entity(session: AsyncSession, entity: Entity) -> Entity:
    session.add(entity)
    await session.flush()
    await session.refresh(entity)
    return entity


async def get_entity(session: AsyncSession, entity_id: int) -> Entity | None:
    result = await session.execute(select(Entity).where(Entity.id == entity_id))
    return result.scalar_one_or_none()
