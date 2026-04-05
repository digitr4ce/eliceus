from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class DocumentCreate(BaseModel):
    title: Optional[str] = None
    body: str


class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    body: str


class DocumentRead(DocumentCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
