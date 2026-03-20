from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class EventCreate(BaseModel):
    label: str
    type: Optional[str] = None
    properties: Optional[dict] = None
    embedding: Optional[list[float]] = None


class EventFromSpanCreate(BaseModel):
    document_id: int
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)
    text: str
    label: Optional[str] = None
    type: Optional[str] = None
    properties: Optional[dict] = None
    embedding: Optional[list[float]] = None


class EventRead(EventCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
