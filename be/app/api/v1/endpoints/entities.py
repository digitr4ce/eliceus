from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from app.api.deps import get_document_part_or_404
from app.db.db import SessionDep
from app.models import Entity
from app.schemas import EntityFromSpanCreate, EntityRead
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
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return entity
