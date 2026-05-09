from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import Collection


async def get_collection(session: AsyncSession, collection_id: int) -> Collection | None:
    result = await session.exec(
        select(Collection).where(Collection.id == collection_id)
    )
    return result.first()


async def list_collections(
    session: AsyncSession, limit: int, offset: int
) -> list[Collection]:
    result = await session.exec(
        select(Collection).order_by(Collection.id).offset(offset).limit(limit)
    )
    return list(result.all())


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
