from datetime import datetime

from pydantic import BaseModel, Field


class SpanCreate(BaseModel):
    document_id: int
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)
    text: str


class SpanRead(SpanCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
