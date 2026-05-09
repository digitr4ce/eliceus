"""add embedding column to document_parts

Revision ID: 20260429_0001
Revises: 20260417_0001
Create Date: 2026-04-29

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260429_0001"
down_revision: Union[str, None] = "20260417_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


class Vector(sa.types.UserDefinedType):
    def __init__(self, dimensions: int) -> None:
        self.dimensions = dimensions

    def get_col_spec(self, **kw: object) -> str:
        return f"vector({self.dimensions})"


def upgrade() -> None:
    op.execute(
        "ALTER TABLE document_parts ADD COLUMN IF NOT EXISTS embedding vector(1536)"
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_document_parts_embedding_hnsw "
        "ON document_parts USING hnsw (embedding vector_cosine_ops)"
    )

    op.execute(
        "ALTER TABLE collections ADD COLUMN IF NOT EXISTS embedding_provider varchar(50) NOT NULL DEFAULT 'openai_compatible'"
    )
    op.execute(
        "ALTER TABLE collections ADD COLUMN IF NOT EXISTS encrypted_embedding_api_key text NOT NULL DEFAULT ''"
    )
    op.execute(
        "ALTER TABLE collections ADD COLUMN IF NOT EXISTS embedding_endpoint text NOT NULL DEFAULT ''"
    )
    op.execute(
        "ALTER TABLE collections ADD COLUMN IF NOT EXISTS embedding_model varchar(100) NOT NULL DEFAULT 'text-embedding-3-small'"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE collections DROP COLUMN IF EXISTS embedding_model")
    op.execute("ALTER TABLE collections DROP COLUMN IF EXISTS embedding_endpoint")
    op.execute("ALTER TABLE collections DROP COLUMN IF EXISTS encrypted_embedding_api_key")
    op.execute("ALTER TABLE collections DROP COLUMN IF EXISTS embedding_provider")
    op.execute("DROP INDEX IF EXISTS ix_document_parts_embedding_hnsw")
    op.execute("ALTER TABLE document_parts DROP COLUMN IF EXISTS embedding")
