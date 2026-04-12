from fastapi import APIRouter, HTTPException

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.schemas.extraction import ExtractionResultRead
from app.services import knowledge

router = APIRouter(prefix="/documents", tags=["extraction"])


@router.post("/{document_id}/extract", response_model=ExtractionResultRead)
async def extract(document_id: int, session: SessionDep) -> ExtractionResultRead:
    document = await get_document_or_404(session, document_id)
    try:
        result = await knowledge.perform_extraction(session, document)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Extraction failed: {exc}"
        ) from exc
    return ExtractionResultRead.model_validate(result)
