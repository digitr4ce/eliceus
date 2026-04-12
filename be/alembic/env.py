from logging.config import fileConfig
from typing import Sequence, Union

from alembic import context
from alembic.operations import ops
from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel

from app.core.config import settings
import app.models  # noqa: F401 — register models in SQLModel.metadata

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option(
    "sqlalchemy.url", str(settings.SQLALCHEMY_SYNC_DATABASE_URI).replace("%", "%%")
)

target_metadata = SQLModel.metadata

# Naming conventions so Alembic autogenerates consistent constraint/index names
naming_convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}
target_metadata.naming_convention = naming_convention


def include_object(object, name, type_, reflected, compare_to):
    """Skip indexes — pgvector type not recognized → false drop detections."""
    if type_ == "index":
        return False
    return True


def process_revision_directives(context, revision, directives):
    """Strip false-positive FK rename ops from autogenerate.

    These appear because Alembic compares FK names/naming conventions
    even when the actual constraint is unchanged.
    """
    for directive in directives:
        directive.upgrade_ops.ops = list(
            _filter_fk_ops(directive.upgrade_ops.ops)
        )
        directive.downgrade_ops.ops = list(
            _filter_fk_ops(directive.downgrade_ops.ops)
        )


def _filter_fk_ops(ops_list):
    """Yield ops that are NOT FK constraint changes."""
    from alembic.operations.ops import CreateForeignKeyOp, DropConstraintOp, ModifyTableOps

    for op in ops_list:
        if isinstance(op, (CreateForeignKeyOp, DropConstraintOp)):
            continue
        if isinstance(op, ModifyTableOps):
            op.ops = list(_filter_fk_ops(op.ops))
            if not op.ops:
                continue
        yield op


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        include_object=include_object,
        process_revision_directives=process_revision_directives,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
        future=True,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            include_object=include_object,
            process_revision_directives=process_revision_directives,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
