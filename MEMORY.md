# Project Memory

## Repo Overview

Eliceus is a **knowledge graph annotation tool**. Users organize documents into collections, select text spans, create entities/events from those spans, link them together, and visualize the resulting graph. Collections hold AI provider configuration (multi-provider BYOK with encrypted key storage).

- `be/`: FastAPI + SQLModel API with Alembic migrations, Apache AGE for graph storage, multi-provider AI support, Fernet-encrypted API key storage, and Docker setup.
- `fe/`: React 19 + Vite 8 frontend using TanStack React Query 5, shadcn/ui, react-hook-form + zod for forms, and @xyflow/react for graph visualization.

## Key Commands

### Local Development (recommended)

Start only the database in Docker, run FE/BE locally for hot-reload:

```bash
# 1. Start database
docker compose -f docker-compose.local.yml up -d

# 2. Backend
cd be
poetry install
poetry run uvicorn app.main:app --reload

# 3. Frontend
cd fe
npm install
npm run dev
```

### Docker Compose (all-in-one)

```bash
# Dev (hot-reload)
docker compose up --build

# Production
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build

# Stop
docker compose down
```

## Environment

Root `.env` (copy from `env.example`):

| Variable | Default | Description |
|---|---|---|
| `APP_ENV` | `dev` | Environment selector |
| `DATABASE_HOST` | `db` | DB hostname (`localhost` for local, `db` for Docker) |
| `DATABASE_PORT` | `5432` | Database port |
| `DATABASE_USER` | `admin` | Database user |
| `DATABASE_PASSWORD` | `admin` | Database password |
| `DATABASE_NAME` | `eliceus` | Database name (not `projman`) |
| `DB_EXTERNAL_PORT` | `5432` | Host port for DB container |
| `API_PORT` | `8000` | Backend internal port |
| `HOST_PORT` | `8000` | Backend host port |
| `FE_EXTERNAL_PORT` | `5173` | Frontend host port |
| `ENCRYPTION_KEY` | — | Fernet key for encrypting API keys (required) |

## Data Model

**Collection** (top-level) → **Documents** → **DocumentParts** → **Spans**

- Collections group documents and hold AI provider config (provider, encrypted API key, endpoint, model, entity/event types, instructions, prompt template).
- Collections also hold `entity_type_colors`, `relation_type_colors` (JSONB) — mappings of type names to hex colors for highlight rendering. Also `entity_border_color`, `event_border_color`, `relation_border_color` for global border overrides.
- Documents belong to a collection (`collection_id` FK). No `body` field — text lives in DocumentParts.
- DocumentParts have `position` (integer ordering) and `body` (text content). Belong to a document.
- Spans reference a `document_part_id` and optionally an `entity_id` or `event_id` FK (no cross-part spans).
- Spans also have a `relation_info` JSONB column that stores relation metadata (`{from_id, from_type, to_id, to_type, relation}`) when the span represents a relation annotation in the document text.
- Entities and Events are collection-scoped but viewable per-document.

## API Routes (Backend)

### Collections (`/collections`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/collections` | Create collection |
| `GET` | `/collections` | List collections |
| `GET` | `/collections/{id}` | Get collection |
| `PUT` | `/collections/{id}` | Update collection (AI config, prompt config) |
| `DELETE` | `/collections/{id}` | Delete collection |
| `POST` | `/collections/{id}/extract` | Run AI extraction on a document part |
| `POST` | `/collections/{id}/extract/entity-follow-up` | Agentic follow-up: find/link entities for events (batch `event_ids`) |
| `POST` | `/collections/{id}/chat/stream` | Stream chat with RAG (optional `document_part_id`, `top_k`) |

### Documents (`/collections/{id}/documents`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/collections/{id}/documents` | Create document in collection |
| `POST` | `/collections/{id}/documents/upload` | Upload file to collection |
| `GET` | `/collections/{id}/documents` | List documents for collection |

### Document Parts (`/document-parts`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/document-parts` | Create document part |
| `GET` | `/document-parts` | List parts for a document |
| `GET` | `/document-parts/{id}` | Get document part |
| `PUT` | `/document-parts/{id}` | Update document part |
| `DELETE` | `/document-parts/{id}` | Delete document part |

### Spans (`/spans`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/spans` | Create span from document part text |
| `PATCH` | `/spans/{id}` | Update span offsets/text |

### Entities (`/entities`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/entities` | List entities (limit/offset) |
| `POST` | `/entities` | Create entity from span (document_part_id) |
| `GET` | `/entities/{id}` | Get entity |
| `PUT` | `/entities/{id}` | Update entity (label, type, properties) |
| `DELETE` | `/entities/{id}` | Delete entity + associated spans |
| `POST` | `/entities/{id}/alias` | Create ALIAS_OF edge (nickname → main entity) |
| `DELETE` | `/entities/{id}/alias` | Remove ALIAS_OF edge for entity |
| `GET` | `/entities/{id}/aliases` | Get alias info `{ main, nicknames }` |

### Events (`/events`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/events` | List events (limit/offset) |
| `POST` | `/events` | Create event from span (document_part_id) |
| `GET` | `/events/{id}` | Get event |
| `PUT` | `/events/{id}` | Update event (label, type, properties) |
| `DELETE` | `/events/{id}` | Delete event + associated spans |

### Annotations (`/annotations`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/annotations/documents/{id}` | List annotations for all parts of a document |
| `GET` | `/annotations/document-parts/{id}` | List annotations for a single part |

### Links (`/links`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/links` | Create link (edge) between nodes + optional relation span (204) |
| `GET` | `/links/collections/{collection_id}` | List relations for a collection |
| `DELETE` | `/links` | Delete link by type/id/relation (204) |

### Graph (`/graph`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/graph` | Full graph export (optional `?collection_id=X&document_id=Y` for filtering) |
| `POST` | `/graph/cypher` | Run arbitrary Cypher query `{ query, params }` → `{ graph: GraphExportModel \| null, rows: list }`. Errors → 400 `Cypher error: ...` |

### Embeddings (`/embeddings`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/embeddings/generate` | Generate embeddings for documents/parts (optional `document_ids`, `part_ids`) |
| `GET` | `/embeddings/status/collections/{id}` | Get embedding status for all documents in a collection |
| `GET` | `/embeddings/status/documents/{id}` | Get embedding status for all parts in a document |
| `POST` | `/embeddings/semantic-search` | Semantic search (requires `collection_id`, `query`) |

## AI Providers (Backend)

Multi-provider LLM support via factory pattern (`services/ai/__init__.py`). Each provider extends `BaseLLMProvider` (`services/ai/base.py`). Extraction uses LangChain (`langchain_community`, `langchain_core`) for document loading and chat model orchestration:

<!-- TODO: Use langchain for all of these instead of defining separate code for what was already solved. -->
| Provider | Module | Notes |
|---|---|---|
| `openai_compatible` | `openai_compat.py` | OpenAI chat completions API |
| `openrouter` | `openrouter.py` | Adds HTTP-Referer headers |
| `anthropic` | `anthropic.py` | Anthropic Messages API |
| `google` | `google.py` | Google Gemini generateContent API |
| `local_llama` | `local_llama.py` | Alias for openai_compat (local server) |

API keys are encrypted with Fernet (`core/crypto.py`) and stored in the Collection model. The `ENCRYPTION_KEY` env var is required.

**Chat RAG**: Uses LangChain `BaseRetriever` (`CollectionRetriever` in `services/ai/collection_retriever.py`) that embeds queries via the collection's embedding model and retrieves similar document parts via pgvector cosine similarity. Powers both the semantic search endpoint and chat RAG. Chat chain: `retriever | format_docs → prompt → model → StrOutputParser()`, streamed via SSE. `top_k` controls retrieval count (default 5). Chat currently falls back to main AI config (`provider`, `model`, `api_key`) since dedicated chat config fields don't exist yet.

**Embeddings**: `OpenAIEmbeddings(check_embedding_ctx_length=False)` skips tokenization and sends raw text to the API. Works for all OpenAI-compatible providers (openai_compatible, openrouter, local_llama). Google uses `GoogleGenerativeAIEmbeddings` which sends raw text natively. Failed embeddings store error message in `embedding_error` on `DocumentPart`. UI shows "Errors" scope to display and retry failed parts.

## Frontend Notes

- All data fetching is done with TanStack React Query (hooks in `api/knowledge.ts`). SSE streaming (chat, extraction) uses raw `fetch` with `ReadableStream` — TanStack Query is for cacheable server state, not ephemeral streaming responses.
- UI uses shadcn/ui components; prefer reusable components from `components/ui/` over raw divs with Tailwind class strings.
- **EmptyState**: `components/ui/empty-state.tsx` is the reusable UI primitive. Domain-specific empty states (like `CollectionEmptyState`) live in their feature folder.
- **Forms**: All collection config forms (AIConfigPanel, PromptConfigPanel) use `react-hook-form` + `zod` + `@hookform/resolvers/zod` with a Save button. Never trigger API mutations on blur/change.
<!-- TODO: Get rid of backward compatibility. -->
- **Field components**: Use `Field`/`FieldGroup`/`FieldLabel`/`FieldDescription`/`FieldError` from `components/ui/field.tsx` for form field layout. The older `FormField`/`FormGrid` from `form-field.tsx` remain for backward compatibility.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- **GraphView** (`components/GraphView.tsx`): React Flow visualization with collection/document filtering (via query params on `/graph` endpoint), node labels matching sidebar format (`#id label`), click-to-select nodes with fade effect on non-connected nodes/edges (opacity 0.15). Layout: canvas left (`min-h-0 flex-1`), fixed 600px right sidebar — `CypherQueryPanel` on top (wrapped in `flex min-h-0 flex-1 flex-col`) with `GraphOverviewPanel` below (`max-h-[45%] overflow-y-auto border-t`); `GraphDetailPanel` is a slide-out overlay (`absolute inset-y-0 right-0 z-20`). Nodes use type-prefixed IDs (`Entity-3`, `Event-3`) from the backend to avoid ID collisions. User-created relation edges are colored by relation type with thicker strokes and labels; structural edges (`MENTIONS`, `INVOLVES`, etc.) are dimmed gray with no labels. Composite edge IDs (`${source}-${type}-${target}`) dedupe parallel edges. Receives `relationTypeColors` from Dashboard for edge coloring. Backend uses a single `fetch_graph` function scoped by `collection_id`/`document_id` that fetches all AGE nodes, builds an `age_to_rel_id` mapping, converts edge endpoints, and filters by type-specific scoped ID sets. Layout computed by `computeForceLayout()` (d3-force in `components/graphLayout.ts`); `STRUCTURAL_EDGES` used to dim structural edges.
- **CypherQueryPanel** (`components/dashboard/CypherQueryPanel/`): Cypher runner + examples in a 2-column grid `grid-cols-[minmax(0,1fr)_250px]`. Runner: textarea, Run button, Ctrl/Cmd+Enter to submit, localStorage history chips (`CYPHER_HISTORY_STORAGE_KEY`, max `CYPHER_HISTORY_MAX = 10`), clear button. `CYPHER_EXAMPLES` in `constants.ts` is `Array<{ query, description }>` — buttons show full query text (`.break-words`, no truncation). Doc links: `CYPHER_DOCS_URL` (Neo4j manual) and `AGE_DOCS_URL` (AGE manual). `onGraphResult` prop lifts the result graph (`GraphExportModel`) up to GraphView, which renders it on the canvas with a "Cypher results · N nodes · M edges" banner and "Back to graph" button (`cypherGraph` state; canvas renders `cypherGraph ?? graphQuery.data`). Non-graph results render inline as JSON rows. Grid overflow pitfall: fixed `minmax(0,1fr)` tracks and `min-w-0` on grid/flex children (`min-w-0 truncate` on edge-label spans) — otherwise long Cypher strings blow out the layout width.
- **GraphOverviewPanel** (`components/dashboard/GraphOverviewPanel/GraphOverviewPanel.tsx`): Right-sidebar stats panel — counts per entity type, event type (from `node.properties.type`), and relationship type (edge labels), with color dots via `getEntityTypeColor()`/`getEventTypeColor()`/`getRelationTypeColor()`. "Filter types…" Input filters all three groups case-insensitively; "No types match" empty state. **Pitfall**: don't wrap filtered arrays in `useMemo` with an inline `filterTypes` predicate — React Compiler errors ("Existing memoization could not be preserved"). Use plain computed variables.
- **GraphDetailPanel** (`components/dashboard/GraphDetailPanel/`): Right-side slide-out overlay panel showing node type badge (Document/Entity/Event with color-coded icons), display text, type badge (for entities/events), properties list, connected nodes list (clickable to navigate), and action buttons (Edit/Delete). Uses `SectionHeader`, `Badge`, `Separator`, and `Button` components. Node type config lives in `constants.ts`.
- Text selection handled by custom `useSelection` hook (`hooks/useSelection.ts`).
- AI extraction handled by `useAIExtraction` hook (`hooks/useAIExtraction.ts`) — calls backend extraction endpoint.
- AI extraction streaming handled by `useExtractionStream` hook (`hooks/useExtractionStream.ts`) — SSE streaming with LLM debug panel.
- **SpanHighlight** (`components/dashboard/SpanHighlight/`): Renders document text with colored `<mark>` elements for entity/event/relation annotations. Uses `resolveSegments()` in `utils.ts` which does three independent passes over all annotation boundaries (entity, event, relation), so overlapping spans of different types are never collapsed. Each entity/event/relation span renders as its own `<EntityMark>`/`<EventMark>`/`<RelationMark>` when standing alone. When 2+ annotation types overlap at the same position, `<AnnotatedSpan>` renders an `inline-grid` overlay with decoration spans for borders/backgrounds and a single visible text layer. Overlaps show a `Layers` badge and popover listing all overlapping annotations as clickable pills that drill into individual hover panels. Type filter toggles (Entity/Event/Relation) above the text area let users show/hide specific annotation types. Color logic in `lib/colors.ts` and `SpanHighlight/constants.ts`. All span components accept `SidebarNavigationHandler` callback for sidebar navigation.
- **EntityMark**: Colored `<mark>` with click-to-open Popover (not hover) showing entity label, type (colored badge), span text and offsets, alias/coreference info, and inline edit forms for entity label/type/properties and span offsets. Nickname entities show "Refers to: **MainEntity**" with unlink button. Main entities show "Aliases: She, her" list. "Make alias of…" entity picker creates ALIAS_OF edges.
- **EventMark**: Dashed underline `<mark>` with click-to-open Popover showing event label, type, span text and offsets, and inline edit forms for event label/type/properties and span offsets.
- **RelationMark**: Thick underline `<mark>` with click-to-open Popover (`RelationHoverPanel`) showing relation type (colored badge from `relation_type_colors`), source→target entity/event labels, span text and offsets. Relations are stored as `Span` rows with `relation_info` JSONB, created when the user selects text and uses the Relation option in the selection menu. Relation spans can overlap with entity/event spans.
- **UXConfigPanel** (`components/dashboard/UXConfigPanel/UXConfigPanel.tsx`): Dedicated panel for entity, event, and relation type color configuration. Computes missing colors on mount using `generateColorForType()`. Priority: existing custom → hardcoded default → auto-generated. Colors auto-saved immediately via `onUpdate`. Has sections for Entity Type Colors, Event Type Colors, Relation Type Colors, and Border Colors (entity/event/relation global overrides). Receives `entities`, `events`, and `links` props to derive all type names. Relation colors stored in `collection.relation_type_colors` JSONB, border color in `collection.relation_border_color`.
- **Auto-type registration**: Creating or updating an entity/event automatically adds its type to the collection's `entity_types`/`event_types` arrays (backend: `knowledge._ensure_type_on_collection`). This keeps the collection's type lists in sync with actual usage.
- **SidebarPanel** uses a Select dropdown (not tabs) to switch between "Nodes & Edges", "AI Config", "UX Config", and "Prompts" views.
- **ChatWidget** (`components/dashboard/ChatWidget/ChatWidget.tsx`): Floating chat bubble (bottom-right) that expands into a card with message history and input. Always visible. Shows collection name in title. Uses `useChat` hook (`hooks/useChat.ts`) for SSE streaming. Supports collection/document/part scoping via Select dropdowns. Local scope state initializes from props but stays independent — user's chat scope selection won't be overridden when navigating the main view.
- **SemanticView** (`components/dashboard/SemanticView/`): Semantic search + embeddings management. `CollectionEmptyState` extracted for no-collection state. `DocumentEmbeddingList` folder contains sub-components (`DocRow`, `PartRow`, `DocumentSelect`, `EmptyState` from `components/ui/`). Uses `EmbeddingConfigDialog` for model config.
- **Embedding error handling**: Failed embeddings store error message in `embedding_error` on `DocumentPart`. UI shows "Errors" scope to display and retry failed parts. `AlertCircle` icon marks errored parts.
- **Event involved-entity management**: Events track involved entities via `involved_entity_ids` (INVOLVES edges). `EventDialog` uses multi-select chips (replaced from/to entity selects); the event popover's `EditEventSection` shows involved-entity badges plus an "Entities" manage toggle; the sidebar Events section has a `+` button per event opening an inline "Involved Entities" manager. All save via `useUpdateEventMutation({ id, payload: { involved_entity_ids } })`.
- **Events-without-entities banner** (`SidebarPanel`): `eventsWithEntity` is built from annotations AND `links` where `relation === "INVOLVES" && from_type === "Event"`. Events with no linked entity show an amber `AlertCircle` tooltip and a banner with "Fix all" (batch) + "Find entities" (single) buttons. Buttons show a `Loader2` spinner while the follow-up mutation runs. **Gotcha**: derive `findingEntitiesEventId` from the mutation's `isPending` (Dashboard) — TanStack keeps `variables` set after the mutation settles, leaving the buttons stuck disabled showing `...`.
- **Entity follow-up debug panel**: `Dashboard` holds `followUpDebug` (`{ results: [{ eventLabel, entities_found, entities }] }`) rendered in the sidebar as a dismissible "Find Entities (N events)" box. Handlers `handleFindEntities` (single) and `handleFindEntitiesBatch` (`Array<{ eventId, partId }>`). Found entities show type/role and a ✓ when already existing (`is_new === false`).
- **Sidebar part filters default ON**: the "only show in current part" checkboxes in `SidebarPanel` default to `true`.
- **DocumentViewer** passes `key={selectedPart.id}` to `SpanHighlight` so it re-mounts cleanly on part change (prevents stale highlight/duplicated text).

### ESLint (eslint-plugin-react-hooks v7)

- The `react-hooks/set-state-in-effect` rule catches all `setState` calls directly in effect bodies.
- Calls inside nested callbacks (event handlers, rAF) pass lint fine.
- For components that inherently require DOM measurement → state update (e.g. `SelectionMenu`), use a block `/* eslint-disable react-hooks/set-state-in-effect */` around the specific effects.
- `GraphView.tsx` derives error state via `useMemo` from the query error (avoids the rule entirely).
<!-- TODO:I dunno, I would kinda consider this an issue, mate. -->
- `react-hooks/incompatible-library` warning fires for React Hook Form's `watch()` and `useForm()`. This is expected and not a bug — it's a React Compiler compatibility note only.

### Layout Patterns

- **Collapsible flex-grow**: When sections should expand to fill freed space when siblings collapse, use `flex min-h-0 flex-col` on the Collapsible wrapper with conditional `flex-1` (open) or `flex-[0_0_auto]` (closed). The parent container must be `flex min-h-0 flex-col overflow-hidden`.
- **AnnotateView** (`components/dashboard/AnnotateView/AnnotateView.tsx`): Dual-panel layout (Manual Annotation + AI Extractions) with stacked or side-by-side modes. Each panel is independently collapsible; collapsed panels shrink to header-only while open panels fill remaining space.
- **SidebarPanel** (`components/dashboard/SidebarPanel/SidebarPanel.tsx`): Select dropdown switches between "Nodes & Edges" (collapsible Spans/Entities/Events/Relations sections), "AI Config", "UX Config", and "Prompts" views. The Events section includes the "N events without entities" banner with "Fix all"/"Find entities" buttons and a per-event `+` button for managing involved entities.

### Reusable UI Components

- `<ErrorBanner>` (`components/ui/error-banner.tsx`): Standardized error display with AlertCircle icon and destructive styling.
- `<Field>` / `<FieldGroup>` / `<FieldLabel>` / `<FieldDescription>` / `<FieldError>` (`components/ui/field.tsx`): shadcn v4-style form field components with `data-invalid` and `data-disabled` attribute support.
<!-- TODO: This again. Get rid of legacy code. -->
- `<FormField>` / `<FormGrid>` (`components/ui/form-field.tsx`): Legacy layout helpers. Prefer `<Field>`/`<FieldGroup>` in new code.
- `<SectionHeader>` (`components/ui/section-header.tsx`): Uppercase tracking-wider muted text for section headings.
- `<SectionDivider>` (`components/ui/section-divider.tsx`): Border-top separator with configurable spacing (`sm`/`md`).
- `<Badge>` (`components/ui/badge.tsx`): CVA-based badge with `asChild` support, uses `twMerge` (not `cn`).

## Backend Notes

- Layered architecture: endpoints → services → repositories → models
- SQLModel for relational data, Apache AGE (Cypher) for graph data
- Dependency injection helpers in `api/deps.py`: `get_collection_or_404`, `get_document_or_404`, `get_document_part_or_404`, `get_entity_or_404`, `get_event_or_404`, `get_span_or_404`, `get_collection_for_document_part_or_404`
- Business logic lives in `services/knowledge.py`. `create_event_from_span` accepts `require_entity_overlap: bool = True` to skip the entity overlap check (used by AI extraction). Return from `save_extraction_results` uses `events_skipped` key for events created without entity overlap.
- **Use `session.exec()` for all queries**: Replaces deprecated `session.execute()` + `.scalars()`. Returns `ScalarResult` — use `.first()`, `.one()`, `.all()` on the awaited result. For raw SQL: `session.exec(text(...))`. Always use `sqlmodel.select` (not `sqlalchemy.select`) to get model instances instead of `Row` objects.
- **Crypto helpers**: `get_decrypted()` and `get_masked()` in `core/crypto.py` — use directly instead of wrapper functions.
- **Embeddings**: `OpenAIEmbeddings(check_embedding_ctx_length=False)` skips tokenization and sends raw text to the API. Works for all OpenAI-compatible providers (openai_compatible, openrouter, local_llama). Google uses `GoogleGenerativeAIEmbeddings` which sends raw text natively.
- Graph operations in `repositories/graph.py` use AGE Cypher queries (collection-scoped)
- Entity/Event CRUD in `repositories/entities.py` and `repositories/events.py`
- Span annotations fetched via `repositories/spans.py` — `list_annotations_for_document()` and `list_annotations_for_document_part()` join spans with entities/events
- Span model has `entity_id` and `event_id` nullable FKs — set when creating entities/events from spans. Also has `relation_info` JSONB for relation span metadata.
- Graph edges: `MENTIONS` (Document→Entity), `OCCURS_IN` (Event→Document), `INVOLVES` (Event→Entity), `HAS_SPAN` (Event→Document with offset metadata), `ALIAS_OF` (Entity→Entity, nickname→main), plus user-created relation edges (any label matching `^[A-Z_][A-Z0-9_]*$`)
- `metadata` column on `Collection` is stored as `metadata_` in SQLModel (SQLAlchemy reserved word). A `field_validator` in `CollectionRead` handles the alias.
- `entity_type_colors`, `relation_type_colors` columns on `Collection` store JSONB maps of type→hex color for annotation highlighting. `entity_border_color`, `event_border_color`, `relation_border_color` store global border overrides.
<!-- TODO: N+1 issue? -->
- Async SQLAlchemy can't lazy-load relationships — use `selectinload()` (e.g., `selectinload(Document.parts)`) when fetching documents with parts.
- API key encryption uses Fernet (`core/crypto.py`): `encrypt_api_key()`, `decrypt_api_key()`, `mask_api_key()`.
- `ENCRYPTION_KEY` env var is required — configured in Docker Compose and `env.example`.
- **AGE node metadata**: Entity/Event nodes store `label` and `type` properties; Document/Collection nodes store `title` properties. `ensure_entity_node`, `ensure_event_node`, `ensure_document_node`, `ensure_collection_node` in `repositories/graph.py` accept and persist these. A single `fetch_graph` function handles both filtered and unfiltered queries: fetches all AGE nodes to build an `age_to_rel_id` mapping, converts edge endpoints, filters by type-specific scoped ID sets from the relational DB. Node IDs are prefixed by type (e.g., `Entity-3`, `Event-3`) to avoid collisions between entity/event/document sequences. `exec_cypher` must call `.all()` to consume results — AGE writes silently fail otherwise.
- **Entity follow-up (agentic)**: `POST /collections/{id}/extract/entity-follow-up` takes `{ document_part_id, event_ids: [...] }` (batch) and returns `EntityFollowUpBatchResponse` with `total_entities_found` + per-event `results[]` (each with `entities_found`, `entities[]` of `{label, type, role, start_offset, end_offset, is_new}`, and `error` on failure). `run_entity_follow_up` → `_run_single_event_follow_up` sends ±200 chars around each event's span to the LLM (`with_structured_output`), dedupes entities by exact label within the collection (reuses existing, `is_new: false`), creates new ones via `create_entity_from_span`, and links via `create_event_involves`.
- **INVOLVES is returned by `/links/collections/{id}`** — it was removed from `_STRUCTURAL_EDGES` so the FE can compute which events have entities (`link.from_type === "Event"`). **ID-collision fix in `fetch_relations_for_collection`**: edge endpoint types/labels are resolved via `age_to_type` (AGE internal id → node label), not relational ID with Entity-first lookup — Entity #N and Event #N share the relational ID sequence, which previously made every endpoint resolve as `"Entity"` (so INVOLVES never matched `from_type === "Event"`).
- **Involved entities on events**: `involved_entity_ids` accepted by `EventFromSpanCreate`/`EventUpdate`; `update_event` diffs current vs new INVOLVES edges (create via `create_event_involves`, remove via `delete_event_involves`). `get_involved_entity_ids_for_event` reads them. Annotation endpoints (`spans.py`, `annotations.py`) set `involved_entity_ids` on the event `AnnotationNode`.
- **Offset computation**: `_compute_offsets` returns `(results, skipped)` — unlocatable labels are skipped instead of creating spans with `start_offset=0`. Uses `_find_label_in_body` (context sliding-window LCS) + `_fold_confusables` (Romanian `ţ/ş/ã`). Streaming repairs LLM JSON via `_repair_json_text`/`_fix_unescaped_quotes`.
- **Commit strategy**: `create_entity_from_span`/`create_event_from_span` `flush()` (not `commit()`); callers commit (endpoints, `save_extraction_results`). `save_extraction_results` auto-creates missing entity/event nodes for relation endpoints and returns `entities_skipped_labels`/`events_skipped_labels`. Use `from sqlmodel import select` (not `sqlalchemy`) in services.
- **Document-scoped graph filtering**: `fetch_graph` with a `document_id` also pulls in events via `OCCURS_IN` and their connected entities so the filtered graph includes relevant event/entity nodes.
- **Cypher executor**: `POST /graph/cypher` (`endpoints/graph.py`) accepts `CypherQueryRequest { query, params }`, returns `CypherQueryResponse { graph: GraphExportModel | None, rows: list }`. `run_cypher_query` in `repositories/graph.py` executes the query, `normalize()`s each row via `parse_agtype()` — a recursive AGTYPE string parser in `repositories/age.py` handling nested `::vertex`/`::edge`/`::path` suffixes inside maps/paths/arrays — then splits results: rows containing graph entities/edges → `graph` (via `collect_graph`), everything else → `rows`. **AGE constraints**: only single-column results supported (multi-column errors with "return row and column definition list do not match"); `count(*)` fails — use `RETURN count(n)`; `r.label` reads a property, not the edge type — use `type(r)`; labels via `UNWIND labels(n)`. `EdgeModel.id` is a string (AGE internal IDs exceed JS safe integer range).

## Migrations

- Alembic date-based revision IDs: format `YYYYMMDD_NNNN`.
- Autogenerate can't handle custom types (e.g., pgvector `Vector`) — complex migrations need manual writing.
- After `bulk_insert` with explicit IDs, always add `SELECT setval(...)` to reset sequences.

## Known Issues / TODOs

- **NEVER delete TODO comments**: TODOs are intentional markers for future work. Always preserve them when editing files.
