"""Add embedding_error column to document_parts

Revision ID: 20260509_0001
Revises: 20260505_0001
Create Date: 2026-05-09

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260509_0001"
down_revision: Union[str, None] = "20260505_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        "ALTER TABLE document_parts ADD COLUMN IF NOT EXISTS embedding_error text"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE document_parts DROP COLUMN IF EXISTS embedding_error")
