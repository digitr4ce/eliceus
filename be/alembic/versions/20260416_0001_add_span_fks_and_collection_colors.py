"""add span fks and collection entity_type_colors

Revision ID: 20260416_0001
Revises: 20260412_0002
Create Date: 2026-04-16 15:01:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "20260416_0001"
down_revision: Union[str, Sequence[str], None] = "20260412_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "spans",
        sa.Column("entity_id", sa.Integer(), nullable=True),
    )
    op.add_column(
        "spans",
        sa.Column("event_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "fk_spans_entity_id",
        "spans",
        "entities",
        ["entity_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_spans_event_id",
        "spans",
        "events",
        ["event_id"],
        ["id"],
    )
    op.add_column(
        "collections",
        sa.Column("entity_type_colors", postgresql.JSONB(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("collections", "entity_type_colors")
    op.drop_constraint("fk_spans_event_id", "spans", type_="foreignkey")
    op.drop_constraint("fk_spans_entity_id", "spans", type_="foreignkey")
    op.drop_column("spans", "event_id")
    op.drop_column("spans", "entity_id")
