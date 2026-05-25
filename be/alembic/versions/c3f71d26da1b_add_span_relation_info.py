"""add_span_relation_info

Revision ID: c3f71d26da1b
Revises: f7a4a6ff2130
Create Date: 2026-05-19 12:44:20.457508

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'c3f71d26da1b'
down_revision: Union[str, Sequence[str], None] = 'f7a4a6ff2130'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('spans', sa.Column('relation_info', postgresql.JSONB, nullable=True))


def downgrade() -> None:
    op.drop_column('spans', 'relation_info')
