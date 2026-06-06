from enum import Enum

from pydantic import BaseModel, Field


class ExtractionStreamType(str, Enum):
    token = "token"
    result = "result"
    error = "error"
    done = "done"


class ChatStreamType(str, Enum):
    token = "token"
    error = "error"
    done = "done"


# TODO: These extractions are basically the same. Think about how we will represent graphs and whether we want to keep this as such.
class ExtractedEntity(BaseModel):
    label: str
    type: str
    context: str = ""
    start_offset: int = 0
    end_offset: int = 0


class ExtractedEvent(BaseModel):
    label: str
    type: str
    context: str = ""
    start_offset: int = 0
    end_offset: int = 0


class ExtractedRelation(BaseModel):
    source: str
    target: str
    relation: str


class ExtractionRequest(BaseModel):
    document_part_id: int


class ExtractionResponse(BaseModel):
    entities: list[ExtractedEntity]
    events: list[ExtractedEvent]
    relations: list[ExtractedRelation]


class ExtractionStreamEvent(BaseModel):
    type: ExtractionStreamType
    data: str


class ExtractionSchema(BaseModel):
    """Structured output schema for LLM extraction. Offsets are computed programmatically on save."""
    entities: list[ExtractedEntity] = Field(default_factory=list)
    events: list[ExtractedEvent] = Field(default_factory=list)
    relations: list[ExtractedRelation] = Field(default_factory=list)


class SaveExtractionRequest(BaseModel):
    document_part_id: int
    entities: list[ExtractedEntity]
    events: list[ExtractedEvent]
    relations: list[ExtractedRelation]


class SkippedEventInfo(BaseModel):
    label: str
    event_id: int


class SaveExtractionResponse(BaseModel):
    entities_created: int
    events_created: int
    events_skipped: list[SkippedEventInfo]
    relations_created: int
    relations_skipped: list[str] = []


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    document_part_id: int | None = None
    top_k: int | None = None


class ChatStreamEvent(BaseModel):
    type: ChatStreamType
    content: str


class EntityFollowUpRequest(BaseModel):
    document_part_id: int
    event_id: int


class EntityFollowUpResponse(BaseModel):
    entities_found: int
    event_label: str
