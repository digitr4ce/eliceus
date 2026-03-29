from app.schemas.common import (
    FromSpanCreate,
    KnowledgeNodeRead,
    OptionalKnowledgeNodeCreate,
)


class EventFromSpanCreate(FromSpanCreate, OptionalKnowledgeNodeCreate):
    pass


class EventRead(KnowledgeNodeRead):
    pass
