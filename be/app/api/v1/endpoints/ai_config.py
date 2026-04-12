from fastapi import APIRouter

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Document
from app.schemas import AIConfigCreate, AIConfigRead, AIConfigUpdate
from app.services import knowledge

router = APIRouter(prefix="/documents", tags=["ai-config"])


def _to_read(document: Document, config) -> AIConfigRead:
    return AIConfigRead(
        id=config.id,
        document_id=config.document_id,
        provider=config.provider,
        api_endpoint=config.api_endpoint,
        has_api_key=bool(config.api_key_encrypted),
        model=config.model,
        prompt_template=config.prompt_template,
        entity_types=config.entity_types,
        event_types=config.event_types,
        instructions=config.instructions,
        created_at=config.created_at,
        updated_at=config.updated_at,
    )


@router.get("/{document_id}/ai-config", response_model=AIConfigRead)
async def get_ai_config(document_id: int, session: SessionDep) -> AIConfigRead:
    document = await get_document_or_404(session, document_id)
    config = await knowledge.get_or_create_ai_config(session, document.id)
    return _to_read(document, config)


@router.put("/{document_id}/ai-config", response_model=AIConfigRead)
async def save_ai_config(
    document_id: int, payload: AIConfigUpdate, session: SessionDep
) -> AIConfigRead:
    document = await get_document_or_404(session, document_id)
    config = await knowledge.save_ai_config(
        session,
        document_id=document.id,
        provider=payload.provider,
        api_endpoint=payload.api_endpoint,
        api_key=payload.api_key,
        model=payload.model,
        prompt_template=payload.prompt_template,
        entity_types=payload.entity_types,
        event_types=payload.event_types,
        instructions=payload.instructions,
    )
    return _to_read(document, config)


@router.delete("/{document_id}/ai-config", status_code=204)
async def delete_ai_config(document_id: int, session: SessionDep) -> None:
    await get_document_or_404(session, document_id)
    await knowledge.delete_ai_config(session, document_id)
