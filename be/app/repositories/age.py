import json
from typing import Any

from sqlalchemy import text
from sqlmodel.ext.asyncio.session import AsyncSession


GRAPH_NAME = "knowledge"


def _parse_agtype(value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, (int, float, dict, list)):
        return value
    try:
        if isinstance(value, str):
            if value.endswith("::vertex"):
                value = value[:-8]
            elif value.endswith("::edge"):
                value = value[:-6]
            elif value.endswith("::path"):
                value = value[:-6]
        return json.loads(value)
    except Exception:
        return value


async def exec_cypher(
    session: AsyncSession, query: str, params: dict | None = None
) -> None:
    safe_query = query.replace(":", r"\:")
    if params is None:
        stmt = text(f"SELECT * FROM ag_catalog.cypher('{GRAPH_NAME}', $${safe_query}$$) AS (v ag_catalog.agtype)")
        result = await session.exec(stmt)
        result.all()
        return

    stmt = text(
        f"SELECT * FROM ag_catalog.cypher('{GRAPH_NAME}', $${safe_query}$$, CAST(:params AS ag_catalog.agtype)) AS (v ag_catalog.agtype)"
    )
    result = await session.exec(
        stmt,
        params={"params": json.dumps(params)},
    )
    result.all()

async def fetch_cypher(
    session: AsyncSession, query: str, params: dict | None = None
) -> list[Any]:
    safe_query = query.replace(":", r"\:")
    if params is None:
        stmt = text(f"SELECT * FROM ag_catalog.cypher('{GRAPH_NAME}', $${safe_query}$$) AS (v ag_catalog.agtype)")
        result = await session.exec(stmt)
    else:
        stmt = text(
            f"SELECT * FROM ag_catalog.cypher('{GRAPH_NAME}', $${safe_query}$$, CAST(:params AS ag_catalog.agtype)) AS (v ag_catalog.agtype)"
        )
        result = await session.exec(
            stmt,
            params={"params": json.dumps(params)},
        )
    return [_parse_agtype(row[0]) for row in result.fetchall()]
