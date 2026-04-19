from typing import Iterable

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Entity, Event
from app.repositories.age import exec_cypher, fetch_cypher

# TODO: We will want to create a folder and break this up into its components soon


async def ensure_collection_node(session: AsyncSession, collection_id: int) -> None:
    await exec_cypher(
        session,
        "MERGE (c:Collection {id: $collection_id}) RETURN c",
        {"collection_id": collection_id},
    )


async def ensure_document_node(session: AsyncSession, document_id: int) -> None:
    await exec_cypher(
        session,
        "MERGE (d:Document {id: $doc_id}) RETURN d",
        {"doc_id": document_id},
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


async def ensure_entity_node(session: AsyncSession, entity_id: int) -> None:
    await exec_cypher(
        session,
        "MERGE (e:Entity {id: $entity_id}) RETURN e",
        {"entity_id": entity_id},
    )


async def ensure_event_node(session: AsyncSession, event_id: int) -> None:
    await exec_cypher(
        session,
        "MERGE (e:Event {id: $event_id}) RETURN e",
        {"event_id": event_id},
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

    nodes = []
    for n in nodes_raw:
        if isinstance(n, dict):
            nodes.append(
                {
                    "id": n["id"],
                    "label": n["label"],
                    "properties": n.get("properties", {}),
                }
            )

    edges = []
    for e in edges_raw:
        if isinstance(e, dict):
            edges.append(
                {
                    "id": e["id"],
                    "label": e["label"],
                    "start_id": e["start_id"],
                    "end_id": e["end_id"],
                    "properties": e.get("properties", {}),
                }
            )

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
