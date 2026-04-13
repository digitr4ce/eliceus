from pydantic import BaseModel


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
