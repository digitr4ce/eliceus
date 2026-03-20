import os
from typing import Optional

from pydantic import PostgresDsn, field_validator
from pydantic_core.core_schema import ValidationInfo
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    PROJECT_NAME: str = "Mini User & Project Management API"
    API_VERSION: str = "v1"
    API_PORT: int = 8000
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
    ]

    DATABASE_HOST: str = "db"
    DATABASE_PORT: int = 5432
    DATABASE_NAME: str = "projman"
    DATABASE_USER: str = "postgres"
    DATABASE_PASSWORD: str = "postgres"
    SQLALCHEMY_ASYNC_DATABASE_URI: Optional[str] = None
    SQLALCHEMY_SYNC_DATABASE_URI: Optional[str] = None
    SQLALCHEMY_ECHO: bool = False
    DB_POOL_SIZE: int = 5
    DB_POOL_MAX_OVERFLOW: int = 2
    DB_STATEMENT_CACHE_SIZE: int = 0

    @field_validator("SQLALCHEMY_ASYNC_DATABASE_URI", mode="after")
    def assemble_async_db_connection(
        cls, value: Optional[str], values: ValidationInfo
    ) -> Optional[str]:
        if isinstance(value, str):
            return value
        return str(
            PostgresDsn.build(
                scheme="postgresql+asyncpg",
                username=values.data.get("DATABASE_USER"),
                password=values.data.get("DATABASE_PASSWORD"),
                port=values.data.get("DATABASE_PORT"),
                host=values.data.get("DATABASE_HOST"),
                path=f"{values.data.get('DATABASE_NAME') or ''}",
            )
        )

    @field_validator("SQLALCHEMY_SYNC_DATABASE_URI", mode="after")
    def assemble_sync_db_connection(
        cls, value: Optional[str], values: ValidationInfo
    ) -> Optional[str]:
        if isinstance(value, str):
            return value
        return str(
            PostgresDsn.build(
                scheme="postgresql",
                username=values.data.get("DATABASE_USER"),
                password=values.data.get("DATABASE_PASSWORD"),
                port=values.data.get("DATABASE_PORT"),
                host=values.data.get("DATABASE_HOST"),
                path=f"{values.data.get('DATABASE_NAME') or ''}",
            )
        )

settings = Settings(
    _env_file=os.environ.get("ENV_FILE", ".env"),
    _env_file_encoding="utf-8",
)
