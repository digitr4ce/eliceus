from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Document, Entity, Event, Span

from app.schemas.annotation import AnnotationNode, AnnotationRead

from app.repositories import graph as graph_repo



async def list_spans_for_document_part(
    session: AsyncSession, document_part_id: int, limit: int, offset: int
) -> list[Span]:
    result = await session.exec(
        select(Span)
        .where(Span.document_part_id == document_part_id)
        .order_by(Span.start_offset.asc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.all())


async def list_spans_in_range(
    session: AsyncSession, document_part_id: int, start_offset: int, end_offset: int
) -> list[Span]:
    result = await session.exec(
        select(Span).where(
            Span.document_part_id == document_part_id,
            Span.start_offset >= start_offset,
            Span.end_offset <= end_offset,
        )
    )
    return list(result.all())


async def list_annotations_for_document_part(
    session: AsyncSession, document_part_id: int
) -> list[Span]:
    result = await session.exec(
        select(Span)
        .where(Span.document_part_id == document_part_id)
        .order_by(Span.start_offset.asc())
    )
    return list(result.all())

# TODO: This is convoluted. Find a better way.
async def list_annotations_for_document(
    session: AsyncSession, document_id: int
) -> list[AnnotationRead]:
    doc_result = await session.exec(
        select(Document)
        .where(Document.id == document_id)
        .options(selectinload(Document.parts))
    )
    doc = doc_result.first()
    if not doc:
        return []
    part_ids = [p.id for p in doc.parts]
    if not part_ids:
        return []

    result = await session.exec(
        select(Span)
        .where(Span.document_part_id.in_(part_ids))
        .order_by(Span.document_part_id.asc(), Span.start_offset.asc())
    )
    spans = list(result.all())

    entity_ids = {s.entity_id for s in spans if s.entity_id is not None}
    event_ids = {s.event_id for s in spans if s.event_id is not None}

    entities_map: dict[int, Entity] = {}
    if entity_ids:
        entity_result = await session.exec(select(Entity).where(Entity.id.in_(entity_ids)))
        for entity in entity_result.all():
            entities_map[entity.id] = entity

    events_map: dict[int, AnnotationNode] = {}
    if event_ids:
        event_result = await session.exec(select(Event).where(Event.id.in_(event_ids)))
        for event in event_result.all():
            events_map[event.id] = AnnotationNode(
                id=event.id,
                label=event.label,
                type=event.type,
                properties=event.properties,
            )

    if event_ids:
        for eid in event_ids:
            entity_ids_list = await graph_repo.get_involved_entity_ids_for_event(session, eid)
            if entity_ids_list and eid in events_map:
                events_map[eid].involved_entity_ids = entity_ids_list

    alias_map: dict[int, tuple[bool, int | None]] = {}
    for eid in entity_ids:
        alias_info = await graph_repo.get_alias_info(session, eid)
        if alias_info["main_entity_id"] is not None:
            alias_map[eid] = (True, alias_info["main_entity_id"])
        for nid in alias_info["nickname_ids"]:
            alias_map[nid] = (False, eid)

    annotations: list[AnnotationRead] = []
    for span in spans:
        entity_node = None
        if span.entity_id and span.entity_id in entities_map:
            e = entities_map[span.entity_id]
            is_nick, main_id = alias_map.get(span.entity_id, (False, None))
            entity_node = AnnotationNode(
                id=e.id,
                label=e.label,
                type=e.type,
                properties=e.properties,
                is_nickname=is_nick,
                main_entity_id=main_id,
            )
        annotations.append(
            AnnotationRead(
                span_id=span.id,
                document_part_id=span.document_part_id,
                start_offset=span.start_offset,
                end_offset=span.end_offset,
                text=span.text,
                entity=entity_node,
                event=events_map.get(span.event_id) if span.event_id else None,
                relation_info=span.relation_info,
            )
        )
    return annotations


async def get_span(session: AsyncSession, span_id: int) -> Span | None:
    result = await session.exec(select(Span).where(Span.id == span_id))
    return result.first()

# TODO: Same format in multiple parts of the app. Simplify.
async def update_span(
    session: AsyncSession,
    span: Span,
    start_offset: int | None = None,
    end_offset: int | None = None,
    text: str | None = None,
) -> Span:
    if start_offset is not None:
        span.start_offset = start_offset
    if end_offset is not None:
        span.end_offset = end_offset
    if text is not None:
        span.text = text
    session.add(span)
    await session.commit()
    await session.refresh(span)
    return span
