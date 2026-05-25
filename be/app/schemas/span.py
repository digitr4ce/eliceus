from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class SpanCreate(BaseModel):
    document_part_id: int
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)
    text: str
    relation_info: dict | None = None


class SpanUpdate(BaseModel):
    start_offset: Optional[int] = Field(default=None, ge=0)
    end_offset: Optional[int] = Field(default=None, gt=0)
    text: Optional[str] = None


class SpanRead(SpanCreate):
    id: int
    entity_id: Optional[int] = None
    event_id: Optional[int] = None
    relation_info: Optional[dict] = None
    created_at: datetime

    model_config = {"from_attributes": True}
