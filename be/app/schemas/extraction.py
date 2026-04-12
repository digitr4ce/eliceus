from pydantic import BaseModel, Field


class ExtractedEntity(BaseModel):
    label: str
    type: str
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)


class ExtractedEvent(BaseModel):
    label: str
    type: str
    start_offset: int = Field(ge=0)
    end_offset: int = Field(gt=0)


class ExtractedRelation(BaseModel):
    source: str
    target: str
    relation: str


class ExtractionOutput(BaseModel):
    entities: list[ExtractedEntity] = Field(default_factory=list)
    events: list[ExtractedEvent] = Field(default_factory=list)
    relations: list[ExtractedRelation] = Field(default_factory=list)


class ExtractionResultRead(BaseModel):
    entities: list[ExtractedEntity] = Field(default_factory=list)
    events: list[ExtractedEvent] = Field(default_factory=list)
    relations: list[ExtractedRelation] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
