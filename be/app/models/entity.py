from datetime import datetime
from typing import TYPE_CHECKING, Optional

if TYPE_CHECKING:
    from app.models.span import Span

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, Relationship, SQLModel

from app.models.types import Vector


class Entity(SQLModel, table=True):
    __tablename__ = "entities"

    id: Optional[int] = Field(default=None, primary_key=True)
    label: str = Field(max_length=255)
    type: Optional[str] = Field(default=None, max_length=80)
    properties: Optional[dict] = Field(
        default=None,
        sa_column=sa.Column(postgresql.JSONB, nullable=True),
    )
    embedding: Optional[list[float]] = Field(
        default=None, sa_column=sa.Column(Vector(1536), nullable=True)
    )
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )

    spans: list["Span"] = Relationship(back_populates="entity")
