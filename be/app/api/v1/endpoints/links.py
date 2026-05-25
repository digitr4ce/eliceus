from fastapi import APIRouter, HTTPException, Query

from app.api.deps import get_collection_or_404
from app.db.db import SessionDep
from app.repositories import graph
from app.schemas import LinkCreate, LinkRead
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
            document_part_id=payload.document_part_id,
            start_offset=payload.start_offset,
            end_offset=payload.end_offset,
            text=payload.text,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/collections/{collection_id}", response_model=list[LinkRead])
async def list_collection_relations(
    collection_id: int,
    session: SessionDep,
    limit: int = Query(500, ge=1, le=1000),
    offset: int = Query(0, ge=0),
) -> list[LinkRead]:
    await get_collection_or_404(session, collection_id)
    relations = await graph.fetch_relations_for_collection(session, collection_id)
    # TODO: This looks kinda weird? LinkRead for collections
    return [LinkRead(**r) for r in relations[offset:offset + limit]]


@router.delete("", status_code=204)
async def delete_link(
    from_type: str,
    from_id: int,
    to_type: str,
    to_id: int,
    relation: str,
    session: SessionDep,
) -> None:
    type_map = {
        "entity": "Entity",
        "event": "Event",
        "document": "Document",
    }
    try:
        from_label = type_map[from_type.lower()]
        to_label = type_map[to_type.lower()]
    except KeyError:
        raise HTTPException(status_code=400, detail="Invalid node type.")
    await graph.delete_relation(session, from_label, from_id, to_label, to_id, relation)
