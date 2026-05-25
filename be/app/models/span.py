from datetime import datetime
from typing import TYPE_CHECKING, Optional

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, Relationship, SQLModel

from app.models.document_part import DocumentPart

if TYPE_CHECKING:
    from app.models.entity import Entity
    from app.models.event import Event


class Span(SQLModel, table=True):
    __tablename__ = "spans"

    id: Optional[int] = Field(default=None, primary_key=True)
    document_part_id: int = Field(foreign_key="document_parts.id", nullable=False)
    start_offset: int
    end_offset: int
    text: str = Field(sa_column=sa.Column(sa.Text, nullable=False))
    entity_id: Optional[int] = Field(
        default=None, foreign_key="entities.id", nullable=True
    )
    event_id: Optional[int] = Field(
        default=None, foreign_key="events.id", nullable=True
    )
    relation_info: Optional[dict] = Field(
        default=None,
        sa_column=sa.Column("relation_info", postgresql.JSONB, nullable=True),
    )
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )

    document_part: Optional["DocumentPart"] = Relationship(back_populates="spans")
    entity: Optional["Entity"] = Relationship(back_populates="spans")
    event: Optional["Event"] = Relationship(back_populates="spans")
