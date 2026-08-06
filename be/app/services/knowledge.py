import json
import logging
import re
import tempfile
from pathlib import Path
from typing import AsyncGenerator

from langchain_community.document_loaders import (
    TextLoader,
    UnstructuredHTMLLoader,
    UnstructuredMarkdownLoader,
)
from langchain_core.messages import HumanMessage, SystemMessage
from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt_value, get_decrypted
from app.models import Collection, Document, DocumentPart, Entity, Event, Span
from app.repositories import document_parts, documents, graph, spans
from app.repositories import embeddings as emb_repo
from app.repositories import document_parts as dp_repo
from app.repositories import events as events_repo

from app.schemas.ai import ExtractionSchema, ExtractionStreamEvent, ChatStreamEvent
from app.services.ai.embedding_provider import get_embedding_model
from app.services.ai.provider_factory import get_chat_model
from app.services.ai.collection_retriever import CollectionRetriever
from app.api.deps import get_collection_for_document_part_or_404

from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from operator import itemgetter

from pydantic import BaseModel, Field


logger = logging.getLogger(__name__)

# TODO: This is getting big. Extract prompt template to its own area near langchain code. Separate the rest into logical parts.

_RELATION_RE = re.compile(r"^[A-Z_][A-Z0-9_]*$")

DEFAULT_PROMPT_TEMPLATE = """You are a knowledge graph extraction assistant. Analyze the document below and extract entities, events, and their relationships.

## Entity Types to Extract
{{entity_types}}

## Event Types to Extract
{{event_types}}

## Instructions
{{instructions}}

## Document
{{document}}

## Output Format
Return a JSON object with this exact structure:
{
  "entities": [
    {"label": "exact text from document", "type": "entity type", "context": "surrounding text snippet"}
  ],
  "events": [
    {"label": "exact text from document", "type": "event type", "context": "surrounding text snippet"}
  ],
  "relations": [
    {"source": "entity or event label", "target": "entity or event label", "relation": "relation type"}
  ]
}

Rules:
- The "label" field must be the EXACT text as it appears in the document — do not modify, summarize, or paraphrase
- The "context" field should contain ~30 characters of text from the document immediately surrounding the label (before and after). This helps locate the correct occurrence when the same text appears multiple times.
- If a label or context contains double quotes ("), escape them with a backslash (\") to produce valid JSON
- Only extract types listed above
- Relations should reference entity/event labels you have extracted
- Use only relation types that are uppercase with underscores (e.g., LOCATED_IN, PART_OF, CAUSED_BY)
- If no items found for a category, return an empty array"""


def _validate_offsets(start_offset: int, end_offset: int) -> None:
    if start_offset < 0 or end_offset <= start_offset:
        raise ValueError("Invalid selection offsets.")


async def _ensure_type_on_collection(
    session: AsyncSession,
    collection: Collection,
    type_value: str | None,
    field: str,
) -> bool:
    """Add a new type to the collection's entity_types or event_types if not present.
    Returns True if the collection was modified."""
    if not type_value:
        return False
    existing: list[str] = getattr(collection, field, []) or []
    if type_value not in existing:
        updated = [*existing, type_value]
        setattr(collection, field, updated)
        session.add(collection)
        await session.flush()
        return True
    return False


async def _get_collection_for_document_part(
    session: AsyncSession,
    document_part_id: int,
) -> Collection:

    return await get_collection_for_document_part_or_404(session, document_part_id)


async def _create_span_record(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
) -> Span:
    _validate_offsets(start_offset, end_offset)
    span = Span(
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )
    session.add(span)
    await session.flush()
    return span


async def create_collection(
    session: AsyncSession,
    title: str,
    description: str | None = None,
    metadata: dict | None = None,
    provider: str = "openai_compatible",
    api_key: str = "",
    endpoint: str = "",
    model: str = "gpt-4o",
    entity_types: list[str] | None = None,
    event_types: list[str] | None = None,
    instructions: str = "Extract all relevant entities and events from the document. Be precise with offsets.",
    prompt_template: str = "",
    entity_type_colors: dict[str, str] | None = None,
    embedding_provider: str = "openai_compatible",
    embedding_api_key: str = "",
    embedding_endpoint: str = "",
    embedding_model: str = "text-embedding-3-small",
) -> Collection:
    # TODO: We should create protected routes and guards.
    encrypted_key = encrypt_value(api_key) if api_key else ""
    encrypted_embedding_key = encrypt_value(embedding_api_key) if embedding_api_key else ""
    collection = Collection(
        title=title,
        description=description,
        metadata_=metadata,
        provider=provider,
        encrypted_api_key=encrypted_key,
        endpoint=endpoint,
        model=model,
        entity_types=entity_types
        # TODO: Extract these as constants
        or ["Person", "Organization", "Location", "Date", "Concept"],
        event_types=event_types or ["Action", "Interaction", "Change"],
        instructions=instructions,
        prompt_template=prompt_template or DEFAULT_PROMPT_TEMPLATE,
        entity_type_colors=entity_type_colors,
        embedding_provider=embedding_provider,
        encrypted_embedding_api_key=encrypted_embedding_key,
        embedding_endpoint=embedding_endpoint,
        embedding_model=embedding_model,
    )
    session.add(collection)
    await session.flush()
    await graph.ensure_collection_node(session, collection.id, title=collection.title)
    await session.commit()
    await session.refresh(collection)
    return collection


async def update_collection(
    session: AsyncSession,
    collection: Collection,
    **updates,
) -> Collection:
    if "api_key" in updates and updates["api_key"] is not None:
        updates["encrypted_api_key"] = encrypt_value(updates.pop("api_key"))
    if "embedding_api_key" in updates and updates["embedding_api_key"] is not None:
        updates["encrypted_embedding_api_key"] = encrypt_value(updates.pop("embedding_api_key"))
    if "metadata" in updates:
        updates["metadata_"] = updates.pop("metadata")
    for key, value in updates.items():
        if hasattr(collection, key):
            setattr(collection, key, value)
    session.add(collection)
    await session.commit()
    await session.refresh(collection)
    return collection


async def create_document(
    session: AsyncSession, title: str | None, collection_id: int
) -> Document:
    result = await session.execute(
        select(Document).where(Document.collection_id == collection_id)
    )
    existing = list(result.scalars().all())
    position = len(existing)

    document = Document(title=title, collection_id=collection_id, position=position)
    session.add(document)
    await session.flush()

    await graph.ensure_document_node(session, document.id, title=document.title)
    await session.commit()
    await session.refresh(document)
    return document


async def update_document(
    session: AsyncSession, document: Document, title: str | None
) -> Document:
    document.title = title
    session.add(document)
    await session.commit()
    await session.refresh(document)
    return document


def load_file_content(file_path: Path, filename: str) -> str:
    suffix = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    loader_map = {
        "txt": TextLoader,
        "md": UnstructuredMarkdownLoader,
        "markdown": UnstructuredMarkdownLoader,
        "html": UnstructuredHTMLLoader,
        "htm": UnstructuredHTMLLoader,
    }
    loader_cls = loader_map.get(suffix)
    if not loader_cls:
        raise ValueError(f"Unsupported file type: .{suffix}")
    loader = loader_cls(str(file_path))
    loaded = loader.load()
    return "\n".join(doc.page_content for doc in loaded)


async def upload_document(
    session: AsyncSession, file_content: bytes, filename: str, collection_id: int
) -> Document:
    suffix = Path(filename).suffix.lower()
    if suffix not in (".txt", ".md", ".markdown", ".html", ".htm"):
        raise ValueError(f"Unsupported file type: {suffix}")
    title = Path(filename).stem or None
    with tempfile.NamedTemporaryFile(
        delete=False, suffix=suffix, prefix="eliceus_upload_"
    ) as tmp:
        tmp.write(file_content)
        tmp_path = Path(tmp.name)
    try:
        body = load_file_content(tmp_path, filename)
    finally:
        tmp_path.unlink(missing_ok=True)
    document = await create_document(
        session, title=title, collection_id=collection_id
    )
    await create_document_part(
        session, document_id=document.id, body=body, position=0
    )
    await session.refresh(document)
    return document


async def create_document_part(
    session: AsyncSession, document_id: int, body: str, position: int | None = None
) -> DocumentPart:
    if position is None:
        position = await document_parts.get_next_position(session, document_id)
    part = DocumentPart(document_id=document_id, position=position, body=body)
    session.add(part)
    await session.flush()
    await session.commit()
    await session.refresh(part)
    return part


async def update_document_part(
    session: AsyncSession,
    part: DocumentPart,
    body: str | None = None,
    position: int | None = None,
) -> DocumentPart:
    if body is not None:
        part.body = body
    if position is not None:
        part.position = position
    session.add(part)
    await session.commit()
    await session.refresh(part)
    return part


async def create_span(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
) -> Span:
    span = await _create_span_record(
        session,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )
    await session.commit()
    await session.refresh(span)
    return span


async def create_entity_from_span(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
    label: str | None,
    type: str | None,
    properties: dict | None,
    embedding: list[float] | None,
) -> Entity:
    span = await _create_span_record(
        session,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )

    entity = Entity(
        label=label or text,
        type=type,
        properties=properties,
        embedding=embedding,
    )
    session.add(entity)
    await session.flush()

    span.entity_id = entity.id
    session.add(span)
    await session.flush()

    part = await document_parts.get_document_part(session, document_part_id)
    document_id = part.document_id if part else None

    if document_id:
        doc = await documents.get_document(session, document_id)
        await graph.ensure_document_node(session, document_id, title=doc.title if doc else None)
        collection = await _get_collection_for_document_part(session, document_part_id)
        await _ensure_type_on_collection(session, collection, type, "entity_types")
    await graph.ensure_entity_node(session, entity.id, label=entity.label, type=entity.type)
    await graph.create_mentions_edge(
        session,
        document_id=document_id or 0,
        entity_id=entity.id,
        span_id=span.id,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
    )
    await session.flush()
    await session.refresh(entity)
    return entity

async def create_event_from_span(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
    label: str | None,
    type: str | None,
    properties: dict | None = None,
    embedding: list[float] | None = None,
    require_entity_overlap: bool = True,
    from_entity_id: int | None = None,
    to_entity_id: int | None = None,
    involved_entity_ids: list[int] | None = None,
) -> Event:
    span = await _create_span_record(
        session,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )

    part = await document_parts.get_document_part(session, document_part_id)
    document_id = part.document_id if part else None

    entity_ids: list[int] = []
    if document_id:
        span_matches = await spans.list_spans_in_range(
            session, document_part_id, start_offset, end_offset
        )
        entity_ids = await graph.get_entity_ids_for_spans(
            session, document_id, [match.id for match in span_matches]
        )
    if require_entity_overlap and not entity_ids and not from_entity_id and not to_entity_id:
        raise ValueError("Event requires at least one entity within the selection.")

    event = Event(
        label=label or text,
        type=type,
        properties=properties,
        embedding=embedding,
    )
    session.add(event)
    await session.flush()

    span.event_id = event.id
    session.add(span)
    await session.flush()

    if document_id:
        doc = await documents.get_document(session, document_id)
        await graph.ensure_document_node(session, document_id, title=doc.title if doc else None)
        collection = await _get_collection_for_document_part(session, document_part_id)
        await _ensure_type_on_collection(session, collection, type, "event_types")
    await graph.ensure_event_node(session, event.id, label=event.label, type=event.type)
    await graph.create_event_has_span_edge(
        session,
        event_id=event.id,
        document_id=document_id or 0,
        span_id=span.id,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
    )
    await graph.create_event_occurs_in(session, event.id, document_id or 0)

    for eid in (from_entity_id, to_entity_id):
        if eid is not None and eid not in entity_ids:
            entity_ids.append(eid)
    if involved_entity_ids:
        for eid in involved_entity_ids:
            if eid not in entity_ids:
                entity_ids.append(eid)

    for entity_id in entity_ids:
        await graph.ensure_entity_node(session, entity_id)
        await graph.create_event_involves(session, event.id, entity_id)

    await session.flush()
    await session.refresh(event)
    return event


async def save_extraction_results(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
    extraction: dict,
) -> dict:
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        raise ValueError("Document part not found")

    body = part.body or ""
    entities_with_offsets, entities_skipped = _compute_offsets(body, extraction.get("entities", []))
    events_with_offsets, events_skipped = _compute_offsets(body, extraction.get("events", []))

    entities_created = 0
    events_created = 0
    events_without_entities: list[dict] = []
    relations_created = 0

    entity_label_to_id: dict[str, int] = {}
    event_label_to_id: dict[str, int] = {}

    for e in entities_with_offsets:
        try:
            entity = await create_entity_from_span(
                session=session,
                document_part_id=document_part_id,
                start_offset=e["start_offset"],
                end_offset=e["end_offset"],
                text=e["label"],
                label=e["label"],
                type=e["type"],
                properties=None,
                embedding=None,
            )
            entity_label_to_id[e["label"]] = entity.id
            entities_created += 1
        except Exception:
            continue

    for ev in events_with_offsets:
        try:
            event = await create_event_from_span(
                session=session,
                document_part_id=document_part_id,
                start_offset=ev["start_offset"],
                end_offset=ev["end_offset"],
                text=ev["label"],
                label=ev["label"],
                type=ev["type"],
                properties=None,
                embedding=None,
                require_entity_overlap=False,
            )
            event_label_to_id[ev["label"]] = event.id
            events_created += 1
            if not _has_entity_overlap(
                session, document_part_id, ev["start_offset"], ev["end_offset"],
            ):
                events_without_entities.append({"label": ev["label"], "event_id": event.id})
        except Exception:
            continue

    extraction_entities = extraction.get("entities", [])
    extraction_events = extraction.get("events", [])
    extraction_relations = extraction.get("relations", [])

    for r in extraction_relations:
        for role in ("source", "target"):
            label = r.get(role, "")
            if not label or label in entity_label_to_id or label in event_label_to_id:
                continue
            extraction_entry, entry_is_entity = None, False
            for e in extraction_entities:
                if e.get("label") == label:
                    extraction_entry, entry_is_entity = e, True
                    break
            if not extraction_entry:
                for ev in extraction_events:
                    if ev.get("label") == label:
                        extraction_entry, entry_is_entity = ev, False
                        break
            if not extraction_entry:
                continue
            if entry_is_entity:
                part = await document_parts.get_document_part(session, document_part_id)
                if part and part.document_id:
                    doc = await documents.get_document(session, part.document_id)
                    if doc:
                        await graph.ensure_document_node(session, part.document_id, title=doc.title)
                entity = Entity(
                    label=label,
                    type=extraction_entry.get("type", ""),
                )
                session.add(entity)
                await session.flush()
                await _ensure_type_on_collection(session, collection, entity.type, "entity_types")
                await graph.ensure_entity_node(session, entity.id, label=entity.label, type=entity.type)
                entity_label_to_id[label] = entity.id
                entities_created += 1
            else:
                part = await document_parts.get_document_part(session, document_part_id)
                if part and part.document_id:
                    doc = await documents.get_document(session, part.document_id)
                    if doc:
                        await graph.ensure_document_node(session, part.document_id, title=doc.title)
                event = Event(
                    label=label,
                    type=extraction_entry.get("type", ""),
                )
                session.add(event)
                await session.flush()
                await _ensure_type_on_collection(session, collection, event.type, "event_types")
                await graph.ensure_event_node(session, event.id, label=event.label, type=event.type)
                if part and part.document_id:
                    await graph.create_event_occurs_in(session, event.id, part.document_id)
                event_label_to_id[label] = event.id
                events_created += 1

    relations_skipped: list[str] = []
    for r in extraction_relations:
        source_id = entity_label_to_id.get(r["source"]) or event_label_to_id.get(r["source"])
        target_id = entity_label_to_id.get(r["target"]) or event_label_to_id.get(r["target"])
        if source_id is None or target_id is None:
            relations_skipped.append(
                f"{r.get('source')} -> {r.get('target')}: source or target not found"
            )
            continue
        try:
            from_type = "entity" if r["source"] in entity_label_to_id else "event"
            to_type = "entity" if r["target"] in entity_label_to_id else "event"
            relation_name = r["relation"].upper().replace(" ", "_")
            await create_link(
                session=session,
                from_type=from_type,
                from_id=source_id,
                to_type=to_type,
                to_id=target_id,
                relation=relation_name,
            )
            relations_created += 1
        except Exception as e:
            relations_skipped.append(
                f"{r.get('source')} -> {r.get('target')}: {e}"
            )

    await session.commit()
    return {
        "entities_created": entities_created,
        "events_created": events_created,
        "events_skipped": events_without_entities,
        "entities_skipped_labels": entities_skipped,
        "events_skipped_labels": events_skipped,
        "relations_created": relations_created,
        "relations_skipped": relations_skipped,
    }


async def _has_entity_overlap(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
) -> bool:
    """Check if any entity spans exist within the given offset range."""
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        return False
    span_matches = await spans.list_spans_in_range(
        session, document_part_id, start_offset, end_offset
    )
    entity_ids = await graph.get_entity_ids_for_spans(
        session, part.document_id, [match.id for match in span_matches]
    )
    return bool(entity_ids)


async def create_link(
    session: AsyncSession,
    from_type: str,
    from_id: int,
    to_type: str,
    to_id: int,
    relation: str,
    document_part_id: int | None = None,
    start_offset: int | None = None,
    end_offset: int | None = None,
    text: str | None = None,
) -> None:
    if not _RELATION_RE.match(relation):
        raise ValueError("Invalid relation name.")

    type_map = {
        "entity": "Entity",
        "event": "Event",
        "document": "Document",
    }
    try:
        from_label = type_map[from_type.lower()]
        to_label = type_map[to_type.lower()]
    except KeyError:
        raise ValueError("Invalid node type.")

    await graph.create_relation(session, from_label, from_id, to_label, to_id, relation)

    if document_part_id is not None and start_offset is not None and end_offset is not None and text:
        span = Span(
            document_part_id=document_part_id,
            start_offset=start_offset,
            end_offset=end_offset,
            text=text,
            relation_info={
                "from_id": from_id,
                "from_type": from_type,
                "to_id": to_id,
                "to_type": to_type,
                "relation": relation,
            },
        )
        session.add(span)
        await session.flush()
    await session.flush()

_CONFUSABLE_MAP = str.maketrans({
    'ã': 'ă', 'Ã': 'Ă',
    'ş': 'ș', 'Ş': 'Ș',
    'ţ': 'ț', 'Ţ': 'Ț',
})


def _fold_confusables(text: str) -> str:
    return text.translate(_CONFUSABLE_MAP)


def _find_context_window(body: str, context: str) -> tuple[int, int] | None:
    if not context:
        return None
    best_score = 0
    best_pos = 0
    window_size = len(context) + 20
    step = max(1, len(context) // 5)
    if len(body) <= window_size:
        return (0, len(body))
    for i in range(0, len(body) - min(10, len(context)) + 1, step):
        end = min(i + window_size, len(body))
        window = body[i:end]
        score = _lcs_len(window, context)
        if score > best_score:
            best_score = score
            best_pos = i
    if best_score < max(len(context) * 0.4, 3):
        return None
    return (best_pos, min(best_pos + window_size, len(body)))


def _find_label_in_body(
    body: str, label: str, context: str, consumed: set[tuple[int, int]]
) -> tuple[int, int] | None:
    if context:
        ctx = _find_context_window(body, context)
        if ctx is not None:
            ctx_start, ctx_end = ctx
            search_area = body[ctx_start:ctx_end]
            for match in re.finditer(re.escape(label), search_area):
                span = (ctx_start + match.start(), ctx_start + match.end())
                if span not in consumed:
                    return span
            folded_label = _fold_confusables(label)
            if folded_label != label:
                folded_area = _fold_confusables(search_area)
                for match in re.finditer(re.escape(folded_label), folded_area):
                    span = (ctx_start + match.start(), ctx_start + match.end())
                    if span not in consumed:
                        return span

    for match in re.finditer(re.escape(label), body):
        span = (match.start(), match.end())
        if span not in consumed:
            return span

    folded_label = _fold_confusables(label)
    if folded_label != label:
        folded_body = _fold_confusables(body)
        for match in re.finditer(re.escape(folded_label), folded_body):
            span = (match.start(), match.end())
            if span not in consumed:
                return span

    return None


# TODO: This is flawed and WILL NOT result in good offsets
def _compute_offsets(
    body: str,
    raw_items: list[dict],
) -> tuple[list[dict], list[str]]:
    """Find each item's label text in the document body and compute start/end offsets.

    Uses a sliding-window context match when available, then falls back to
    exact regex search and confusable-folded search.
    """
    results: list[dict] = []
    skipped: list[str] = []
    consumed: set[tuple[int, int]] = set()
    for item in raw_items:
        text = item.get("label", "")
        if not text:
            continue
        context = (item.get("context") or "").strip()

        best_match = _find_label_in_body(body, text, context, consumed)
        if best_match is not None:
            start, end = best_match
            consumed.add((start, end))
            results.append({
                "label": text,
                "type": item.get("type", ""),
                "start_offset": start,
                "end_offset": end,
            })
            continue

        skipped.append(text)
    return results, skipped


def _lcs_len(a: str, b: str) -> int:
    """Longest common substring length between two strings."""
    if not a or not b:
        return 0
    prev = [0] * (len(b) + 1)
    best = 0
    for ca in a:
        cur = [0] * (len(b) + 1)
        for j, cb in enumerate(b):
            if ca == cb:
                cur[j + 1] = prev[j] + 1
                best = max(best, cur[j + 1])
        prev = cur
    return best





async def run_extraction(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
) -> dict:
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        raise ValueError("Document part not found")

    api_key = get_decrypted(collection.encrypted_api_key)
    if not api_key and collection.provider not in ("local_llama",):
        raise ValueError("API key not configured for this collection")

    messages = _build_extraction_messages(collection, part.body or "")

    model = get_chat_model(
        provider=collection.provider,
        model=collection.model,
        api_key=api_key,
        endpoint=collection.endpoint or None,
    )
    structured_model = model.with_structured_output(ExtractionSchema)
    result = await structured_model.ainvoke(messages)

    body = part.body or ""
    entity_results, _ = _compute_offsets(body, [e.model_dump() for e in result.entities])
    event_results, _ = _compute_offsets(body, [e.model_dump() for e in result.events])

    return {
        "entities": entity_results,
        "events": event_results,
        "relations": [
            {
                "source": r.source,
                "target": r.target,
                "relation": r.relation,
            }
            for r in result.relations
        ],
    }


def _repair_json_text(text: str) -> str | None:
    try:
        json.loads(text)
        return text
    except json.JSONDecodeError:
        pass

    md_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if md_match:
        candidate = md_match.group(1).strip()
        try:
            json.loads(candidate)
            return candidate
        except json.JSONDecodeError:
            pass

    brace_match = re.search(r"\{[\s\S]*\}", text)
    if brace_match:
        candidate = brace_match.group(0)
        try:
            json.loads(candidate)
            return candidate
        except json.JSONDecodeError:
            pass

        repaired = _fix_unescaped_quotes(candidate)
        try:
            json.loads(repaired)
            return repaired
        except json.JSONDecodeError:
            pass

    return None


def _fix_unescaped_quotes(text: str) -> str:
    result = []
    in_string = False
    i = 0
    while i < len(text):
        ch = text[i]
        if ch == "\\" and in_string:
            result.append(ch)
            if i + 1 < len(text):
                i += 1
                result.append(text[i])
            i += 1
            continue
        if ch == '"':
            if not in_string:
                in_string = True
                result.append(ch)
            else:
                j = i + 1
                while j < len(text) and text[j] in " \t\n\r":
                    j += 1
                if j < len(text) and text[j] in ":,}]":
                    in_string = False
                    result.append(ch)
                elif j >= len(text):
                    in_string = False
                    result.append(ch)
                else:
                    result.append('\\"')
            i += 1
            continue
        result.append(ch)
        i += 1
    return "".join(result)


async def run_extraction_stream(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
) -> AsyncGenerator[ExtractionStreamEvent, None]:
    """Stream LLM tokens during extraction, then yield final parsed results."""
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        yield ExtractionStreamEvent(type="error", data="Document part not found")
        return

    api_key = get_decrypted(collection.encrypted_api_key)
    if not api_key and collection.provider not in ("local_llama",):
        yield ExtractionStreamEvent(type="error", data="API key not configured")
        return

    messages = _build_extraction_messages(
        collection, part.body or "No document provided."
    )

    body = part.body or ""

    model = get_chat_model(
        provider=collection.provider,
        model=collection.model,
        api_key=api_key,
        endpoint=collection.endpoint or None,
    )

    accumulated = ""
    try:
        async for chunk in model.astream(messages):
            content = chunk.content if hasattr(chunk, "content") else ""
            if content:
                accumulated += content
                yield ExtractionStreamEvent(type="token", data=content)
    except Exception as e:
        yield ExtractionStreamEvent(type="error", data=str(e))
        return

    # Parse the accumulated text as JSON
    repaired = _repair_json_text(accumulated)
    if repaired is None:
        yield ExtractionStreamEvent(
            type="error", data="LLM response is not valid JSON"
        )
        return
    parsed = json.loads(repaired)

    entity_results, entity_skipped = _compute_offsets(body, parsed.get("entities", []))
    event_results, event_skipped = _compute_offsets(body, parsed.get("events", []))
    result_data = {
        "entities": entity_results,
        "events": event_results,
        "entities_skipped_labels": entity_skipped,
        "events_skipped_labels": event_skipped,
        "relations": parsed.get("relations", []),
    }
    yield ExtractionStreamEvent(type="result", data=json.dumps(result_data))
    yield ExtractionStreamEvent(type="done", data="")


# TODO: Use langchain templating and prompt work.
def _build_extraction_messages(collection: Collection, document_text: str) -> list:
    prompt_template = collection.prompt_template or DEFAULT_PROMPT_TEMPLATE
    entity_types_list = (
        "\n".join(f"- {t}" for t in collection.entity_types)
        if collection.entity_types
        else "- None specified"
    )
    event_types_list = (
        "\n".join(f"- {t}" for t in collection.event_types)
        if collection.event_types
        else "- None specified"
    )
    instructions = (
        collection.instructions or "Extract all relevant entities and events."
    )

    user_prompt = (
        prompt_template.replace("{{entity_types}}", entity_types_list)
        .replace("{{event_types}}", event_types_list)
        .replace("{{instructions}}", instructions)
        .replace("{{document}}", document_text)
    )

    system_prompt = "You are a knowledge graph extraction assistant. Always respond with valid JSON only, no markdown formatting or explanation."

    return [
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt),
    ]


FOLLOW_UP_SYSTEM_PROMPT = """You are a knowledge graph extraction assistant. Given an event described in a text snippet, identify the entities that participate in the event — who performed the action, to whom or what, where, when. Return a JSON object with entities found."""

FOLLOW_UP_USER_TEMPLATE = """Analyze the following event and its surrounding context. Identify the entities that are directly involved in or related to this specific event.

## Event Text
{{event_text}}

## Surrounding Context
{{context}}

## Output Format
Return a JSON object with this exact structure:
{
  "entities": [
    {
      "label": "exact text from document",
      "type": "entity type",
      "role": "role in the event (subject/object/location/time/instrument)",
      "context": "surrounding text snippet"
    }
  ]
}

Rules:
- The "label" field must be the EXACT text as it appears in the context
- The "context" field should contain ~30 characters of text immediately surrounding the label
- Only include entities that are DIRECTLY involved in or related to this specific event
- Include the participant(s) who perform the action (subject), who or what it is done to (object), where it happens (location), when (time)
- DO NOT include the event text itself as an entity
- If no entities found, return an empty array"""


class FollowUpEntityItem(BaseModel):
    label: str
    type: str = ""
    role: str = ""
    context: str = ""


class FollowUpEntitySchema(BaseModel):
    entities: list[FollowUpEntityItem] = Field(default_factory=list)


async def _run_single_event_follow_up(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
    event_id: int,
    part: DocumentPart,
    body: str,
) -> dict:
    event = await events_repo.get_event(session, event_id)
    if not event:
        return {
            "event_id": event_id,
            "event_label": "",
            "entities_found": 0,
            "entities": [],
            "error": "Event not found",
        }

    event_span = await session.exec(
        select(Span).where(Span.event_id == event_id, Span.document_part_id == document_part_id).limit(1)
    )
    span = event_span.first()
    if not span:
        return {
            "event_id": event_id,
            "event_label": event.label or "",
            "entities_found": 0,
            "entities": [],
            "error": "Event span not found in this document part",
        }

    ctx_start = max(0, span.start_offset - 200)
    ctx_end = min(len(body), span.end_offset + 200)
    event_text = body[span.start_offset:span.end_offset]
    surrounding = body[ctx_start:ctx_end]

    user_prompt = (
        FOLLOW_UP_USER_TEMPLATE
        .replace("{{event_text}}", event_text)
        .replace("{{context}}", surrounding)
    )

    messages = [
        SystemMessage(content=FOLLOW_UP_SYSTEM_PROMPT),
        HumanMessage(content=user_prompt),
    ]

    api_key = get_decrypted(collection.encrypted_api_key)
    if not api_key and collection.provider not in ("local_llama",):
        return {
            "event_id": event_id,
            "event_label": event.label or "",
            "entities_found": 0,
            "entities": [],
            "error": "API key not configured",
        }

    model = get_chat_model(
        provider=collection.provider,
        model=collection.model,
        api_key=api_key,
        endpoint=collection.endpoint or None,
    )
    structured_model = model.with_structured_output(FollowUpEntitySchema)
    try:
        result = await structured_model.ainvoke(messages)
    except Exception as e:
        logger.exception("Entity follow-up LLM call failed for event %d", event_id)
        return {
            "event_id": event_id,
            "event_label": event.label or "",
            "entities_found": 0,
            "entities": [],
            "error": str(e),
        }

    raw_items = [
        {"label": e.label, "type": e.type, "context": e.context}
        for e in result.entities
        if e.label.lower() != event.label.lower()
    ]
    entities_with_offsets, _ = _compute_offsets(body, raw_items)

    entities_created = 0
    result_entities: list[dict] = []
    for e in entities_with_offsets:
        try:
            label = e["label"]
            is_new = True
            existing = await session.exec(
                select(Entity).where(
                    Entity.label == label,
                    Entity.id.in_(
                        select(Span.entity_id).where(
                            Span.document_part_id.in_(
                                select(DocumentPart.id).where(
                                    DocumentPart.document_id.in_(
                                        select(Document.id).where(
                                            Document.collection_id == collection.id
                                        )
                                    )
                                )
                            ),
                            Span.entity_id.isnot(None),
                        )
                    ),
                )
            )
            existing_entity = existing.first()
            if existing_entity is not None:
                entity = existing_entity
                is_new = False
            else:
                entity = await create_entity_from_span(
                    session=session,
                    document_part_id=document_part_id,
                    start_offset=e["start_offset"],
                    end_offset=e["end_offset"],
                    text=label,
                    label=label,
                    type=e["type"],
                    properties=None,
                    embedding=None,
                )
            await graph.create_event_involves(session, event_id, entity.id)
            entities_created += 1
            result_entities.append({
                "label": label,
                "type": e.get("type", ""),
                "role": e.get("role", ""),
                "start_offset": e.get("start_offset"),
                "end_offset": e.get("end_offset"),
                "is_new": is_new,
            })
        except Exception as exc:
            logger.exception("Failed to create entity '%s' for event %d", e.get("label"), event_id)
            continue

    return {
        "event_id": event_id,
        "event_label": event.label or "",
        "entities_found": entities_created,
        "entities": result_entities,
        "error": None,
    }


async def run_entity_follow_up(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
    event_ids: list[int],
) -> dict:
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        raise ValueError("Document part not found")

    body = part.body or ""
    results: list[dict] = []
    total_entities = 0

    for event_id in event_ids:
        r = await _run_single_event_follow_up(
            session, collection, document_part_id, event_id, part, body
        )
        total_entities += r["entities_found"]
        results.append(r)

    await session.commit()
    return {
        "total_entities_found": total_entities,
        "results": results,
    }


async def generate_document_part_embedding(
    session: AsyncSession,
    collection: Collection,
    document_part: DocumentPart,
) -> list[float]:
    api_key = get_decrypted(collection.encrypted_embedding_api_key)
    if not api_key and collection.embedding_provider != "local_llama":
        raise ValueError("Embedding API key is not configured for this collection")

    embedder = get_embedding_model(
        provider=collection.embedding_provider,
        model=collection.embedding_model,
        api_key=api_key,
        endpoint=collection.embedding_endpoint or None,
    )
    try:
        embeddings = await embedder.aembed_documents([document_part.body])
    except ValueError:
        raise
    except Exception as e:
        logger.exception("Embedding API call failed for provider=%s model=%s", collection.embedding_provider, collection.embedding_model)
        raise ValueError(f"Embedding API error: {e}") from e
    if not embeddings or not embeddings[0]:
        raise ValueError(f"No embedding data received for model={collection.embedding_model}. This model may not support embeddings on this provider.")
    return embeddings[0]


async def batch_generate_embeddings(
    session: AsyncSession,
    collection: Collection,
    document_ids: list[int] | None = None,
) -> dict:
    collection_id = collection.id
    parts = await emb_repo.get_parts_without_embeddings(
        session, collection_id, document_ids
    )
    if not parts:
        return {"processed": 0, "total": 0}

    processed = 0
    errored = 0
    for part in parts:
        try:
            embedding = await generate_document_part_embedding(
                session, collection, part
            )
            part.embedding = embedding
            part.embedding_error = None
            session.add(part)
            await session.commit()
            processed += 1
        except ValueError:
            raise
        except Exception as e:
            await session.rollback()
            errored += 1
            part.embedding_error = str(e)
            session.add(part)
            await session.commit()
            logger.exception("Failed to generate embedding for part %d", part.id)

    status = await emb_repo.get_embedding_status(
        session, collection_id, document_ids
    )
    return {"processed": processed, "errored": errored, **status}


async def generate_embeddings_for_parts(
    session: AsyncSession,
    collection: Collection,
    part_ids: list[int],
) -> dict:
    collection_id = collection.id
    processed = 0
    errored = 0
    for part_id in part_ids:
        part = await dp_repo.get_document_part(session, part_id)
        if not part or part.embedding is not None:
            continue
        try:
            embedding = await generate_document_part_embedding(
                session, collection, part
            )
            part.embedding = embedding
            part.embedding_error = None
            session.add(part)
            await session.commit()
            processed += 1
        except ValueError:
            raise
        except Exception as e:
            await session.rollback()
            errored += 1
            part.embedding_error = str(e)
            session.add(part)
            await session.commit()
            logger.exception("Failed to generate embedding for part %d", part_id)

    status = await emb_repo.get_embedding_status(session, collection_id)
    return {"processed": processed, "errored": errored, **status}


async def run_chat_stream(
    session: AsyncSession,
    collection: Collection,
    messages: list,
    document_part_id: int | None = None,
    top_k: int = 5,
) -> AsyncGenerator:
    api_key = get_decrypted(collection.encrypted_api_key)
    if not api_key and collection.provider != "local_llama":
        yield ChatStreamEvent(type="error", content="API key is not configured")
        return

    model = get_chat_model(
        provider=collection.provider,
        model=collection.model,
        api_key=api_key,
        endpoint=collection.endpoint or None,
    )

    retriever = CollectionRetriever(
        session=session,
        collection=collection,
        k=top_k,
    )

    def format_docs(docs):
        parts = []
        for doc in docs:
            meta = doc.metadata
            parts.append(
                f"### Document Part (id={meta['part_id']}, position={meta['position']}, similarity={meta['similarity']:.2f})\n\n{doc.page_content}"
            )
        return "\n\n---\n\n".join(parts)

    default_system = (
        f'You are a helpful assistant for the knowledge graph collection "{collection.title}". '
        "Use the following retrieved context from the collection to answer questions. "
        "If you don't know, say so. Always respond helpfully and concisely.\n\n"
        "{context}"
    )
    system_prompt = getattr(collection, "chat_system_prompt", None) or default_system

    prompt = ChatPromptTemplate.from_messages([
        ("system", system_prompt),
        ("human", "{input}"),
    ])

    rag_chain = (
        {"context": itemgetter("input") | retriever | format_docs, "input": itemgetter("input")}
        | prompt
        | model
        | StrOutputParser()
    )

    user_query = messages[-1].content if messages else ""

    try:
        async for token in rag_chain.astream({"input": user_query}):
            yield ChatStreamEvent(type="token", content=token)
    except Exception as e:
        yield ChatStreamEvent(type="error", content=str(e))
        return

    yield ChatStreamEvent(type="done", content="")
