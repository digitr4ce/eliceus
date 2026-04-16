from datetime import datetime
from typing import TYPE_CHECKING, Optional

import sqlalchemy as sa
from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.document import Document
    from app.models.span import Span


class DocumentPart(SQLModel, table=True):
    __tablename__ = "document_parts"

    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: int = Field(foreign_key="documents.id", nullable=False)
    position: int = Field(default=0)
    body: str = Field(sa_column=sa.Column(sa.Text, nullable=False))
    created_at: datetime = Field(
        sa_column=sa.Column(
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        )
    )

    document: Optional["Document"] = Relationship(back_populates="parts")
    spans: list["Span"] = Relationship(back_populates="document_part")
