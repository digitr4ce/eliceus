from fastapi import APIRouter, HTTPException

from app.db.db import SessionDep
from app.schemas import LinkCreate
from app.services import knowledge

router = APIRouter(prefix="/links", tags=["links"])


@router.post("", status_code=204)
async def create_link(payload: LinkCreate, session: SessionDep) -> None:
    try:
        await knowledge.create_link(
            session=session,
            from_type=payload.from_type,
            from_id=payload.from_id,
            to_type=payload.to_type,
            to_id=payload.to_id,
            relation=payload.relation,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
