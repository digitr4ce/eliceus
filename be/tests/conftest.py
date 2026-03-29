import os
import sys
from pathlib import Path

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlmodel import SQLModel

os.environ["SQLALCHEMY_ASYNC_DATABASE_URI"] = "sqlite+aiosqlite:///./test.db"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.db import get_session  # noqa: E402
from app.main import app  # noqa: E402

TEST_DB_URL = "sqlite+aiosqlite:///./test.db"


@pytest_asyncio.fixture
async def client():
    engine = create_async_engine(TEST_DB_URL, echo=False)
    testing_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
        await conn.run_sync(SQLModel.metadata.create_all)

    async def override_get_session():
        async with testing_session() as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    app.state.testing_session = testing_session

    transport = ASGITransport(app=app, lifespan="off")
    async with AsyncClient(transport=transport, base_url="http://test") as async_client:
        yield async_client

    app.dependency_overrides.clear()
    app.state.testing_session = None
    await engine.dispose()

    test_db = Path("test.db")
    if test_db.exists():
        test_db.unlink()


@pytest_asyncio.fixture
async def testing_sessionmaker(client):
    del client
    yield app.state.testing_session
