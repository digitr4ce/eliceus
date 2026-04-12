from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.models import AIConfig


async def get_ai_config(session: AsyncSession, document_id: int) -> AIConfig | None:
    result = await session.execute(
        select(AIConfig).where(AIConfig.document_id == document_id)
    )
    return result.scalar_one_or_none()


async def create_ai_config(session: AsyncSession, ai_config: AIConfig) -> AIConfig:
    session.add(ai_config)
    await session.flush()
    return ai_config


async def update_ai_config(session: AsyncSession, ai_config: AIConfig) -> AIConfig:
    session.add(ai_config)
    await session.flush()
    return ai_config


async def delete_ai_config(session: AsyncSession, document_id: int) -> None:
    result = await session.execute(
        select(AIConfig).where(AIConfig.document_id == document_id)
    )
    ai_config = result.scalar_one_or_none()
    if ai_config:
        await session.delete(ai_config)
        await session.flush()
