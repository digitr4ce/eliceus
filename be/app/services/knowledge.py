import json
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
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import decrypt_value, encrypt_value, mask_key
from app.models import Collection, Document, DocumentPart, Entity, Event, Span
from app.repositories import document_parts, graph, spans
from app.schemas.ai import ExtractionSchema, ExtractionStreamEvent
from app.services.ai.provider_factory import get_chat_model
from app.api.deps import get_collection_for_document_part_or_404

# TODO: This is getting big. Extract prompt template to its own area near langchain code. Separate the rest into logical parts.

_RELATION_RE = re.compile(r"^[A-Z_][A-Z0-9_]*$")

# TODO: Asking an LLM to give the spans is quite humorous. But it works for a POC. Will need changing to a multi-step system.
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
    {"label": "extracted text", "type": "entity type", "start_offset": 0, "end_offset": 5}
  ],
  "events": [
    {"label": "extracted text", "type": "event type", "start_offset": 10, "end_offset": 15}
  ],
  "relations": [
    {"source": "entity or event label", "target": "entity or event label", "relation": "relation type"}
  ]
}

Rules:
- start_offset and end_offset are character positions in the document text (0-indexed, meaning the first character is at position 0)
- To calculate offsets: count characters from the beginning of the document
- start_offset is the position of the first character of the extracted text
- end_offset is the position AFTER the last character of the extracted text (so end_offset = start_offset + length of text)
- Example: In the text "Hello world", the word "Hello" has start_offset=0 and end_offset=5
- Only extract types listed above
- Be precise with text boundaries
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
) -> Collection:
    # TODO: We should create protected routes and guards.
    encrypted_key = encrypt_value(api_key) if api_key else ""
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
    )
    session.add(collection)
    await session.flush()
    await graph.ensure_collection_node(session, collection.id)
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
    if "metadata" in updates:
        updates["metadata_"] = updates.pop("metadata")
    for key, value in updates.items():
        if hasattr(collection, key):
            setattr(collection, key, value)
    session.add(collection)
    await session.commit()
    await session.refresh(collection)
    return collection


def get_collection_api_key(collection: Collection) -> str:
    if not collection.encrypted_api_key:
        return ""
    return decrypt_value(collection.encrypted_api_key)


def get_collection_masked_key(collection: Collection) -> str:
    if not collection.encrypted_api_key:
        return ""
    return mask_key(decrypt_value(collection.encrypted_api_key))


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

    await graph.ensure_document_node(session, document.id)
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
        await graph.ensure_document_node(session, document_id)
        collection = await _get_collection_for_document_part(session, document_part_id)
        await _ensure_type_on_collection(session, collection, type, "entity_types")
    await graph.ensure_entity_node(session, entity.id)
    await graph.create_mentions_edge(
        session,
        document_id=document_id or 0,
        entity_id=entity.id,
        span_id=span.id,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
    )
    await session.commit()
    await session.refresh(entity)
    return entity

# TODO: Rework this function
async def create_event_from_span(
    session: AsyncSession,
    document_part_id: int,
    start_offset: int,
    end_offset: int,
    text: str,
    label: str | None,
    type: str | None,
    properties: dict | None,
    embedding: list[float] | None,
) -> Event:
    span = await _create_span_record(
        session,
        document_part_id=document_part_id,
        start_offset=start_offset,
        end_offset=end_offset,
        text=text,
    )

    span_matches = await spans.list_spans_in_range(
        session, document_part_id, start_offset, end_offset
    )

    part = await document_parts.get_document_part(session, document_part_id)
    document_id = part.document_id if part else None

    entity_ids = []
    if document_id:
        entity_ids = await graph.get_entity_ids_for_spans(
            session, document_id, [match.id for match in span_matches]
        )
    if not entity_ids:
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
        await graph.ensure_document_node(session, document_id)
        collection = await _get_collection_for_document_part(session, document_part_id)
        await _ensure_type_on_collection(session, collection, type, "event_types")
    await graph.ensure_event_node(session, event.id)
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
    for entity_id in entity_ids:
        await graph.ensure_entity_node(session, entity_id)
        await graph.create_event_involves(session, event.id, entity_id)

    await session.commit()
    await session.refresh(event)
    return event


async def create_link(
    session: AsyncSession,
    from_type: str,
    from_id: int,
    to_type: str,
    to_id: int,
    relation: str,
) -> None:
    if not _RELATION_RE.match(relation):
        raise ValueError("Invalid relation name.")

    type_map = {
        "entity": "Entity",
        "event": "Event",
        "document": "Document",
    }
    from_label = type_map.get(from_type.lower())
    to_label = type_map.get(to_type.lower())
    if not from_label or not to_label:
        raise ValueError("Invalid node type.")

    await graph.create_relation(session, from_label, from_id, to_label, to_id, relation)
    await session.commit()


async def run_extraction(
    session: AsyncSession,
    collection: Collection,
    document_part_id: int,
) -> dict:
    part = await document_parts.get_document_part(session, document_part_id)
    if not part:
        raise ValueError("Document part not found")

    api_key = get_collection_api_key(collection)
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

    return {
        "entities": [
            {
                "label": e.label,
                "type": e.type,
                "start_offset": e.start_offset,
                "end_offset": e.end_offset,
            }
            for e in result.entities
        ],
        "events": [
            {
                "label": e.label,
                "type": e.type,
                "start_offset": e.start_offset,
                "end_offset": e.end_offset,
            }
            for e in result.events
        ],
        "relations": [
            {
                "source": r.source,
                "target": r.target,
                "relation": r.relation,
            }
            for r in result.relations
        ],
    }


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

    api_key = get_collection_api_key(collection)
    if not api_key and collection.provider not in ("local_llama",):
        yield ExtractionStreamEvent(type="error", data="API key not configured")
        return

    messages = _build_extraction_messages(
        collection, part.body or "No document provided."
    )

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
    try:
        parsed = json.loads(accumulated)
    except json.JSONDecodeError:
        json_match = re.search(r"\{[\s\S]*\}", accumulated)
        if json_match:
            try:
                parsed = json.loads(json_match.group(0))
            except json.JSONDecodeError:
                yield ExtractionStreamEvent(
                    type="error", data="LLM response is not valid JSON"
                )
                return
        else:
            yield ExtractionStreamEvent(
                type="error", data="LLM response is not valid JSON"
            )
            return

    result_data = {
        "entities": parsed.get("entities", []),
        "events": parsed.get("events", []),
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
