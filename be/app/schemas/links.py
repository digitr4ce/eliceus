from pydantic import BaseModel


class LinkCreate(BaseModel):
    from_type: str
    from_id: int
    to_type: str
    to_id: int
    relation: str


class LinkRead(BaseModel):
    from_type: str
    from_id: int
    from_label: str
    to_type: str
    to_id: int
    to_label: str
    relation: str
