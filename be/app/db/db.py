from collections.abc import AsyncGenerator
import logging
from typing import Annotated

from fastapi import Depends
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from tenacity import before_log, retry, stop_after_attempt, wait_exponential

from app.core.config import settings

logger = logging.getLogger(__name__)

database_uri = str(settings.SQLALCHEMY_ASYNC_DATABASE_URI)
database_driver = make_url(database_uri).drivername
engine_kwargs: dict = {"echo": settings.SQLALCHEMY_ECHO}

if database_driver.startswith("postgresql+asyncpg"):
    engine_kwargs.update({
        "pool_size": settings.DB_POOL_SIZE,
        "max_overflow": settings.DB_POOL_MAX_OVERFLOW,
        "pool_pre_ping": True,
        "connect_args": {
            "server_settings": {
                "search_path": 'ag_catalog, "$user", public'
            }
        }
    })

engine = create_async_engine(database_uri, **engine_kwargs)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


@retry(
    stop=stop_after_attempt(5),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    before=before_log(logger, logging.WARNING),
    reraise=True,
)
async def get_db_connection() -> None:
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(get_session)]
