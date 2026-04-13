from datetime import datetime
from typing import Optional

import sqlalchemy as sa
from sqlmodel import Field, Relationship, SQLModel

from app.models.document_part import DocumentPart

class Span(SQLModel, table=True):
    __tablename__ = "spans"

    id: Optional[int] = Field(default=None, primary_key=True)
    document_part_id: int = Field(foreign_key="document_parts.id", nullable=False)
    start_offset: int
    end_offset: int
    text: str = Field(sa_column=sa.Column(sa.Text, nullable=False))
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )

    document_part: Optional["DocumentPart"] = Relationship(back_populates="spans")

