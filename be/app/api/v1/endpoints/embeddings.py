from fastapi import APIRouter, HTTPException

from app.api.deps import get_collection_or_404
from app.db.db import SessionDep
from app.repositories import embeddings as emb_repo
from app.schemas.embedding import (
    DocumentEmbeddingStatus,
    DocumentEmbeddingStatusResponse,
    EmbeddingStatusResponse,
    GenerateEmbeddingsRequest,
    GenerateEmbeddingsResponse,
    PartEmbeddingStatus,
    PartEmbeddingStatusResponse,
    SemanticSearchRequest,
    SemanticSearchResponse,
    SemanticSearchResult,
)
from app.services import knowledge
from app.services.ai.collection_retriever import CollectionRetriever

router = APIRouter(prefix="/collections", tags=["embeddings"])


@router.post(
    "/{collection_id}/embeddings/generate",
    response_model=GenerateEmbeddingsResponse,
)
async def generate_embeddings(
    collection_id: int,
    payload: GenerateEmbeddingsRequest,
    session: SessionDep,
) -> GenerateEmbeddingsResponse:
    collection = await get_collection_or_404(session, collection_id)
    try:
        if payload.part_ids:
            result = await knowledge.generate_embeddings_for_parts(
                session, collection, payload.part_ids
            )
        else:
            result = await knowledge.batch_generate_embeddings(
                session, collection, payload.document_ids
            )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return GenerateEmbeddingsResponse(**result)


@router.get(
    "/{collection_id}/embeddings/status",
    response_model=EmbeddingStatusResponse,
)
async def get_embedding_status(
    collection_id: int,
    session: SessionDep,
) -> EmbeddingStatusResponse:
    await get_collection_or_404(session, collection_id)
    status = await emb_repo.get_embedding_status(session, collection_id)
    return EmbeddingStatusResponse(**status)


@router.get(
    "/{collection_id}/embeddings/documents",
    response_model=DocumentEmbeddingStatusResponse,
)
async def get_document_embedding_status(
    collection_id: int,
    session: SessionDep,
) -> DocumentEmbeddingStatusResponse:
    await get_collection_or_404(session, collection_id)
    documents = await emb_repo.get_document_embedding_status(session, collection_id)
    return DocumentEmbeddingStatusResponse(
        documents=[DocumentEmbeddingStatus(**d) for d in documents]
    )


@router.get(
    "/{collection_id}/embeddings/documents/{document_id}/parts",
    response_model=PartEmbeddingStatusResponse,
)
async def get_document_parts_embedding_status(
    collection_id: int,
    document_id: int,
    session: SessionDep,
) -> PartEmbeddingStatusResponse:
    await get_collection_or_404(session, collection_id)
    parts = await emb_repo.get_document_parts_status(session, document_id)
    return PartEmbeddingStatusResponse(
        parts=[
            PartEmbeddingStatus(
                part_id=p["part_id"],
                position=p["position"],
                body_preview=p["body"][:200] if p["body"] else "",
                is_embedded=p["is_embedded"],
                embedding_error=p.get("embedding_error"),
            )
            for p in parts
        ]
    )


@router.post(
    "/{collection_id}/semantic-search",
    response_model=SemanticSearchResponse,
)
async def semantic_search(
    collection_id: int,
    payload: SemanticSearchRequest,
    session: SessionDep,
) -> SemanticSearchResponse:
    collection = await get_collection_or_404(session, collection_id)

    retriever = CollectionRetriever(
        session=session,
        collection=collection,
        k=payload.top_k,
    )
    docs = await retriever.ainvoke(payload.query)

    results = [
        SemanticSearchResult(
            id=doc.metadata["part_id"],
            document_id=doc.metadata["document_id"],
            position=doc.metadata["position"],
            body=doc.page_content,
            similarity=doc.metadata["similarity"],
        )
        for doc in docs
    ]
    return SemanticSearchResponse(results=results)
