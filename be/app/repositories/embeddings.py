from sqlalchemy import text
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import Document, DocumentPart


async def get_parts_without_embeddings(
    session: AsyncSession,
    collection_id: int,
    document_ids: list[int] | None = None,
) -> list[DocumentPart]:
    doc_query = select(DocumentPart).join(
        Document, DocumentPart.document_id == Document.id
    ).where(
        Document.collection_id == collection_id,
        DocumentPart.embedding.is_(None),
    )
    if document_ids:
        doc_query = doc_query.where(DocumentPart.document_id.in_(document_ids))
    doc_query = doc_query.order_by(DocumentPart.id)
    result = await session.exec(doc_query)
    return list(result.all())


async def get_embedding_status(
    session: AsyncSession,
    collection_id: int,
    document_ids: list[int] | None = None,
) -> dict:
    base_query = (
        select(DocumentPart)
        .join(Document, DocumentPart.document_id == Document.id)
        .where(Document.collection_id == collection_id)
    )
    if document_ids:
        base_query = base_query.where(DocumentPart.document_id.in_(document_ids))

    result = await session.exec(base_query)
    all_parts = list(result.all())
    total = len(all_parts)
    embedded = sum(1 for p in all_parts if p.embedding is not None)
    errored = sum(1 for p in all_parts if p.embedding_error is not None)
    return {"total": total, "embedded": embedded, "errored": errored, "remaining": total - embedded}


async def get_document_embedding_status(
    session: AsyncSession,
    collection_id: int,
) -> list[dict]:
    query = text("""
        SELECT
            d.id AS document_id,
            d.title AS document_title,
            COUNT(dp.id) AS total_parts,
            COUNT(dp.id) FILTER (WHERE dp.embedding IS NOT NULL) AS embedded_parts
        FROM documents d
        LEFT JOIN document_parts dp ON dp.document_id = d.id
        WHERE d.collection_id = :collection_id
        GROUP BY d.id, d.title
        ORDER BY d.position, d.id
    """)
    result = await session.exec(query, params={"collection_id": collection_id})
    return [
        {
            "document_id": row.document_id,
            "document_title": row.document_title,
            "total_parts": row.total_parts,
            "embedded_parts": row.embedded_parts,
        }
        for row in result.fetchall()
    ]


async def get_document_parts_status(
    session: AsyncSession,
    document_id: int,
) -> list[dict]:
    query = text("""
        SELECT
            dp.id AS part_id,
            dp.position,
            dp.body,
            CASE WHEN dp.embedding IS NOT NULL THEN true ELSE false END AS is_embedded,
            dp.embedding_error
        FROM document_parts dp
        WHERE dp.document_id = :document_id
        ORDER BY dp.position
    """)
    result = await session.exec(query, params={"document_id": document_id})
    return [
        {
            "part_id": row.part_id,
            "position": row.position,
            "body": row.body,
            "is_embedded": row.is_embedded,
            "embedding_error": row.embedding_error,
        }
        for row in result.fetchall()
    ]


async def find_similar_parts(
    session: AsyncSession,
    query_embedding: list[float],
    collection_id: int,
    top_k: int = 5,
    document_id: int | None = None,
) -> list[tuple[DocumentPart, float]]:
    dim = len(query_embedding)
    embedding_str = "[" + ",".join(str(x) for x in query_embedding) + "]"
    where_clause = f"dp.embedding IS NOT NULL AND d.collection_id = {collection_id} AND vector_dims(dp.embedding) = {dim}"
    if document_id is not None:
        where_clause += f" AND dp.document_id = {document_id}"

    query = text(f"""
        SELECT dp.id, dp.document_id, dp.position, dp.body, dp.created_at,
               1 - (dp.embedding <=> '{embedding_str}'::vector({dim})) AS similarity
        FROM document_parts dp
        JOIN documents d ON dp.document_id = d.id
        WHERE {where_clause}
        ORDER BY dp.embedding <=> '{embedding_str}'::vector({dim})
        LIMIT {top_k}
    """)
    result = await session.exec(query)
    rows = result.fetchall()
    return [(
        DocumentPart(
            id=row.id,
            document_id=row.document_id,
            position=row.position,
            body=row.body,
            created_at=row.created_at,
        ),
        float(row.similarity),
    ) for row in rows]
