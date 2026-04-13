from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class DocumentCreate(BaseModel):
    title: Optional[str] = None
    collection_id: int
    body: str


class DocumentUpdate(BaseModel):
    title: Optional[str] = None


class DocumentRead(BaseModel):
    id: int
    title: Optional[str]
    collection_id: int
    position: int
    created_at: datetime
    # TODO: What does this "from_attributes" do?
    model_config = {"from_attributes": True}


class DocumentReadWithParts(DocumentRead):
    parts: list["DocumentPartRead"]


from app.schemas.document_part import DocumentPartRead  # noqa: E402
