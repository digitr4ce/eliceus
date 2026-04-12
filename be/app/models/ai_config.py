from datetime import datetime
from typing import Optional

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, Relationship, SQLModel


class AIConfig(SQLModel, table=True):
    __tablename__ = "ai_configs"

    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: int = Field(foreign_key="documents.id", nullable=False, unique=True)
    provider: str = Field(
        default="auto",
        max_length=20,
        sa_column=sa.Column(sa.String(length=20), nullable=False, server_default="auto"),
    )
    api_endpoint: str = Field(default="", max_length=500)
    api_key_encrypted: Optional[str] = Field(
        default=None, sa_column=sa.Column(sa.Text, nullable=True)
    )
    model: str = Field(default="gpt-4o", max_length=100)
    prompt_template: str = Field(
        default="",
        sa_column=sa.Column(sa.Text, nullable=False),
    )
    entity_types: list[str] = Field(
        default=["Person", "Organization", "Location", "Date", "Concept"],
        sa_column=sa.Column(postgresql.JSONB, nullable=False),
    )
    event_types: list[str] = Field(
        default=["Action", "Interaction", "Change"],
        sa_column=sa.Column(postgresql.JSONB, nullable=False),
    )
    instructions: str = Field(
        default="Extract all relevant entities and events from the document. Be precise with offsets.",
        sa_column=sa.Column(sa.Text, nullable=False),
    )
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )
    updated_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
            onupdate=sa.text("now()"),
        )
    )

    document: Optional["Document"] = Relationship()


from app.models.document import Document  # noqa: E402
