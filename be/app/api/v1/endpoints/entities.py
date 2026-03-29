from fastapi import APIRouter, HTTPException

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Entity
from app.schemas import EntityFromSpanCreate, EntityRead
from app.services import knowledge

router = APIRouter(prefix="/entities", tags=["entities"])


@router.post("", response_model=EntityRead)
async def create_entity(
    payload: EntityFromSpanCreate, session: SessionDep
) -> Entity:
    await get_document_or_404(session, payload.document_id)
    try:
        entity = await knowledge.create_entity_from_span(
            session=session,
            document_id=payload.document_id,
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
