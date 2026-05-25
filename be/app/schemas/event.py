from typing import Optional

from pydantic import BaseModel

from app.schemas.common import (
    FromSpanCreate,
    KnowledgeNodeRead,
    OptionalKnowledgeNodeCreate,
)


class EventFromSpanCreate(FromSpanCreate, OptionalKnowledgeNodeCreate):
    from_entity_id: int | None = None
    to_entity_id: int | None = None


class EventUpdate(BaseModel):
    label: Optional[str] = None
    type: Optional[str] = None
    properties: Optional[dict] = None


class EventRead(KnowledgeNodeRead):
    pass
