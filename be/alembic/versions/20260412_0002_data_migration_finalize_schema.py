"""data migration: create default collection, backfill parts, finalize schema

Revision ID: 20260412_0002
Revises: 20260412_0001
Create Date: 2026-04-12 14:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260412_0002"
down_revision: Union[str, Sequence[str], None] = "20260412_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    documents = sa.table(
        "documents",
        sa.column("id", sa.Integer),
        sa.column("title", sa.String),
        sa.column("body", sa.Text),
        sa.column("collection_id", sa.Integer),
        sa.column("position", sa.Integer),
    )
    document_parts = sa.table(
        "document_parts",
        sa.column("id", sa.Integer),
        sa.column("document_id", sa.Integer),
        sa.column("position", sa.Integer),
        sa.column("body", sa.Text),
    )
    spans = sa.table(
        "spans",
        sa.column("id", sa.Integer),
        sa.column("document_id", sa.Integer),
        sa.column("document_part_id", sa.Integer),
    )
    collections = sa.table(
        "collections",
        sa.column("id", sa.Integer),
        sa.column("title", sa.String),
        sa.column("provider", sa.String),
        sa.column("encrypted_api_key", sa.Text),
        sa.column("endpoint", sa.Text),
        sa.column("model", sa.String),
        sa.column("entity_types", sa.JSON),
        sa.column("event_types", sa.JSON),
        sa.column("instructions", sa.Text),
        sa.column("prompt_template", sa.Text),
    )

    op.bulk_insert(
        collections,
        [
            {
                "id": 1,
                "title": "Default Collection",
                "provider": "openai_compatible",
                "encrypted_api_key": "",
                "endpoint": "",
                "model": "gpt-4o",
                "entity_types": ["Person", "Organization", "Location", "Date", "Concept"],
                "event_types": ["Action", "Interaction", "Change"],
                "instructions": "Extract all relevant entities and events from the document. Be precise with offsets.",
                "prompt_template": "",
            }
        ],
    )

    op.execute("SELECT setval('collections_id_seq', (SELECT COALESCE(MAX(id), 1) FROM collections))")
    op.execute("SELECT setval('document_parts_id_seq', (SELECT COALESCE(MAX(id), 1) FROM document_parts))")

    op.execute(
        documents.update().values(collection_id=1, position=documents.c.id)
    )

    op.alter_column("documents", "collection_id", nullable=False)

    connection = op.get_bind()
    result = connection.execute(sa.select(documents))
    for row in result:
        connection.execute(
            document_parts.insert().values(
                document_id=row.id,
                position=0,
                body=row.body or "",
            )
        )

    part_result = connection.execute(
        sa.select(document_parts).order_by(document_parts.c.id)
    )
    doc_first_part = {}
    for part_row in part_result:
        if part_row.document_id not in doc_first_part:
            doc_first_part[part_row.document_id] = part_row.id

    for doc_id, part_id in doc_first_part.items():
        connection.execute(
            spans.update()
            .where(spans.c.document_id == doc_id)
            .values(document_part_id=part_id)
        )

    op.alter_column("spans", "document_part_id", nullable=False)

    op.drop_constraint("spans_document_id_fkey", "spans", type_="foreignkey")
    op.drop_column("spans", "document_id")

    op.drop_column("documents", "body")


def downgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("body", sa.Text(), nullable=True),
    )

    op.add_column(
        "spans",
        sa.Column("document_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "spans_document_id_fkey",
        "spans",
        "documents",
        ["document_id"],
        ["id"],
        ondelete="CASCADE",
    )

    connection = op.get_bind()
    document_parts_t = sa.table(
        "document_parts",
        sa.column("document_id", sa.Integer),
        sa.column("body", sa.Text),
    )
    documents_t = sa.table(
        "documents",
        sa.column("id", sa.Integer),
        sa.column("body", sa.Text),
    )

    part_result = connection.execute(
        sa.select(document_parts_t).where(document_parts_t.c.position == 0)
    )
    for part_row in part_result:
        connection.execute(
            documents_t.update()
            .where(documents_t.c.id == part_row.document_id)
            .values(body=part_row.body)
        )

    op.alter_column("spans", "document_part_id", nullable=True)
    op.alter_column("documents", "collection_id", nullable=True)

    op.execute("DELETE FROM collections WHERE id = 1")
