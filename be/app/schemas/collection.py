from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class CollectionBase(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    metadata: Optional[dict] = None
    provider: Optional[str] = None
    api_key: Optional[str] = None
    endpoint: Optional[str] = None
    model: Optional[str] = None
    entity_types: Optional[list[str]] = None
    event_types: Optional[list[str]] = None
    instructions: Optional[str] = None
    prompt_template: Optional[str] = None
    entity_type_colors: Optional[dict[str, str]] = None
    entity_border_color: Optional[str] = None
    event_border_color: Optional[str] = None
    relation_type_colors: Optional[dict[str, str]] = None
    relation_border_color: Optional[str] = None
    embedding_provider: Optional[str] = None
    embedding_api_key: Optional[str] = None
    embedding_endpoint: Optional[str] = None
    embedding_model: Optional[str] = None


class CollectionCreate(CollectionBase):
    title: str
    provider: str = "openai_compatible"
    api_key: str = ""
    endpoint: str = ""
    model: str = "gpt-4o"
    entity_types: list[str] = ["Person", "Organization", "Location", "Date", "Concept"]
    event_types: list[str] = ["Action", "Interaction", "Change"]
    instructions: str = "Extract all relevant entities and events from the document. Be precise with offsets."
    prompt_template: str = ""
    embedding_provider: str = "openai_compatible"
    embedding_api_key: str = ""
    embedding_endpoint: str = ""
    embedding_model: str = "text-embedding-3-small"


class CollectionUpdate(CollectionBase):
    pass


class CollectionRead(CollectionBase):
    id: int
    title: str
    description: Optional[str]
    provider: str
    endpoint: str
    model: str
    entity_types: list[str]
    event_types: list[str]
    instructions: str
    prompt_template: str
    entity_type_colors: Optional[dict[str, str]]
    entity_border_color: Optional[str] = None
    event_border_color: Optional[str] = None
    relation_type_colors: Optional[dict[str, str]] = None
    relation_border_color: Optional[str] = None
    api_key_masked: str
    embedding_provider: str
    embedding_endpoint: str
    embedding_model: str
    embedding_api_key_masked: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    # TODO: These validators does not seem that useful
    @field_validator("metadata", mode="before")
    @classmethod
    def coerce_metadata(cls, v):
        if v is None:
            return None
        if isinstance(v, dict):
            return v
        return None

    @field_validator("entity_type_colors", mode="before")
    @classmethod
    def coerce_entity_type_colors(cls, v):
        if v is None:
            return None
        if isinstance(v, dict):
            return v
        return None

    @field_validator("entity_border_color", mode="before")
    @classmethod
    def coerce_entity_border_color(cls, v):
        # TODO: This coerce code might be able to be extracted
        if v is None:
            return None
        return str(v)

    @field_validator("event_border_color", mode="before")
    @classmethod
    def coerce_event_border_color(cls, v):
        if v is None:
            return None
        return str(v)

    @field_validator("relation_type_colors", mode="before")
    @classmethod
    def coerce_relation_type_colors(cls, v):
        if v is None:
            return None
        if isinstance(v, dict):
            return v
        return None

    @field_validator("relation_border_color", mode="before")
    @classmethod
    def coerce_relation_border_color(cls, v):
        if v is None:
            return None
        return str(v)