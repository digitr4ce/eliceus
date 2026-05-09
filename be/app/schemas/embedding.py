from pydantic import BaseModel


class EmbeddingStatus(BaseModel):
    total: int
    embedded: int
    errored: int
    remaining: int


class GenerateEmbeddingsRequest(BaseModel):
    document_ids: list[int] | None = None
    part_ids: list[int] | None = None


class PartEmbeddingStatus(BaseModel):
    part_id: int
    position: int
    body_preview: str
    is_embedded: bool
    embedding_error: str | None = None


class PartEmbeddingStatusResponse(BaseModel):
    parts: list[PartEmbeddingStatus]


class GenerateEmbeddingsResponse(EmbeddingStatus):
    processed: int


class EmbeddingStatusResponse(EmbeddingStatus):
    pass


class DocumentEmbeddingStatus(BaseModel):
    document_id: int
    document_title: str | None
    total_parts: int
    embedded_parts: int


class DocumentEmbeddingStatusResponse(BaseModel):
    documents: list[DocumentEmbeddingStatus]


class SemanticSearchRequest(BaseModel):
    query: str
    top_k: int = 5
    document_id: int | None = None


class SemanticSearchResult(BaseModel):
    id: int
    document_id: int
    position: int
    body: str
    similarity: float


class SemanticSearchResponse(BaseModel):
    results: list[SemanticSearchResult]
