from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FromSpanCreate(BaseModel):
    document_part_id: int
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)
    text: str


class KnowledgeNodeCreate(BaseModel):
    label: str
    type: str | None = None
    properties: dict | None = None
    embedding: list[float] | None = None


class OptionalKnowledgeNodeCreate(BaseModel):
    label: str | None = None
    type: str | None = None
    properties: dict | None = None
    embedding: list[float] | None = None


class TimestampedRead(BaseModel):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class KnowledgeNodeRead(KnowledgeNodeCreate, TimestampedRead):
    pass
