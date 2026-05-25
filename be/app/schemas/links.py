from pydantic import BaseModel


class LinkCreate(BaseModel):
    from_type: str
    from_id: int
    to_type: str
    to_id: int
    relation: str
    document_part_id: int | None = None
    start_offset: int | None = None
    end_offset: int | None = None
    text: str | None = None


class LinkRead(BaseModel):
    from_type: str
    from_id: int
    from_label: str
    to_type: str
    to_id: int
    to_label: str
    relation: str
