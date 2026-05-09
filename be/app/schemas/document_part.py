from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class DocumentPartCreate(BaseModel):
    body: str
    position: Optional[int] = None


class DocumentPartUpdate(BaseModel):
    body: Optional[str] = None
    position: Optional[int] = None


class DocumentPartRead(BaseModel):
    id: int
    document_id: int
    position: int
    body: str
    embedding: Optional[list[float]] = None
    embedding_error: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
