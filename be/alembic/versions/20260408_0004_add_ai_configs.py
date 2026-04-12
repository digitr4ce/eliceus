"""add ai_configs table

Revision ID: 20260408_0004
Revises: 20260320_0003
Create Date: 2026-04-08 00:00:00
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20260408_0004"
down_revision: Union[str, Sequence[str], None] = "20260320_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "ai_configs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("document_id", sa.Integer(), nullable=False),
        sa.Column(
            "api_endpoint", sa.String(length=500), nullable=False, server_default=""
        ),
        sa.Column("api_key_encrypted", sa.Text(), nullable=False, server_default=""),
        sa.Column(
            "model", sa.String(length=100), nullable=False, server_default="gpt-4o"
        ),
        sa.Column("prompt_template", sa.Text(), nullable=False, server_default=""),
        sa.Column(
            "entity_types",
            postgresql.JSONB(),
            nullable=False,
            server_default='["Person", "Organization", "Location", "Date", "Concept"]',
        ),
        sa.Column(
            "event_types",
            postgresql.JSONB(),
            nullable=False,
            server_default='["Action", "Interaction", "Change"]',
        ),
        sa.Column(
            "instructions",
            sa.Text(),
            nullable=False,
            server_default="Extract all relevant entities and events from the document. Be precise with offsets.",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(["document_id"], ["documents.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("document_id"),
    )


def downgrade() -> None:
    op.drop_table("ai_configs")
