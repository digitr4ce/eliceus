"""Export API endpoint."""

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.api.deps import get_document_or_404
from app.db.db import SessionDep
from app.models import Document
from app.ml.exports import get_export_strategy
from app.repositories import graph
from app.schemas.export import ExportRequest

router = APIRouter(prefix="/documents", tags=["export"])


@router.post("/{document_id}/export")
async def export_document(
    document_id: int,
    payload: ExportRequest,
    session: SessionDep,
) -> Response:
    document = await get_document_or_404(session, document_id)

    # Gather data based on export options
    data: dict = {}

    if payload.include_entities:
        entities = await graph.get_entities(session, document_id)
        data["entities"] = [e.model_dump() for e in entities]

    if payload.include_events:
        events = await graph.get_events(session, document_id)
        data["events"] = [e.model_dump() for e in events]

    if payload.include_relations:
        relations = await graph.get_relations(session, document_id)
        data["relations"] = relations

    if payload.include_spans:
        from app.repositories import spans

        all_spans = await spans.list_spans_for_document(document_id, session, limit=100_000)
        data["spans"] = [s.model_dump() for s in all_spans]

    # Get the strategy
    strategy = get_export_strategy(payload.format)

    # Build kwargs for training formats that need document text
    export_kwargs: dict = {}
    if strategy.format_name in ("bio", "jsonl", "spacy"):
        export_kwargs["document_text"] = document.body or ""
        if hasattr(document, "ai_config") and document.ai_config:
            export_kwargs["instructions"] = document.ai_config.instructions or ""
            export_kwargs["prompt_template"] = document.ai_config.prompt_template or ""

    if strategy.format_name == "custom" and payload.template:
        export_kwargs["template"] = payload.template

    # Export
    content = await strategy.export(data, **export_kwargs)

    # Determine encoding
    if isinstance(content, bytes):
        return Response(
            content=content,
            media_type=strategy.content_type,
            headers={
                "Content-Disposition": f'attachment; filename="{document_id}.{strategy.file_extension}"'
            },
        )

    return Response(
        content=content,
        media_type=strategy.content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{document_id}.{strategy.file_extension}"'
        },
    )
