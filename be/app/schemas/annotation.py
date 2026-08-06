from typing import Optional

from pydantic import BaseModel


class AnnotationNode(BaseModel):
    id: int
    label: str
    type: Optional[str] = None
    properties: Optional[dict] = None
    is_nickname: bool = False
    main_entity_id: Optional[int] = None
    involved_entity_ids: list[int] = []


class AnnotationRead(BaseModel):
    span_id: int
    document_part_id: int
    start_offset: int
    end_offset: int
    text: str
    entity: Optional[AnnotationNode] = None
    event: Optional[AnnotationNode] = None
    relation_info: Optional[dict] = None

    model_config = {"from_attributes": True}
