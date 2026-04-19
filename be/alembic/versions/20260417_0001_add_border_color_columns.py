"""add border color columns to collections

Revision ID: 20260417_0001
Revises: 20260416_0001
Create Date: 2026-04-17

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260417_0001"
down_revision: Union[str, None] = "20260416_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "collections",
        sa.Column("entity_border_color", sa.String(7), nullable=True),
    )
    op.add_column(
        "collections",
        sa.Column("event_border_color", sa.String(7), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("collections", "event_border_color")
    op.drop_column("collections", "entity_border_color")
