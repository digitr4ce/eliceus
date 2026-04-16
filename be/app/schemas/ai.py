from pydantic import BaseModel, Field


class ExtractionRequest(BaseModel):
    document_part_id: int

# TODO: These extractions are basically the same. Think about how we will represent graphs and whether we want to keep this as such.
class ExtractedEntity(BaseModel):
    label: str
    type: str
    start_offset: int
    end_offset: int


class ExtractedEvent(BaseModel):
    label: str
    type: str
    start_offset: int
    end_offset: int


class ExtractedRelation(BaseModel):
    source: str
    target: str
    relation: str


class ExtractionResponse(BaseModel):
    entities: list[ExtractedEntity]
    events: list[ExtractedEvent]
    relations: list[ExtractedRelation]


class ExtractionStreamEvent(BaseModel):
    # TODO: Add these events to a constant?
    type: str  # "token", "result", "error", "done"
    data: str


class ExtractionSchema(BaseModel):
    """Structured output schema for LLM extraction."""
    entities: list[ExtractedEntity] = Field(default_factory=list)
    events: list[ExtractedEvent] = Field(default_factory=list)
    relations: list[ExtractedRelation] = Field(default_factory=list)
