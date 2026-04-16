from datetime import datetime
from typing import TYPE_CHECKING, Optional

import sqlalchemy as sa
from sqlmodel import Field, Relationship, SQLModel

from app.models.collection import Collection

if TYPE_CHECKING:
    from app.models.document_part import DocumentPart


class Document(SQLModel, table=True):
    __tablename__ = "documents"

    id: Optional[int] = Field(default=None, primary_key=True)
    title: Optional[str] = Field(default=None, max_length=200)
    collection_id: int = Field(foreign_key="collections.id", nullable=False)
    position: int = Field(default=0)
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )

    parts: list["DocumentPart"] = Relationship(back_populates="document")
    collection: Optional["Collection"] = Relationship()

