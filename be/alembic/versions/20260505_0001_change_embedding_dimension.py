"""Change embedding dimension from 1536 to 2048

Revision ID: 20260505_0001
Revises: 20260429_0001
Create Date: 2026-05-05

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260505_0001"
down_revision: Union[str, None] = "20260429_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


class Vector(sa.types.UserDefinedType):
    def __init__(self, dimensions: int) -> None:
        self.dimensions = dimensions

    def get_col_spec(self, **kw: object) -> str:
        return f"vector({self.dimensions})"


def upgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_document_parts_embedding_hnsw")
    op.execute("ALTER TABLE document_parts DROP COLUMN IF EXISTS embedding")
    op.execute("ALTER TABLE document_parts ADD COLUMN embedding vector(2048)")


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_document_parts_embedding_hnsw")
    op.execute("ALTER TABLE document_parts DROP COLUMN IF EXISTS embedding")
    op.execute("ALTER TABLE document_parts ADD COLUMN embedding vector(1536)")
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_document_parts_embedding_hnsw "
        "ON document_parts USING hnsw (embedding vector_cosine_ops) "
        "WITH (m = 16, ef_construction = 64)"
    )