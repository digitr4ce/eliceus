from fastapi import APIRouter

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.repositories import spans as span_repo
from app.schemas.annotation import AnnotationRead
from app.models import Entity, Event
from app.repositories import graph as graph_repo
from app.schemas.annotation import AnnotationNode
from sqlalchemy import select


router = APIRouter(prefix="/annotations", tags=["annotations"])

# TODO: Look into simplifying this route. Seems quite convoluted.
@router.get("/document-parts/{part_id}", response_model=list[AnnotationRead])
async def list_annotations_for_part(
    part_id: int,
    session: SessionDep,
) -> list[AnnotationRead]:
    db_spans = await span_repo.list_annotations_for_document_part(session, part_id)

    entity_ids = {s.entity_id for s in db_spans if s.entity_id is not None}
    event_ids = {s.event_id for s in db_spans if s.event_id is not None}

    entities_map: dict[int, AnnotationNode] = {}
    if entity_ids:
        result = await session.execute(select(Entity).where(Entity.id.in_(entity_ids)))
        for entity in result.scalars().all():
            entities_map[entity.id] = entity

    events_map: dict[int, AnnotationNode] = {}
    if event_ids:
        result = await session.execute(select(Event).where(Event.id.in_(event_ids)))
        for event in result.scalars().all():
            events_map[event.id] = AnnotationNode(
                id=event.id,
                label=event.label,
                type=event.type,
                properties=event.properties,
            )

    event_involves: dict[int, list[int]] = {}
    if event_ids:
        for eid in event_ids:
            entity_ids_list = await graph_repo.get_involved_entity_ids_for_event(session, eid)
            if entity_ids_list:
                event_involves[eid] = entity_ids_list
                if eid in events_map:
                    events_map[eid].involved_entity_ids = entity_ids_list

    alias_map: dict[int, tuple[bool, int | None]] = {}
    for eid in entity_ids:
        alias_info = await graph_repo.get_alias_info(session, eid)
        if alias_info["main_entity_id"] is not None:
            alias_map[eid] = (True, alias_info["main_entity_id"])
        for nid in alias_info["nickname_ids"]:
            alias_map[nid] = (False, eid)

    return [
        AnnotationRead(
            span_id=s.id,
            document_part_id=s.document_part_id,
            start_offset=s.start_offset,
            end_offset=s.end_offset,
            text=s.text,
            entity=(
                AnnotationNode(
                    id=entities_map[s.entity_id].id,
                    label=entities_map[s.entity_id].label,
                    type=entities_map[s.entity_id].type,
                    properties=entities_map[s.entity_id].properties,
                    is_nickname=alias_map.get(s.entity_id, (False, None))[0],
                    main_entity_id=alias_map.get(s.entity_id, (False, None))[1],
                )
                if s.entity_id and s.entity_id in entities_map
                else None
            ),
            event=events_map.get(s.event_id) if s.event_id else None,
            relation_info=s.relation_info,
        )
        for s in db_spans
    ]


@router.get("/documents/{document_id}", response_model=list[AnnotationRead])
async def list_annotations_for_document(
    document_id: int,
    session: SessionDep,
) -> list[AnnotationRead]:
    await get_document_or_404(session, document_id)
    return await span_repo.list_annotations_for_document(session, document_id)
