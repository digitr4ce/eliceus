from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class CollectionCreate(BaseModel):
    title: str
    description: Optional[str] = None
    metadata: Optional[dict] = None
    provider: str = "openai_compatible"
    api_key: str = ""
    endpoint: str = ""
    model: str = "gpt-4o"
    entity_types: list[str] = ["Person", "Organization", "Location", "Date", "Concept"]
    event_types: list[str] = ["Action", "Interaction", "Change"]
    instructions: str = "Extract all relevant entities and events from the document. Be precise with offsets."
    prompt_template: str = ""


class CollectionUpdate(BaseModel):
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


class CollectionRead(BaseModel):
    id: int
    title: str
    description: Optional[str]
    metadata: Optional[dict]
    provider: str
    endpoint: str
    model: str
    entity_types: list[str]
    event_types: list[str]
    instructions: str
    prompt_template: str
    api_key_masked: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    # TODO: This validator does not seem that useful
    @field_validator("metadata", mode="before")
    @classmethod
    def coerce_metadata(cls, v):
        if v is None:
            return None
        if isinstance(v, dict):
            return v
        return None
