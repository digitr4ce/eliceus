from typing import Iterable

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Collection, Document, DocumentPart, Entity, Event, Span
from app.repositories.age import exec_cypher, fetch_cypher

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


async def create_relation(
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
        MATCH (a:{from_label} {{id: $from_id}})
        MATCH (b:{to_label} {{id: $to_id}})
        MERGE (a)-[:{relation}]->(b)
        """,
        {"from_id": from_id, "to_id": to_id},
    )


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
    "BELONGS_TO", "MENTIONS", "OCCURS_IN", "HAS_SPAN", "INVOLVES",
    "ALIAS_OF", "EVENT_HAS_SPAN",
}


async def fetch_relations_for_collection(
    session: AsyncSession,
    collection_id: int,
) -> list[dict]:
    """Fetch user-created relation edges for a collection, excluding structural edges."""
    # Get all document IDs for this collection first (relational DB)
    doc_result = await session.execute(
        select(Document.id).where(Document.collection_id == collection_id)
    )
    doc_ids = [r[0] for r in doc_result.all()]
    if not doc_ids:
        return []

    # Get all entity IDs (via MENTIONS) and event IDs (via HAS_SPAN or OCCURS_IN) for these documents
    nodes_raw = await fetch_cypher(
        session,
        """
        MATCH (d:Document)-[:MENTIONS]->(e:Entity)
        WHERE d.id IN $doc_ids
        RETURN e.id AS nid, e.label AS nlabel, 'Entity' AS ntype
        UNION
        MATCH (ev:Event)-[:HAS_SPAN]->(d:Document)
        WHERE d.id IN $doc_ids
        RETURN ev.id AS nid, ev.label AS nlabel, 'Event' AS ntype
        UNION
        MATCH (ev:Event)-[:OCCURS_IN]->(d:Document)
        WHERE d.id IN $doc_ids
        RETURN ev.id AS nid, ev.label AS nlabel, 'Event' AS ntype
        """,
        {"doc_ids": doc_ids},
    )
    node_ids = set()
    node_labels = {}
    node_types = {}
    for row in nodes_raw:
        if isinstance(row, dict) and row.get("nid") is not None:
            node_ids.add(row["nid"])
            node_labels[row["nid"]] = row.get("nlabel", "")
            node_types[row["nid"]] = row.get("ntype", "")

    if not node_ids:
        return []

    # Fetch all edges between these nodes, excluding structural ones
    edges_raw = await fetch_cypher(
        session,
        """
        MATCH (a)-[r]->(b)
        WHERE a.id IN $node_ids AND b.id IN $node_ids
        AND NOT type(r) IN $structural
        RETURN r, a, b
        """,
        {"node_ids": list(node_ids), "structural": list(_STRUCTURAL_EDGES)},
    )

    results = []
    seen = set()
    for item in edges_raw:
        if not isinstance(item, dict):
            continue
        edge = item.get("r")
        if not edge or not isinstance(edge, dict):
            continue
        rel_type = edge.get("label", "")
        if not rel_type or rel_type in _STRUCTURAL_EDGES:
            continue
        start_node = item.get("a")
        end_node = item.get("b")
        if not start_node or not end_node:
            continue
        start_props = start_node.get("properties", {}) or {}
        end_props = end_node.get("properties", {}) or {}
        edge_key = (start_props.get("id"), end_props.get("id"), rel_type)
        if edge_key in seen:
            continue
        seen.add(edge_key)
        results.append({
            "from_type": start_node.get("label", ""),
            "from_id": start_props.get("id"),
            "from_label": start_props.get("label") or start_props.get("title") or node_labels.get(start_props.get("id"), ""),
            "to_type": end_node.get("label", ""),
            "to_id": end_props.get("id"),
            "to_label": end_props.get("label") or end_props.get("title") or node_labels.get(end_props.get("id"), ""),
            "relation": rel_type,
        })

    return [r for r in results if r["from_id"] is not None and r["to_id"] is not None]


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


async def fetch_full_graph(session: AsyncSession) -> dict[str, list]:
    nodes_raw = await fetch_cypher(session, "MATCH (n) RETURN n")
    edges_raw = await fetch_cypher(session, "MATCH ()-[r]->() RETURN r")

    # AGE returns internal graph IDs as n["id"]; the relational ID is in n["properties"]["id"]
    age_to_rel_id: dict[int, int] = {}
    rel_ids_by_label: dict[str, list[int]] = {}

    for n in nodes_raw:
        if isinstance(n, dict):
            props = n.get("properties", {}) or {}
            rel_id = props.get("id")
            if rel_id is not None:
                age_to_rel_id[n["id"]] = rel_id
                rel_ids_by_label.setdefault(n["label"], []).append(rel_id)

    label_map: dict[int, str] = {}
    for rel_ids, model, col in [
        (rel_ids_by_label.get("Entity", []), Entity, Entity.label),
        (rel_ids_by_label.get("Event", []), Event, Event.label),
        (rel_ids_by_label.get("Document", []), Document, Document.title),
        (rel_ids_by_label.get("Collection", []), Collection, Collection.title),
    ]:
        if rel_ids:
            for row in (await session.execute(select(model.id, col).where(model.id.in_(rel_ids)))).all():
                label_map[row.id] = row[1] or ""

    nodes = []
    for n in nodes_raw:
        if not isinstance(n, dict):
            continue
        props = n.get("properties", {}) or {}
        rel_id = props.get("id")
        if rel_id is None:
            continue
        nodes.append({
            "id": rel_id,
            "label": n["label"],
            "text": props.get("title") or props.get("label") or label_map.get(rel_id) or None,
            "properties": props,
        })

    edges = []
    for e in edges_raw:
        if isinstance(e, dict):
            edges.append({
                "id": e["id"],
                "label": e["label"],
                "start_id": age_to_rel_id.get(e["start_id"], e["start_id"]),
                "end_id": age_to_rel_id.get(e["end_id"], e["end_id"]),
                "properties": e.get("properties", {}),
            })

    return {"nodes": nodes, "edges": edges}


async def fetch_filtered_graph(
    session: AsyncSession,
    collection_id: int | None = None,
    document_id: int | None = None,
) -> dict[str, list]:
    # Get document IDs in scope
    if document_id is not None:
        doc_result = await session.execute(select(Document).where(Document.id == document_id))
        doc = doc_result.scalar_one_or_none()
        if not doc:
            return {"nodes": [], "edges": []}
        doc_ids = {document_id}
        coll_ids = {doc.collection_id}
    elif collection_id is not None:
        coll_ids = {collection_id}
        doc_result = await session.execute(select(Document.id).where(Document.collection_id == collection_id))
        doc_ids = {row[0] for row in doc_result.all()}
    else:
        return await fetch_full_graph(session)

    # Get entities and events in scope from relational DB (via spans)
    part_result = await session.execute(
        select(DocumentPart.id).where(DocumentPart.document_id.in_(doc_ids))
    )
    part_ids = {row[0] for row in part_result.all()}

    entity_result = await session.execute(
        select(Span.entity_id).where(Span.document_part_id.in_(part_ids)).where(Span.entity_id.isnot(None))
    )
    entity_ids = {row[0] for row in entity_result.all()}

    event_result = await session.execute(
        select(Span.event_id).where(Span.document_part_id.in_(part_ids)).where(Span.event_id.isnot(None))
    )
    event_ids = {row[0] for row in event_result.all()}

    # Get all node IDs for edge filtering
    all_node_ids = coll_ids | doc_ids | entity_ids | event_ids

    # Fetch edges from AGE and filter
    edges_raw = await fetch_cypher(session, "MATCH ()-[r]->() RETURN r")
    edges = []
    for e in edges_raw:
        if isinstance(e, dict):
            start = e.get("start_id")
            end = e.get("end_id")
            if start in all_node_ids and end in all_node_ids:
                edges.append({
                    "id": e["id"],
                    "label": e["label"],
                    "start_id": start,
                    "end_id": end,
                    "properties": e.get("properties", {}),
                })

    # Build nodes with display text from relational DB
    label_map: dict[int, str] = {}
    for rel_ids, model, col in [
        (list(entity_ids), Entity, Entity.label),
        (list(event_ids), Event, Event.label),
        (list(doc_ids), Document, Document.title),
        (list(coll_ids), Collection, Collection.title),
    ]:
        if rel_ids:
            for row in (await session.execute(select(model.id, col).where(model.id.in_(rel_ids)))).all():
                label_map[row.id] = row[1] or ""

    nodes = []
    for cid in coll_ids:
        nodes.append({"id": cid, "label": "Collection", "text": label_map.get(cid), "properties": {"id": cid}})
    for did in doc_ids:
        nodes.append({"id": did, "label": "Document", "text": label_map.get(did), "properties": {"id": did}})
    for eid in entity_ids:
        nodes.append({"id": eid, "label": "Entity", "text": label_map.get(eid), "properties": {"id": eid}})
    for evid in event_ids:
        nodes.append({"id": evid, "label": "Event", "text": label_map.get(evid), "properties": {"id": evid}})

    return {"nodes": nodes, "edges": edges}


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
    result = await session.execute(
        select(Entity)
        .where(Entity.id.in_(entity_ids))
        .order_by(Entity.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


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
    result = await session.execute(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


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
    result = await session.execute(
        select(Entity)
        .where(Entity.id.in_(entity_ids))
        .order_by(Entity.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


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
    result = await session.execute(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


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
    result = await session.execute(
        select(Event)
        .where(Event.id.in_(event_ids))
        .order_by(Event.id.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())
