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


def parse_agtype(text: str) -> Any:
    value, _ = _parse_agtype_value(text.strip())
    return value


def _parse_agtype_value(text: str) -> tuple[Any, str]:
    if not text:
        return None, ""
    ch = text[0]
    if ch == '"':
        return _parse_string(text)
    if ch == "{":
        return _parse_agtype_object(text)
    if ch == "[":
        return _parse_agtype_array(text)
    i = 0
    while i < len(text) and text[i] not in ",]}":
        i += 1
    token = text[:i].strip()
    rest = text[i:]
    if token in ("true", "false", "null"):
        return json.loads(token), rest
    try:
        return int(token), rest
    except ValueError:
        try:
            return float(token), rest
        except ValueError:
            return token, rest


def _parse_string(text: str) -> tuple[str, str]:
    i = 1
    while i < len(text):
        if text[i] == "\\":
            i += 2
            continue
        if text[i] == '"':
            return json.loads(text[: i + 1]), text[i + 1 :]
        i += 1
    return json.loads(text), ""


def _strip_agtype_suffix(rest: str) -> str:
    stripped = rest.lstrip()
    if stripped.startswith("::"):
        j = 2
        while j < len(stripped) and stripped[j].isalnum():
            j += 1
        return stripped[j:]
    return rest


def _parse_agtype_object(text: str) -> tuple[dict, str]:
    obj: dict = {}
    i = 1  # skip '{'
    n = len(text)
    while i < n:
        while i < n and text[i] in " \t\n\r,:":
            i += 1
        if i < n and text[i] == "}":
            return obj, text[i + 1 :]
        key, rest = _parse_string(text[i:])
        i = n - len(rest)
        while i < n and text[i] in " \t\n\r:":
            i += 1
        value, rest = _parse_agtype_value(text[i:])
        obj[key] = value
        i = n - len(rest)
        rest = _strip_agtype_suffix(rest)
        i = n - len(rest)
    return obj, ""


def _parse_agtype_array(text: str) -> tuple[list, str]:
    arr: list = []
    i = 1
    n = len(text)
    while i < n:
        while i < n and text[i] in " \t\n\r,":
            i += 1
        if i < n and text[i] == "]":
            return arr, text[i + 1 :]
        value, rest = _parse_agtype_value(text[i:])
        arr.append(value)
        i = n - len(rest)
        rest = _strip_agtype_suffix(rest)
        i = n - len(rest)
    return arr, ""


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
