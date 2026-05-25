"""add_relation_type_colors

Revision ID: f7a4a6ff2130
Revises: 20260509_0001
Create Date: 2026-05-19 12:30:20.457508

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'f7a4a6ff2130'
down_revision: Union[str, Sequence[str], None] = '20260509_0001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('collections', sa.Column('relation_type_colors', postgresql.JSONB, nullable=True))
    op.add_column('collections', sa.Column('relation_border_color', sa.String(7), nullable=True))


def downgrade() -> None:
    op.drop_column('collections', 'relation_border_color')
    op.drop_column('collections', 'relation_type_colors')
