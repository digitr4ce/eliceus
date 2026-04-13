from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select as sqlmodel_select

from app.models import Collection


async def get_collection(session: AsyncSession, collection_id: int) -> Collection | None:
    result = await session.execute(
        sqlmodel_select(Collection).where(Collection.id == collection_id)
    )
    return result.scalar_one_or_none()


async def list_collections(
    session: AsyncSession, limit: int, offset: int
) -> list[Collection]:
    result = await session.execute(
        select(Collection).order_by(Collection.id).offset(offset).limit(limit)
    )
    return list(result.scalars().all())


async def create_collection(session: AsyncSession, collection: Collection) -> Collection:
    session.add(collection)
    await session.flush()
    await session.refresh(collection)
    return collection


async def update_collection(session: AsyncSession, collection: Collection) -> Collection:
    session.add(collection)
    await session.commit()
    await session.refresh(collection)
    return collection
