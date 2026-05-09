import sqlalchemy as sa
from pgvector.sqlalchemy import VECTOR

EMBEDDING_DIMENSION = 2048


class Vector(VECTOR):
    """Extends pgvector's VECTOR type to handle asyncpg properly.

    When using asyncpg with pgvector's codec registered, Python lists must be
    passed through as-is so asyncpg can use its native type codec. The default
    ``bind_processor`` converts values to strings, which asyncpg then sends as
    text parameters, causing type mismatch errors.
    """

    cache_ok = True

    def bind_processor(self, dialect):
        if dialect.name == "postgresql" and dialect.driver == "asyncpg":
            return None
        return super().bind_processor(dialect)