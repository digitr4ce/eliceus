from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class AIConfigCreate(BaseModel):
    provider: Literal["auto", "openai_api", "local"] = "auto"
    api_endpoint: str = ""
    api_key: str = ""
    model: str = "gpt-4o"
    prompt_template: str = ""
    entity_types: list[str] = Field(
        default=["Person", "Organization", "Location", "Date", "Concept"]
    )
    event_types: list[str] = Field(default=["Action", "Interaction", "Change"])
    instructions: str = "Extract all relevant entities and events from the document. Be precise with offsets."


class AIConfigUpdate(BaseModel):
    provider: Optional[Literal["auto", "openai_api", "local"]] = None
    api_endpoint: Optional[str] = None
    api_key: Optional[str] = None
    model: Optional[str] = None
    prompt_template: Optional[str] = None
    entity_types: Optional[list[str]] = None
    event_types: Optional[list[str]] = None
    instructions: Optional[str] = None


class AIConfigRead(BaseModel):
    id: int
    document_id: int
    provider: str
    api_endpoint: str
    has_api_key: bool
    model: str
    prompt_template: str
    entity_types: list[str]
    event_types: list[str]
    instructions: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
