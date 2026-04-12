from contextlib import asynccontextmanager

from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.api import api_router
from app.core.config import settings
from app.db.db import get_db_connection


@asynccontextmanager
async def lifespan(_: FastAPI):
    await get_db_connection()
    # Seed local model registry from env var
    from app.ml.registry import ModelRegistry

    ModelRegistry().seed_from_env()
    yield
    # Cleanup loaded models on shutdown
    from app.ml.registry import ModelRegistry

    ModelRegistry().unload_all()


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="REST API for the Eliceus knowledge system.",
    version="0.1.0",
    lifespan=lifespan,
)

if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router)
