from typing import Optional

from pydantic import BaseModel

from app.schemas.common import (
    FromSpanCreate,
    KnowledgeNodeRead,
    OptionalKnowledgeNodeCreate,
)


class EntityFromSpanCreate(FromSpanCreate, OptionalKnowledgeNodeCreate):
    pass


class EntityUpdate(BaseModel):
    label: Optional[str] = None
    type: Optional[str] = None
    properties: Optional[dict] = None


class EntityRead(KnowledgeNodeRead):
    pass


class AliasCreate(BaseModel):
    main_entity_id: int


class AliasInfo(BaseModel):
    main: EntityRead | None = None
    nicknames: list[EntityRead] = []
