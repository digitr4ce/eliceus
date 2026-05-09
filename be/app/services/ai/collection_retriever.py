from typing import Any

from langchain_core.documents import Document
from langchain_core.retrievers import BaseRetriever

from app.core.crypto import decrypt_value
from app.repositories.embeddings import find_similar_parts
from app.services.ai.embedding_provider import get_embedding_model


class CollectionRetriever(BaseRetriever):
    """Retrieves document parts from a collection using pgvector similarity search.

    Shared retrieval component used by both semantic search and chat RAG.
    """

    model_config = {"arbitrary_types_allowed": True}

    session: Any
    collection: Any
    k: int = 5
    max_content_length: int = 2000

    def _get_relevant_documents(self, query: str) -> list[Document]:
        raise NotImplementedError("Use _aget_relevant_documents instead")

    async def _aget_relevant_documents(self, query: str) -> list[Document]:
        embedder = get_embedding_model(
            provider=self.collection.embedding_provider,
            model=self.collection.embedding_model,
            api_key=decrypt_value(self.collection.encrypted_embedding_api_key),
            endpoint=self.collection.embedding_endpoint or None,
        )
        query_embedding = await embedder.aembed_query(query)

        results = await find_similar_parts(
            self.session,
            query_embedding,
            self.collection.id,
            top_k=self.k,
        )

        return [
            Document(
                page_content=part.body[: self.max_content_length],
                metadata={
                    "part_id": part.id,
                    "document_id": part.document_id,
                    "position": part.position,
                    "similarity": similarity,
                },
            )
            for part, similarity in results
        ]
