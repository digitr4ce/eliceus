from datetime import datetime
from typing import Optional

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, SQLModel


class Collection(SQLModel, table=True):
    __tablename__ = "collections"

    id: Optional[int] = Field(default=None, primary_key=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(
        default=None, sa_column=sa.Column(sa.Text, nullable=True)
    )
    metadata_: Optional[dict] = Field(
        default=None,
        sa_column=sa.Column("metadata", postgresql.JSONB, nullable=True),
    )
    provider: str = Field(default="openai_compatible", max_length=50)
    encrypted_api_key: str = Field(
        default="", sa_column=sa.Column(sa.Text, nullable=False, server_default="")
    )
    endpoint: str = Field(
        default="", sa_column=sa.Column(sa.Text, nullable=False, server_default="")
    )
    # TODO: Change defaults to something more open / free.
    model: str = Field(default="gpt-4o", max_length=100)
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
        sa_column=sa.Column(sa.Text, nullable=False, server_default=""),
    )
    prompt_template: str = Field(
        default="",
        sa_column=sa.Column(sa.Text, nullable=False, server_default=""),
    )
    entity_type_colors: Optional[dict] = Field(
        default=None,
        sa_column=sa.Column("entity_type_colors", postgresql.JSONB, nullable=True),
    )
    entity_border_color: Optional[str] = Field(
        default=None,
        sa_column=sa.Column(
            "entity_border_color",
            sa.String(7),
            nullable=True,
            server_default=sa.text("NULL"),
        ),
    )
    event_border_color: Optional[str] = Field(
        default=None,
        sa_column=sa.Column(
            "event_border_color",
            sa.String(7),
            nullable=True,
            server_default=sa.text("NULL"),
        ),
    )
    relation_type_colors: Optional[dict] = Field(
        default=None,
        sa_column=sa.Column("relation_type_colors", postgresql.JSONB, nullable=True),
    )
    relation_border_color: Optional[str] = Field(
        default=None,
        sa_column=sa.Column(
            "relation_border_color",
            sa.String(7),
            nullable=True,
            server_default=sa.text("NULL"),
        ),
    )
    embedding_provider: str = Field(
        default="openai_compatible",
        sa_column=sa.Column(sa.String(50), nullable=False, server_default="openai_compatible"),
    )
    encrypted_embedding_api_key: str = Field(
        default="",
        sa_column=sa.Column(sa.Text, nullable=False, server_default=""),
    )
    embedding_endpoint: str = Field(
        default="",
        sa_column=sa.Column(sa.Text, nullable=False, server_default=""),
    )
    embedding_model: str = Field(
        default="text-embedding-3-small",
        sa_column=sa.Column(sa.String(100), nullable=False, server_default="text-embedding-3-small"),
    )
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )
