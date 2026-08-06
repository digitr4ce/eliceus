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
    involved_entity_ids: list[int] = []


class EventUpdate(BaseModel):
    label: Optional[str] = None
    type: Optional[str] = None
    properties: Optional[dict] = None
    involved_entity_ids: Optional[list[int]] = None


class EventRead(KnowledgeNodeRead):
    pass
