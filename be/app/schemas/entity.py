from app.schemas.common import (
    FromSpanCreate,
    KnowledgeNodeRead,
    OptionalKnowledgeNodeCreate,
)


class EntityFromSpanCreate(FromSpanCreate, OptionalKnowledgeNodeCreate):
    pass


class EntityRead(KnowledgeNodeRead):
    pass
