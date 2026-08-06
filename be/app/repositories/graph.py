from typing import Any, Iterable

from sqlalchemy import text
from sqlalchemy.orm import selectinload
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import Collection, Document, DocumentPart, Entity, Event, Span
from app.repositories.age import exec_cypher, fetch_cypher, parse_agtype

# TODO: We will want to create a folder and break this up into its components soon
# TODO: This is broken. Needs redoing.

async def ensure_collection_node(session: AsyncSession, collection_id: int, title: str | None = None) -> None:
    await exec_cypher(
        session,
        "MERGE (c:Collection {id: $collection_id}) SET c.title = coalesce($title, c.title, '') RETURN c",
        {"collection_id": collection_id, "title": title},
    )


async def ensure_document_node(session: AsyncSession, document_id: int, title: str | None = None) -> None:
    await exec_cypher(
        session,
        "MERGE (d:Document {id: $doc_id}) SET d.title = coalesce($title, d.title, '') RETURN d",
        {"doc_id": document_id, "title": title},
    )


async def create_belongs_to_edge(
    session: AsyncSession, document_id: int, collection_id: int
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (c:Collection {id: $collection_id})
        MATCH (d:Document {id: $doc_id})
        MERGE (d)-[:BELONGS_TO]->(c)
        """,
        {"collection_id": collection_id, "doc_id": document_id},
    )


async def ensure_entity_node(session: AsyncSession, entity_id: int, label: str | None = None, type: str | None = None) -> None:
    await exec_cypher(
        session,
        "MERGE (e:Entity {id: $entity_id}) SET e.label = coalesce($label, e.label, ''), e.type = coalesce($type, e.type, '') RETURN e",
        {"entity_id": entity_id, "label": label, "type": type},
    )


async def ensure_event_node(session: AsyncSession, event_id: int, label: str | None = None, type: str | None = None) -> None:
    await exec_cypher(
        session,
        "MERGE (e:Event {id: $event_id}) SET e.label = coalesce($label, e.label, ''), e.type = coalesce($type, e.type, '') RETURN e",
        {"event_id": event_id, "label": label, "type": type},
    )


async def create_mentions_edge(
    session: AsyncSession,
    document_id: int,
    entity_id: int,
    span_id: int,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (d:Document {id: $doc_id})
        MATCH (e:Entity {id: $entity_id})
        MERGE (d)-[m:MENTIONS {span_id: $span_id}]->(e)
        SET m.document_part_id = $document_part_id, m.start_offset = $start_offset, m.end_offset = $end_offset
        RETURN m
        """,
        {
            "doc_id": document_id,
            "entity_id": entity_id,
            "span_id": span_id,
            "document_part_id": document_part_id,
            "start_offset": start_offset,
            "end_offset": end_offset,
        },
    )


async def create_event_occurs_in(
    session: AsyncSession, event_id: int, document_id: int
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (e:Event {id: $event_id})
        MATCH (d:Document {id: $doc_id})
        MERGE (e)-[:OCCURS_IN]->(d)
        """,
        {"event_id": event_id, "doc_id": document_id},
    )


async def create_event_has_span_edge(
    session: AsyncSession,
    event_id: int,
    document_id: int,
    span_id: int,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (e:Event {id: $event_id})
        MATCH (d:Document {id: $doc_id})
        MERGE (e)-[h:HAS_SPAN {span_id: $span_id}]->(d)
        SET h.document_part_id = $document_part_id, h.start_offset = $start_offset, h.end_offset = $end_offset
        RETURN h
        """,
        {
            "event_id": event_id,
            "doc_id": document_id,
            "span_id": span_id,
            "document_part_id": document_part_id,
            "start_offset": start_offset,
            "end_offset": end_offset,
        },
    )


async def create_event_involves(
    session: AsyncSession, event_id: int, entity_id: int
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (e:Event {id: $event_id})
        MATCH (n:Entity {id: $entity_id})
        MERGE (e)-[:INVOLVES]->(n)
        """,
        {"event_id": event_id, "entity_id": entity_id},
    )


async def delete_event_involves(
    session: AsyncSession, event_id: int, entity_id: int
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (e:Event {id: $event_id})-[r:INVOLVES]->(n:Entity {id: $entity_id})
        DELETE r
        """,
        {"event_id": event_id, "entity_id": entity_id},
    )


async def create_relation(
    session: AsyncSession,
    from_label: str,
    from_id: int,
    to_label: str,
    to_id: int,
    relation: str,
) -> None:
    result = await fetch_cypher(
        session,
        f"""
        MATCH (a:{from_label} {{id: $from_id}})
        MATCH (b:{to_label} {{id: $to_id}})
        MERGE (a)-[:{relation}]->(b)
        RETURN a
        """,
        {"from_id": from_id, "to_id": to_id},
    )
    if not result:
        raise ValueError(f"Source ({from_label} #{from_id}) or target ({to_label} #{to_id}) not found in graph.")


async def delete_relation(
    session: AsyncSession,
    from_label: str,
    from_id: int,
    to_label: str,
    to_id: int,
    relation: str,
) -> None:
    await exec_cypher(
        session,
        f"""
        MATCH (a:{from_label} {{id: $from_id}})-[r:{relation}]->(b:{to_label} {{id: $to_id}})
        DELETE r
        """,
        {"from_id": from_id, "to_id": to_id},
    )


_STRUCTURAL_EDGES = {
    "BELONGS_TO", "MENTIONS", "OCCURS_IN", "HAS_SPAN",
    "ALIAS_OF", "EVENT_HAS_SPAN",
}


async def fetch_relations_for_collection(
    session: AsyncSession,
    collection_id: int,
) -> list[dict]:
    """Fetch user-created relation edges for a collection, excluding structural edges."""
    # Get all document IDs for this collection (relational DB)
    doc_result = await session.exec(
        select(Document.id).where(Document.collection_id == collection_id)
    )
    doc_ids = list(doc_result.all())
    if not doc_ids:
        return []

    # Get all part IDs for these documents (relational DB)
    part_id_result = await session.exec(
        select(DocumentPart.id).where(DocumentPart.document_id.in_(doc_ids))
    )
    part_ids = list(part_id_result.all())
    if not part_ids:
        return []

    # Get all entity and event IDs from spans in this collection (relational DB)
    span_result = await session.exec(
        select(Span.entity_id, Span.event_id).where(
            Span.document_part_id.in_(part_ids),
            Span.entity_id.isnot(None) | Span.event_id.isnot(None),
        )
    )
    node_ids: set[int] = set()
    for row in span_result.all():
        if row[0] is not None:
            node_ids.add(row[0])
        if row[1] is not None:
            node_ids.add(row[1])
    if not node_ids:
        return []

    entity_result = await session.exec(
        select(Entity.id, Entity.label).where(Entity.id.in_(node_ids))
    )
    entity_label_map: dict[int, str] = {row[0]: row[1] or "" for row in entity_result.all()}
    event_result = await session.exec(
        select(Event.id, Event.label).where(Event.id.in_(node_ids))
    )
    event_label_map: dict[int, str] = {row[0]: row[1] or "" for row in event_result.all()}

    # Fetch ALL nodes and edges from AGE, then filter in Python.
    # TODO: Learn cypher queries and improve this
    nodes_raw = await fetch_cypher(session, "MATCH (n) RETURN n")
    edges_raw = await fetch_cypher(session, "MATCH ()-[r]->() RETURN r")

    age_to_rel: dict[int, int] = {}
    # TODO: Why do we need the type commented here?
    age_to_type: dict[int, str] = {}   # age internal id → node type label
    node_info: dict[str, dict[int, dict]] = {}  # type → rel_id → {label}
    for n in nodes_raw:
        if not isinstance(n, dict):
            continue
        props = n.get("properties", {}) or {}
        rel_id = props.get("id")
        if rel_id is not None:
            node_type = n.get("label", "")
            age_to_rel[n["id"]] = rel_id
            age_to_type[n["id"]] = node_type
            info = node_info.setdefault(node_type, {})
            info[rel_id] = {
                "label": props.get("label") or props.get("title") or "",
            }

    def _resolve_label(rel_id: int, node_type: str) -> str:
        lbl = node_info.get(node_type, {}).get(rel_id, {}).get("label")
        if lbl:
            return lbl
        if node_type == "Entity":
            return entity_label_map.get(rel_id) or ""
        return event_label_map.get(rel_id) or ""

    results = []
    seen = set()
    for edge in edges_raw:
        if not isinstance(edge, dict):
            continue
        rel_type = edge.get("label", "")
        if not rel_type or rel_type in _STRUCTURAL_EDGES:
            continue
        start_rel_id = age_to_rel.get(edge.get("start_id"))
        end_rel_id = age_to_rel.get(edge.get("end_id"))
        if start_rel_id is None or end_rel_id is None:
            continue
        if start_rel_id not in node_ids or end_rel_id not in node_ids:
            continue
        edge_key = (start_rel_id, end_rel_id, rel_type)
        if edge_key in seen:
            continue
        seen.add(edge_key)

        start_type = age_to_type.get(edge.get("start_id"), "")
        end_type = age_to_type.get(edge.get("end_id"), "")

        results.append({
            "from_type": start_type,
            "from_id": start_rel_id,
            "from_label": _resolve_label(start_rel_id, start_type),
            "to_type": end_type,
            "to_id": end_rel_id,
            "to_label": _resolve_label(end_rel_id, end_type),
            "relation": rel_type,
        })

    return results


async def get_entity_ids_for_spans(
    session: AsyncSession, document_id: int, span_ids: Iterable[int]
) -> list[int]:
    span_ids_list = list(span_ids)
    if not span_ids_list:
        return []

    rows = await fetch_cypher(
        session,
        """
        MATCH (d:Document {id: $doc_id})-[m:MENTIONS]->(e:Entity)
        WHERE m.span_id IN $span_ids
        RETURN DISTINCT e.id
        """,
        {"doc_id": document_id, "span_ids": span_ids_list},
    )
    return [int(value) for value in rows if value is not None]

# TODO: This is really formulaic. Simplify.
def _in_scope(
    label_type: str,
    rel_id: int,
    coll_ids: set[int] | None,
    doc_ids: set[int] | None,
    entity_ids: set[int] | None,
    event_ids: set[int] | None,
) -> bool:
    if label_type == "Collection":
        return coll_ids is not None and rel_id in coll_ids
    if label_type == "Document":
        return doc_ids is not None and rel_id in doc_ids
    if label_type == "Entity":
        return entity_ids is not None and rel_id in entity_ids
    if label_type == "Event":
        return event_ids is not None and rel_id in event_ids
    return True

# TODO: Simplify this logic
async def fetch_graph(
    session: AsyncSession,
    collection_id: int | None = None,
    document_id: int | None = None,
) -> dict[str, list]:
    """Fetch graph nodes and edges, optionally scoped to a collection or document."""
    if document_id is not None:
        doc = (await session.exec(select(Document).where(Document.id == document_id))).first()
        if not doc:
            return {"nodes": [], "edges": []}
        scoped_doc_ids = {document_id}
        scoped_coll_ids = {doc.collection_id}
    elif collection_id is not None:
        scoped_coll_ids = {collection_id}
        scoped_doc_ids = set(
            (await session.exec(
                select(Document.id).where(Document.collection_id == collection_id)
            )).all()
        )
    else:
        scoped_doc_ids = None
        scoped_coll_ids = None

    if scoped_doc_ids is not None:
        scoped_part_ids = set(
            (await session.exec(
                select(DocumentPart.id).where(DocumentPart.document_id.in_(scoped_doc_ids))
            )).all()
        )
        scoped_entity_ids = set(
            (await session.exec(
                select(Span.entity_id)
                .where(Span.document_part_id.in_(scoped_part_ids))
                .where(Span.entity_id.isnot(None))
            )).all()
        )
        scoped_event_ids = set(
            (await session.exec(
                select(Span.event_id)
                .where(Span.document_part_id.in_(scoped_part_ids))
                .where(Span.event_id.isnot(None))
            )).all()
        )
        for doc_id in scoped_doc_ids:
            rows = await fetch_cypher(
                session,
                "MATCH (e:Event)-[:OCCURS_IN]->(d:Document {id: $doc_id}) RETURN DISTINCT e.id",
                {"doc_id": doc_id},
            )
            for row in rows:
                if isinstance(row, dict):
                    val = row.get("id")
                else:
                    val = row
                if val is not None:
                    scoped_event_ids.add(int(val))
        for doc_id in scoped_doc_ids:
            rows = await fetch_cypher(
                session,
                "MATCH (e:Event)-[:OCCURS_IN]->(d:Document {id: $doc_id}) MATCH (e)-[r]-(c:Entity) RETURN DISTINCT c.id",
                {"doc_id": doc_id},
            )
            for row in rows:
                if isinstance(row, dict):
                    val = row.get("id")
                else:
                    val = row
                if val is not None:
                    scoped_entity_ids.add(int(val))
        scoped_node_ids = scoped_coll_ids | scoped_doc_ids | scoped_entity_ids | scoped_event_ids
    else:
        scoped_node_ids = None

    nodes_raw = await fetch_cypher(session, "MATCH (n) RETURN n")
    age_to_rel_id: dict[int, int] = {}
    # TODO: Add better types here
    age_to_type: dict[int, str] = {}   # age internal id → type label
    nodes_list: list[dict] = []        # node dicts keyed by "Entity-3" style ID

    for n in nodes_raw:
        if not isinstance(n, dict):
            continue
        props = n.get("properties", {}) or {}
        rel_id = props.get("id")
        if rel_id is None:
            continue
        label_type = n.get("label", "")
        node_id = f"{label_type}-{rel_id}"
        age_to_rel_id[n["id"]] = rel_id
        age_to_type[n["id"]] = label_type
        nodes_list.append({
            "id": node_id,
            "label": label_type,
            "text": props.get("label") or props.get("title"),
            "properties": props,
        })

    # Gather all unique (label_type, rel_id) combos for label lookup
    all_ids_by_type: dict[str, list[int]] = {}
    for n in nodes_list:
        all_ids_by_type.setdefault(n["label"], []).append(int(n["id"].split("-", 1)[1]))

    label_map: dict[int, str] = {}
    for model_type, model, col in [
        ("Entity", Entity, Entity.label),
        ("Event", Event, Event.label),
        ("Document", Document, Document.title),
        ("Collection", Collection, Collection.title),
    ]:
        ids = all_ids_by_type.get(model_type, [])
        if ids:
            for row in (await session.exec(select(model.id, col).where(model.id.in_(ids)))).all():
                if row[1]:
                    label_map[row.id] = row[1]

    nodes = []
    for n in nodes_list:
        rel_id = int(n["id"].rsplit("-", 1)[1])
        if scoped_node_ids is not None:
            lt = n["label"]
            # TODO: Formulaic, again.
            if lt == "Collection" and rel_id not in scoped_coll_ids:
                continue
            if lt == "Document" and rel_id not in scoped_doc_ids:
                continue
            if lt == "Entity" and rel_id not in scoped_entity_ids:
                continue
            if lt == "Event" and rel_id not in scoped_event_ids:
                continue
        nodes.append({
            "id": n["id"],
            "label": n["label"],
            "text": n["text"] or label_map.get(rel_id),
            "properties": n["properties"],
        })

    edges_raw = await fetch_cypher(session, "MATCH ()-[r]->() RETURN r")
    edges = []
    for e in edges_raw:
        if not isinstance(e, dict):
            continue
        start_rel = age_to_rel_id.get(e.get("start_id"))
        end_rel = age_to_rel_id.get(e.get("end_id"))
        if start_rel is None or end_rel is None:
            continue
        start_type = age_to_type.get(e.get("start_id"), "")
        end_type = age_to_type.get(e.get("end_id"), "")
        if scoped_node_ids is not None:
            if not _in_scope(start_type, start_rel, scoped_coll_ids, scoped_doc_ids, scoped_entity_ids, scoped_event_ids):
                continue
            if not _in_scope(end_type, end_rel, scoped_coll_ids, scoped_doc_ids, scoped_entity_ids, scoped_event_ids):
                continue
        edges.append({
            "id": str(e["id"]),
            "label": e["label"],
            "start_id": f"{start_type}-{start_rel}",
            "end_id": f"{end_type}-{end_rel}",
            "properties": e.get("properties", {}),
        })

    return {"nodes": nodes, "edges": edges}


async def run_cypher_query(
    session: AsyncSession,
    query: str,
    params: dict | None = None,
) -> dict[str, Any]:
    rows = await fetch_cypher(session, query, params)

    def normalize(value: Any) -> Any:
        if isinstance(value, str):
            return parse_agtype(value)
        if isinstance(value, list):
            return [normalize(v) for v in value]
        if isinstance(value, dict):
            return {k: normalize(v) for k, v in value.items()}
        return value

    def contains_graph(value: Any, depth: int = 0) -> bool:
        if depth > 10:
            return False
        if isinstance(value, dict):
            if isinstance(value.get("id"), int) and "label" in value and "properties" in value:
                return True
            return any(contains_graph(v, depth + 1) for v in value.values())
        if isinstance(value, list):
            return any(contains_graph(v, depth + 1) for v in value)
        return False

    vertices: dict[int, dict] = {}
    edges: list[dict] = []
    scalars: list[Any] = []

    def collect_graph(value: Any, depth: int = 0) -> None:
        if depth > 10:
            return
        if isinstance(value, dict):
            if isinstance(value.get("id"), int) and "label" in value and "properties" in value:
                if "start_id" in value or "end_id" in value:
                    edges.append(value)
                else:
                    vertices.setdefault(value["id"], value)
            else:
                for v in value.values():
                    collect_graph(v, depth + 1)
        elif isinstance(value, list):
            for v in value:
                collect_graph(v, depth + 1)

    for row in rows:
        normalized = normalize(row)
        if contains_graph(normalized):
            collect_graph(normalized)
        else:
            scalars.append(normalized)

    if not vertices and not edges:
        return {"graph": None, "rows": scalars}

    age_to_node_id: dict[int, str] = {}
    nodes: dict[str, dict] = {}

    def add_vertex(age_id: int, vertex: dict) -> None:
        label_type = vertex.get("label") or "Node"
        props = vertex.get("properties", {}) or {}
        rel_id = props.get("id")
        node_id = f"{label_type}-{rel_id}" if rel_id is not None else f"{label_type}-{age_id}"
        age_to_node_id[age_id] = node_id
        nodes[node_id] = {
            "id": node_id,
            "label": label_type,
            "text": props.get("label") or props.get("title"),
            "properties": props,
        }

    for age_id, vertex in vertices.items():
        add_vertex(age_id, vertex)

    missing_ids = {
        endpoint
        for edge in edges
        for endpoint in (edge.get("start_id"), edge.get("end_id"))
        if isinstance(endpoint, int) and endpoint not in age_to_node_id
    }
    for age_id in missing_ids:
        found = await fetch_cypher(
            session,
            "MATCH (n) WHERE id(n) = $id RETURN n",
            {"id": age_id},
        )
        if found:
            add_vertex(age_id, found[0])

    graph_edges = []
    for edge in edges:
        start = age_to_node_id.get(edge.get("start_id"))
        end = age_to_node_id.get(edge.get("end_id"))
        if start is None or end is None:
            continue
        graph_edges.append({
            "id": str(edge["id"]),
            "label": edge.get("label", ""),
            "start_id": start,
            "end_id": end,
            "properties": edge.get("properties", {}),
        })

    return {"graph": {"nodes": list(nodes.values()), "edges": graph_edges}, "rows": []}


async def list_entities_for_document(
    session: AsyncSession,
    document_id: int,
    limit: int = 500,
    offset: int = 0,
) -> list[Entity]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (d:Document {id: $doc_id})-[m:MENTIONS]->(e:Entity)
        RETURN DISTINCT e.id
        ORDER BY e.id DESC
        """,
        {"doc_id": document_id},
    )
    entity_ids = [int(value) for value in rows if value is not None]
    if not entity_ids:
        return []
    result = await session.exec(
        select(Entity)
        .where(Entity.id.in_(entity_ids))
        .order_by(Entity.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())


async def list_events_for_document(
    session: AsyncSession,
    document_id: int,
    limit: int = 500,
    offset: int = 0,
) -> list[Event]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (e:Event)-[:OCCURS_IN]->(d:Document {id: $doc_id})
        RETURN DISTINCT e.id
        ORDER BY e.id DESC
        """,
        {"doc_id": document_id},
    )
    event_ids = [int(value) for value in rows if value is not None]
    if not event_ids:
        return []
    result = await session.exec(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())


async def create_alias_of_edge(
    session: AsyncSession, nickname_id: int, main_entity_id: int
) -> None:
    await exec_cypher(
        session,
        """
        MATCH (n:Entity {id: $nickname_id})
        MATCH (m:Entity {id: $main_entity_id})
        MERGE (n)-[:ALIAS_OF]->(m)
        """,
        {"nickname_id": nickname_id, "main_entity_id": main_entity_id},
    )


async def delete_alias_of_edge(session: AsyncSession, nickname_id: int) -> None:
    await exec_cypher(
        session,
        """
        MATCH (n:Entity {id: $nickname_id})-[r:ALIAS_OF]->(m:Entity)
        DELETE r
        """,
        {"nickname_id": nickname_id},
    )


async def get_alias_info(session: AsyncSession, entity_id: int) -> dict:
    rows = await fetch_cypher(
        session,
        """
        MATCH (n:Entity {id: $entity_id})-[:ALIAS_OF]->(m:Entity)
        RETURN m.id
        """,
        {"entity_id": entity_id},
    )
    main_entity_id = int(rows[0]) if rows else None

    nicknames_raw = await fetch_cypher(
        session,
        """
        MATCH (n:Entity)-[:ALIAS_OF]->(m:Entity {id: $entity_id})
        RETURN n.id
        """,
        {"entity_id": entity_id},
    )
    nickname_ids = [int(v) for v in nicknames_raw if v is not None]

    return {
        "main_entity_id": main_entity_id,
        "nickname_ids": nickname_ids,
    }


async def list_entities_for_collection(
    session: AsyncSession,
    collection_id: int,
    limit: int = 500,
    offset: int = 0,
) -> list[Entity]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (c:Collection {id: $collection_id})<-[:BELONGS_TO]-(d:Document)-[m:MENTIONS]->(e:Entity)
        RETURN DISTINCT e.id
        ORDER BY e.id DESC
        """,
        {"collection_id": collection_id},
    )
    entity_ids = [int(value) for value in rows if value is not None]
    if not entity_ids:
        return []
    result = await session.exec(
        select(Entity)
        .where(Entity.id.in_(entity_ids))
        .order_by(Entity.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())


async def list_events_for_collection(
    session: AsyncSession,
    collection_id: int,
    limit: int = 500,
    offset: int = 0,
) -> list[Event]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (c:Collection {id: $collection_id})<-[:BELONGS_TO]-(d:Document)<-[:OCCURS_IN]-(e:Event)
        RETURN DISTINCT e.id
        ORDER BY e.id DESC
        """,
        {"collection_id": collection_id},
    )
    event_ids = [int(value) for value in rows if value is not None]
    if not event_ids:
        return []
    result = await session.exec(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())


async def get_involved_entity_ids_for_event(
    session: AsyncSession, event_id: int
) -> list[int]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (ev:Event {id: $event_id})-[:INVOLVES]->(e:Entity)
        RETURN e.id
        """,
        {"event_id": event_id},
    )
    return [int(value) for value in rows if value is not None]


async def list_events_involving_entity(
    session: AsyncSession,
    entity_id: int,
    limit: int = 500,
    offset: int = 0,
) -> list[Event]:
    rows = await fetch_cypher(
        session,
        """
        MATCH (ev:Event)-[:INVOLVES]->(e:Entity {id: $entity_id})
        RETURN DISTINCT ev.id
        ORDER BY ev.id DESC
        """,
        {"entity_id": entity_id},
    )
    event_ids = [int(value) for value in rows if value is not None]
    if not event_ids:
        return []
    result = await session.exec(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.all())
