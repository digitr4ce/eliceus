from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select

from app.api.deps import (
    get_collection_for_document_part_or_404,
    get_document_part_or_404,
    get_entity_or_404,
)
from app.db.db import SessionDep
from app.models import Entity, Span
from app.repositories import entities as entity_repo
from app.repositories import graph as graph_repo
from app.schemas import (
    AliasCreate,
    AliasInfo,
    EntityFromSpanCreate,
    EntityRead,
    EntityUpdate,
    EventRead,
)
from app.services import knowledge

router = APIRouter(prefix="/entities", tags=["entities"])


@router.get("", response_model=list[EntityRead])
async def list_entities(
    session: SessionDep,
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> list[Entity]:
    result = await session.execute(
        select(Entity).order_by(Entity.id.desc()).offset(offset).limit(limit)
    )
    return list(result.scalars().all())


@router.post("", response_model=EntityRead)
async def create_entity(payload: EntityFromSpanCreate, session: SessionDep) -> Entity:
    await get_document_part_or_404(session, payload.document_part_id)
    try:
        entity = await knowledge.create_entity_from_span(
            session=session,
            document_part_id=payload.document_part_id,
            start_offset=payload.start_offset,
            end_offset=payload.end_offset,
            text=payload.text,
            label=payload.label,
            type=payload.type,
            properties=payload.properties,
            embedding=payload.embedding,
        )
        await session.commit()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return entity


@router.get("/{entity_id}", response_model=EntityRead)
async def get_entity(entity_id: int, session: SessionDep) -> Entity:
    return await get_entity_or_404(session, entity_id)


@router.put("/{entity_id}", response_model=EntityRead)
async def update_entity(
    entity_id: int, payload: EntityUpdate, session: SessionDep
) -> Entity:
    entity = await get_entity_or_404(session, entity_id)
    updates = payload.model_dump(exclude_unset=True)
    result = await entity_repo.update_entity(
        session,
        entity,
        label=updates.get("label"),
        type=updates.get("type"),
        properties=updates.get("properties"),
    )
    if "type" in updates and updates["type"]:
        span_result = await session.execute(
            select(Span).where(Span.entity_id == entity_id).limit(1)
        )
        span = span_result.scalar_one_or_none()
        if span:
            collection = await get_collection_for_document_part_or_404(
                session, span.document_part_id
            )
            await knowledge._ensure_type_on_collection(
                session, collection, updates["type"], "entity_types"
            )
    return result


@router.delete("/{entity_id}", status_code=204)
async def delete_entity(entity_id: int, session: SessionDep) -> None:
    entity = await get_entity_or_404(session, entity_id)
    await entity_repo.delete_entity(session, entity)


@router.post("/{entity_id}/alias", status_code=204)
async def create_alias(
    entity_id: int,
    payload: AliasCreate,
    session: SessionDep,
) -> None:
    await get_entity_or_404(session, entity_id)
    await get_entity_or_404(
        session, payload.main_entity_id, detail="Main entity not found."
    )
    await graph_repo.create_alias_of_edge(session, entity_id, payload.main_entity_id)
    await session.commit()


@router.delete("/{entity_id}/alias", status_code=204)
async def delete_alias(entity_id: int, session: SessionDep) -> None:
    await get_entity_or_404(session, entity_id)
    await graph_repo.delete_alias_of_edge(session, entity_id)
    await session.commit()


@router.get("/{entity_id}/aliases", response_model=AliasInfo)
async def get_entity_aliases(entity_id: int, session: SessionDep) -> AliasInfo:
    await get_entity_or_404(session, entity_id)

    alias_info = await graph_repo.get_alias_info(session, entity_id)

    main_entity: Entity | None = None
    if alias_info["main_entity_id"] is not None:
        main_entity = await entity_repo.get_entity(
            session, alias_info["main_entity_id"]
        )

    nicknames: list[Entity] = []
    if alias_info["nickname_ids"]:
        result = await session.execute(
            select(Entity).where(Entity.id.in_(alias_info["nickname_ids"]))
        )
        nicknames = list(result.scalars().all())

    return AliasInfo(
        main=EntityRead.model_validate(main_entity) if main_entity else None,
        nicknames=[EntityRead.model_validate(n) for n in nicknames],
    )


@router.get("/{entity_id}/events", response_model=list[EventRead])
async def get_entity_events(
    entity_id: int,
    session: SessionDep,
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> list:
    await get_entity_or_404(session, entity_id)

    events = await graph_repo.list_events_involving_entity(
        session, entity_id, limit, offset
    )
    return [EventRead.model_validate(e) for e in events]
