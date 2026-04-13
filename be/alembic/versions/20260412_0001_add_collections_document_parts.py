"""add collections, document_parts, new columns

Revision ID: 20260412_0001
Revises: 20260320_0003
Create Date: 2026-04-12 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "20260412_0001"
down_revision: Union[str, Sequence[str], None] = "20260320_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "collections",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "metadata",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=True,
        ),
        sa.Column("provider", sa.String(length=50), nullable=False, server_default="openai_compatible"),
        sa.Column("encrypted_api_key", sa.Text(), nullable=False, server_default=""),
        sa.Column("endpoint", sa.Text(), nullable=False, server_default=""),
        sa.Column("model", sa.String(length=100), nullable=False, server_default="gpt-4o"),
        sa.Column("entity_types", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("event_types", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("instructions", sa.Text(), nullable=False, server_default=""),
        sa.Column("prompt_template", sa.Text(), nullable=False, server_default=""),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("collections_pkey")),
    )

    op.create_table(
        "document_parts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("document_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["document_id"],
            ["documents.id"],
            name=op.f("document_parts_document_id_fkey"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("document_parts_pkey")),
    )

    op.add_column(
        "documents",
        sa.Column("collection_id", sa.Integer(), nullable=True),
    )
    op.add_column(
        "documents",
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_foreign_key(
        op.f("documents_collection_id_fkey"),
        "documents",
        "collections",
        ["collection_id"],
        ["id"],
    )

    op.add_column(
        "spans",
        sa.Column("document_part_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        op.f("spans_document_part_id_fkey"),
        "spans",
        "document_parts",
        ["document_part_id"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint(op.f("spans_document_part_id_fkey"), "spans", type_="foreignkey")
    op.drop_column("spans", "document_part_id")

    op.drop_constraint(op.f("documents_collection_id_fkey"), "documents", type_="foreignkey")
    op.drop_column("documents", "position")
    op.drop_column("documents", "collection_id")

    op.drop_table("document_parts")
    op.drop_table("collections")
