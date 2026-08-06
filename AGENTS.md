# Eliceus - Agent Instructions

## Project Overview

Eliceus is a **knowledge graph annotation tool**. Users organize documents into collections, select text spans, create entities/events from those spans, link them together, and visualize the resulting graph. Collections hold AI provider configuration (multi-provider BYOK with encrypted key storage).

## Architecture

### Frontend (`fe/`)
- **React 19** + TypeScript + Vite 8
- **UI**: shadcn/ui (Radix UI primitives), Tailwind CSS 3.4, CVA, Lucide React
- **Forms**: react-hook-form + @hookform/resolvers + zod for validation
- **Notifications**: Sonner toasts
- **State**: TanStack React Query 5 for server state; raw `fetch` for SSE streaming (chat, extraction)
- **Graph**: @xyflow/react (React Flow) + d3-force (force-directed layout)
- **Fonts**: Geist Variable
- **Linting**: ESLint 9 + typescript-eslint

### Backend (`be/`)
- **Python 3.12+** with FastAPI 0.116.1
- **ORM**: SQLModel 0.0.24 / SQLAlchemy 2.0, asyncpg for async PostgreSQL
- **Migrations**: Alembic
- **Graph**: Apache AGE (Cypher queries) for graph storage
- **AI Providers**: Multi-provider LLM support (OpenAI-compatible, OpenRouter, Anthropic, Google Gemini, local llama.cpp)
- **Encryption**: Fernet (cryptography library) for API key storage
- **Package manager**: Poetry
- **Testing**: pytest + pytest-asyncio + httpx

## Project Structure

```
eliceus/
├── fe/                          # Frontend (React SPA)
│   ├── src/
│   │   ├── main.tsx             # Entry point
│   │   ├── App.tsx              # Renders <Dashboard />
│   │   ├── api/
│   │   │   ├── client.ts        # HTTP client
│   │   │   ├── config.ts        # API config
│   │   │   ├── errors.ts        # Error handling
│   │   │   └── knowledge.ts     # API hooks (TanStack Query + embedding status hooks)
│   │   ├── components/
│   │   │   ├── ui/              # shadcn/ui primitives
│   │   │   │   ├── badge.tsx         # CVA-based badge with asChild support
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── collapsible.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── empty-state.tsx
│   │   │   │   ├── error-banner.tsx
│   │   │   │   ├── field.tsx        # shadcn v4 Field components (Field, FieldGroup, FieldLabel, FieldDescription, FieldError)
│   │   │   │   ├── form-field.tsx  # Layout helpers (FormField, FormGrid)
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── legend-badge.tsx
│   │   │   │   ├── popover.tsx       # Click-to-open panels for span annotations
│   │   │   │   ├── select.tsx
│   │   │   │   ├── separator.tsx
│   │   │   │   ├── sonner.tsx
│   │   │   │   ├── tabs.tsx
│   │   │   │   ├── text-preview.tsx
│   │   │   │   ├── textarea.tsx
│   │   │   │   ├── tooltip.tsx
│   │   │   │   ├── section-header.tsx  # Uppercase tracking-wider muted text for section headings
│   │   │   │   └── section-divider.tsx # Border-top separator with configurable spacing
│   │   │   ├── dashboard/       # Domain components (each in its own folder)
│   │   │   │   ├── AIConfigPanel/
│   │   │   │   │   ├── AIConfigPanel.tsx  # react-hook-form + zod, Save button
│   │   │   │   │   └── constants.ts      # PROVIDER_PRESETS
│   │   │   │   ├── AIExtractionsPanel/
│   │   │   │   │   ├── AIExtractionsPanel.tsx
│   │   │   │   │   └── ResultsSection.tsx
│   │   │   │   ├── AnnotateView/
│   │   │   │   │   ├── AnnotateView.tsx
│   │   │   │   │   └── PanelHeader.tsx
│   │   │   │   ├── CollectionPanel/
│   │   │   │   │   ├── CollectionPanel.tsx
│   │   │   │   │   └── constants.ts
│   │   │   │   ├── DocumentUploadDialog/
│   │   │   │   │   └── DocumentUploadDialog.tsx
│   │   │   │   ├── DocumentViewer/
│   │   │   │   │   ├── constants.ts
│   │   │   │   │   └── DocumentViewer.tsx  # Part tabs, add-part button, SpanHighlight integration
│   │   │   │   ├── EntityDialog.tsx          # Single component, no folder needed
│   │   │   │   ├── EventDialog/
│   │   │   │   │   └── EventDialog.tsx       # Involved-entities multi-select chips (replaces from/to entity selects)
│   │   │   │   ├── LinkDialog/
│   │   │   │   │   └── LinkDialog.tsx
│   │   │   │   ├── PromptConfigPanel/
│   │   │   │   │   ├── PromptConfigPanel.tsx  # react-hook-form + zod, Save button
│   │   │   │   │   └── TokenBadge.tsx
│   │   │   │   ├── SelectionMenu/
│   │   │   │   │   ├── constants.ts
│   │   │   │   │   └── SelectionMenu.tsx
│   │   │   │   ├── SpanHighlight/        # Entity/event/relation annotation highlighting in document text
│   │   │   │   │   ├── SpanHighlight.tsx  # Renders annotated text with colored spans
│   │   │   │   │   ├── EntityMark.tsx     # Solid-border <mark> with click Popover (EntityHoverPanel)
│   │   │   │   │   ├── EventMark.tsx      # Dashed-border <mark> with click Popover (EventHoverPanel)
│   │   │   │   │   ├── RelationMark.tsx   # Thick-underline <mark> with click Popover (RelationHoverPanel)
│   │   │   │   │   ├── EntityHoverPanel.tsx     # Entity detail popover (label, type, aliases, edit)
│   │   │   │   │   ├── EventHoverPanel.tsx      # Event detail popover (label, type, edit)
│   │   │   │   │   ├── RelationHoverPanel.tsx   # Relation detail popover (source→target, type badge)
│   │   │   │   │   ├── OverlapMark.tsx     # Gradient-blended overlap for multiple annotations at same offset
│   │   │   │   │   ├── AnnotatedSpan.tsx   # Grid-stacked overlay for multi-type annotation overlaps
│   │   │   │   │   ├── EntityPanelSections/  # Alias, edit, event listings for entity popover
│   │   │   │   │   ├── EventPanelSections/   # EditEventSection: involved-entity badges + manage list
│   │   │   │   │   ├── constants.ts       # BG opacity values for entity/event/relation/overlap
│   │   │   │   │   └── utils.ts           # resolveSegments() three-pass boundary-based text→segment splitting
│   │   │   │   ├── UXConfigPanel/
│   │   │   │   │   └── UXConfigPanel.tsx  # Auto-saved entity/event type color pickers, auto-compute on mount
│   │   │   │   └── SidebarPanel/
│   │   │   │       ├── constants.ts
│   │   │   │       ├── ItemCard.tsx
│   │   │   │       ├── Section.tsx
│   │   │   │       └── SidebarPanel.tsx    # Select dropdown for view switching; events-without-entities banner + per-event involved-entity manager
│   │   │   ├── GraphDetailPanel/
│   │   │   │   │   ├── GraphDetailPanel.tsx  # Right-side slide-out overlay panel for graph node details
│   │   │   │   │   └── constants.ts          # NODE_TYPE_CONFIG
│   │   │   │   ├── CypherQueryPanel/
│   │   │   │   │   ├── CypherQueryPanel.tsx  # Cypher runner (textarea, history, results) + examples column
│   │   │   │   │   └── constants.ts          # CYPHER_EXAMPLES (with descriptions), doc URLs, history key
│   │   │   │   ├── GraphOverviewPanel/
│   │   │   │   │   └── GraphOverviewPanel.tsx  # Entity/event/relation type counts with per-type search filter
│   │   │   │   ├── ChatWidget/
│   │   │   │   │   └── ChatWidget.tsx        # Floating chat bubble with SSE streaming
│   │   │   │   └── SemanticView/
│   │   │   │       ├── CollectionEmptyState.tsx  # Empty state with collection selector
│   │   │   │       ├── EmbeddingConfigDialog.tsx # Dialog for embedding model config
│   │   │   │       ├── SemanticView.tsx          # Semantic search + embeddings panel
│   │   │   │       └── DocumentEmbeddingList/    # Document embedding management
│   │   │   │           ├── constants.ts          # Scope type
│   │   │   │           ├── DocRow.tsx            # Document row with embed button
│   │   │   │           ├── DocumentEmbeddingList.tsx  # Main component
│   │   │   │           ├── DocumentSelect.tsx    # Reusable document dropdown
│   │   │   │           └── PartRow.tsx           # Part row with checkbox/error icon
│   │   │   └── GraphView.tsx    # React Flow + d3-force; canvas left, Cypher panel + overview sidebar right
│   │   ├── lib/
│   │   │   ├── colors.ts        # getEntityTypeColor(), getEventTypeColor(), getRelationTypeColor(), generateColorForType(), resolveTypeColor(), curated COLOR_PALETTE (25 colors)
│   │   │   └── constants.ts     # Shared constants (TEXT_XS, TEXT_XS_MUTED, etc.)
│   │   ├── hooks/
│   │   │   ├── useAIExtraction.ts  # AI extraction state + LLM calls
│   │   │   ├── useExtractionStream.ts  # SSE streaming extraction
│   │   │   ├── useChat.ts          # Chat SSE streaming hook
│   │   │   └── useSelection.ts     # Text selection hook
│   │   ├── pages/Dashboard.tsx  # Main page orchestrator
│   │   ├── types/
│   │   │   ├── ai.ts            # ExtractionResult, ExtractionSaveSummary, ChatMessage, UseChatOptions
│   │   │   ├── annotation.ts     # Annotation, AnnotationNode, AliasInfo (span+entity/event + alias metadata)
│   │   │   ├── collection.ts    # Collection, AIProvider, Create/UpdateCollectionPayload (includes entity_type_colors)
│   │   │   ├── common.ts        # FromSpanSelection, SIDEBAR_ITEM_TYPES, SidebarItemType, SidebarNavigationHandler
│   │   │   ├── document.ts     # Document, DocumentWithParts
│   │   │   ├── document_part.ts # DocumentPart, Create/UpdateDocumentPartPayload
│   │   │   ├── graph.ts         # GraphNode, GraphEdge, GraphExport, GraphNodeData, CypherQueryRequest, CypherQueryResponse
│   │   │   ├── index.ts         # Barrel export
│   │   │   ├── link.ts
│   │   │   └── span.ts
│   │   └── components/graphLayout.ts  # computeForceLayout() d3-force force-directed layout + STRUCTURAL_EDGES
│   └── ...
├── be/                          # Backend (FastAPI)
│   ├── app/
│   │   ├── main.py              # FastAPI app entry + lifespan
│   │   ├── api/
│   │   │   ├── deps.py          # Dependency injection (get_collection_or_404, get_document_or_404, get_document_part_or_404, get_entity_or_404, get_event_or_404, get_span_or_404, get_collection_for_document_part_or_404)
│   │   │   └── v1/
│   │   │       ├── api.py       # Router assembly
│   │   │   └── endpoints/
│   │   │       ├── annotations.py   # Annotation listing (per document or per part)
│   │   │       ├── collections.py    # Collection CRUD + extract + nested resources
│   │   │       ├── document_parts.py # DocumentPart CRUD
│   │   │       ├── documents.py     # Collection-scoped document CRUD + upload
│   │   │       ├── entities.py     # Entity CRUD + alias management (create from span, get, update, delete, alias ops)
│   │   │       ├── events.py       # Event CRUD (create from span, get, update, delete)
│   │   │       ├── links.py        # Link creation (graph edges)
│   │   │       ├── spans.py        # Span creation + update (PATCH)
│   │   │       └── graph.py       # Graph export + Cypher executor (GET /graph, POST /graph/cypher)
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings (includes ENCRYPTION_KEY)
│   │   │   └── crypto.py        # Fernet encrypt/decrypt/mask utilities
│   │   ├── db/db.py             # Engine, session, connection
│   │   ├── models/
│   │   │   ├── collection.py    # Collection model with AI config fields + entity_type_colors
│   │   │   ├── document.py     # Document model (collection_id FK, no body)
│   │   │   ├── document_part.py # DocumentPart model (position, body)
│   │   │   ├── span.py         # Span model (document_part_id FK, entity_id FK, event_id FK)
│   │   │   ├── entity.py
│   │   │   ├── event.py
│   │   │   └── types.py
│   │   ├── repositories/
│   │   │   ├── collections.py   # Collection queries
│   │   │   ├── document_parts.py # DocumentPart queries
│   │   │   ├── documents.py    # Document queries (eager-load parts)
│   │   │   ├── embeddings.py   # Embedding status + generation queries
│   │   │   ├── entities.py     # Entity CRUD queries (get, update, delete)
│   │   │   ├── events.py       # Event CRUD queries (get, update, delete)
│   │   │   ├── spans.py        # Span queries (document_part_id), annotations, update, get
│   │   │   ├── graph.py        # AGE Cypher graph ops; run_cypher_query + INVOLVES helpers, fetch_relations/fetch_graph
│   │   │   └── age.py          # parse_agtype() recursive AGTYPE string parser for Cypher results
│   │   ├── schemas/
│   │   │   ├── annotation.py    # AnnotationRead, AnnotationNode (span+entity/event)
│   │   │   ├── common.py        # Mixin base classes (KnowledgeNodeCreate, TimestampedRead)
│   │   │   ├── collection.py   # CollectionCreate/Update/Read (includes entity_type_colors)
│   │   │   ├── document_part.py # DocumentPartCreate/Update/Read
│   │   │   ├── document.py     # DocumentReadWithParts
│   │   │   ├── ai.py           # ExtractionRequest/Response, SaveExtractionRequest/Response (events_skipped), entity follow-up schemas
│   │   │   ├── embedding.py    # EmbeddingStatus, EmbeddingGenerationResult
│   │   │   ├── span.py         # SpanCreate, SpanRead, SpanUpdate
│   │   │   ├── entity.py       # EntityFromSpanCreate, EntityRead, EntityUpdate
│   │   │   ├── event.py        # EventFromSpanCreate, EventRead, EventUpdate
│   │   │   ├── links.py
│   │   │   ├── graph.py
│   │   │   └── __init__.py
│   │   └── services/
│   │       ├── knowledge.py     # Business logic orchestration
│   │       └── ai/             # Multi-provider LLM support
│   │           ├── __init__.py # Provider factory
│   │           ├── base.py     # Abstract BaseLLMProvider
│   │           ├── collection_retriever.py  # pgvector-based retrieval for RAG/semantic search
│   │           ├── embedding_provider.py    # Embedding model provider (OpenAI, Google, etc.)
│   │           ├── openai_compat.py
│   │           ├── openrouter.py
│   │           ├── anthropic.py
│   │           ├── google.py
│   │           └── local_llama.py
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_api_validation.py
│   └── deploy/                  # Docker, startup scripts
├── docker-compose.yml           # Full stack (dev)
├── docker-compose.override.yml  # Dev overrides (hot-reload)
├── docker-compose.prod.yml      # Production config
├── docker-compose.local.yml     # DB only (local dev)
└── env.example                  # Environment template
```

## Conventions

### Frontend
- No barrel exports for components — use explicit file path imports
- Types have a barrel export at `types/index.ts`
- UI primitives live in `components/ui/`, domain components in `components/dashboard/`
- All API hooks are in `api/knowledge.ts`
- **`cn()` / `twMerge()`**: This project uses `twMerge` from `tailwind-merge` directly (not a `cn()` utility). shadcn-generated components may reference `@/lib/utils` but the project convention is `twMerge` imported directly.
- **SpanHighlight**: The `SpanHighlight` component renders annotated text by splitting the document body into segments (plain text, entity annotations, event annotations, relation annotations, overlap zones). Uses `resolveSegments()` in `utils.ts` which does three independent passes over all annotation boundary points — entity spans, event spans, and relation spans each contribute their own boundaries, so overlapping spans of different types are never collapsed into a single type. Each entity span is wrapped in `<EntityMark>` which uses a Radix Popover to show entity details on click, including alias/coreference info, properties editing, and span offset editing. Event spans use dashed underline styling. Relation spans use thick underline styling with a popover showing source→target labels, relation type badge, and span text. Overlapping annotations (2+ types at same position) use `<AnnotatedSpan>` with CSS `inline-grid` stacked layers — a single text layer with decoration spans for backgrounds/borders. Color logic lives in `lib/colors.ts` and `SpanHighlight/constants.ts`.
- **Relation spans**: When creating a relation through the text selection menu, a `Span` record is created with `relation_info` JSONB containing `{from_id, from_type, to_id, to_type, relation}`. These spans appear in the document text with a distinct thick underline style and their own clickable popover (`RelationHoverPanel`). The `relation_info` field on `Span` model stores graph edge metadata alongside the text anchor. Relation spans can overlap with entity/event spans; the sweep-line algorithm in `utils.ts` handles this by creating overlap segments when 2+ annotation types share the same text position.
- **Relation type colors**: `collection.relation_type_colors` (JSONB) stores per-collection colors for relation types (e.g., `{"RELATED": "#a855f7", "PART_OF": "#06b6d4"}`). Defaults in `DEFAULT_RELATION_TYPE_COLORS` (in `lib/colors.ts`). `relation_border_color` sets a global override for relation span underline color. Relation type colors appear in the sidebar relation badges, the `RelationHoverPanel` popover, and the `RelationMark` underline styling. UX config panel includes Relation Type Colors section with color pickers and per-type reset buttons, plus a global relation border color input. Relation types are auto-derived from the `links` array passed to `UXConfigPanel`.
- **Color auto-assignment**: `UXConfigPanel` computes missing colors on mount using `generateColorForType()` (deterministic hash from curated 25-color palette in `lib/colors.ts`). Priority: existing custom → hardcoded default → auto-generated. Colors are auto-saved immediately via `onUpdate`. The `key={collection.id}` pattern forces clean re-mount on collection change. Types are derived from both `collection.entity_types`/`event_types` AND actual entity/event types in the database, so manually created types like "Meeting" always appear.
- **Auto-type registration**: Creating or updating an entity/event automatically adds its type to the collection's `entity_types`/`event_types` arrays (backend: `knowledge._ensure_type_on_collection`). This keeps the collection's type lists in sync with actual usage.
- **Annotations API**: `GET /annotations/documents/{id}` and `/annotations/document-parts/{id}` return span data joined with their associated entity/event via `entity_id`/`event_id` FKs on the Span model. The FE fetches these via `useDocumentAnnotationsQuery` and passes them down through `AnnotateView` → `DocumentViewer` → `SpanHighlight`.
- **Graph API filtering**: `GET /graph` accepts optional `collection_id` and `document_id` query params for server-side filtering. The FE `useGraphQuery` hook accepts `{ collection_id?, document_id? }` to scope the graph to a specific collection or document.
- **Chat RAG**: Chat uses a LangChain RAG chain with `CollectionRetriever` (`services/ai/collection_retriever.py`), a shared `BaseRetriever` that embeds queries and retrieves similar document parts via pgvector. The same retriever powers the semantic search endpoint. Chat RAG chain: `retriever | format_docs → prompt → model → StrOutputParser`, streamed via SSE. `top_k` controls retrieval count (default 5). Chat currently falls back to main AI config (`provider`, `model`, `api_key`) since dedicated chat config fields don't exist yet.
- **ChatWidget** (`components/dashboard/ChatWidget/ChatWidget.tsx`): Floating chat bubble (bottom-right) that expands into a card with message history and input. Uses `useChat` hook for SSE streaming. Supports collection/document/part scoping via Select dropdowns. Local scope state initializes from props but stays independent — user's chat scope selection won't be overridden when navigating the main view.
- **SemanticView** (`components/dashboard/SemanticView/`): Semantic search + embeddings management. `CollectionEmptyState` extracted for no-collection state. `DocumentEmbeddingList` folder contains sub-components (`DocRow`, `PartRow`, `DocumentSelect`, `EmptyState` from `components/ui/`). Uses `EmbeddingConfigDialog` for model config.
- **Embedding error handling**: Failed embeddings store error message in `embedding_error` on `DocumentPart`. UI shows "Errors" scope to display and retry failed parts. `AlertCircle` icon marks errored parts.
- **Event involved-entity management**: Events track involved entities via `involved_entity_ids` (INVOLVES edges). `EventDialog` uses multi-select chips (replaced the old from/to entity selects); the event popover's `EditEventSection` shows involved-entity badges plus an "Entities" toggle to add/remove; the sidebar's Events section has a `+` button per event opening an inline "Involved Entities" manager. All of these save via `useUpdateEventMutation({ id, payload: { involved_entity_ids } })`.
- **Events-without-entities banner**: The sidebar builds `eventsWithEntity` from annotations AND `links` where `relation === "INVOLVES" && from_type === "Event"`. Events with no linked entity show an amber `AlertCircle` tooltip and (when follow-up is wired up) a banner with "Fix all" (batch) and "Find entities" (single) buttons. Buttons show a `Loader2` spinner while running. **Important**: derive `findingEntitiesEventId` from the mutation's `isPending` — TanStack keeps `variables` set after the mutation settles, which would leave the buttons disabled showing `...` forever.
- **Entity follow-up debug panel**: `Dashboard` keeps `followUpDebug` state (`{ results: [{ eventLabel, entities_found, entities }] }`), rendered in the sidebar's Events section as a dismissible "Find Entities (N events)" box listing each found entity with type/role and a ✓ when it already existed (`is_new === false`). Handlers: `handleFindEntities` (single event) and `handleFindEntitiesBatch` (`Array<{ eventId, partId }>`).
- **SSE streaming**: Chat and extraction use raw `fetch` with `ReadableStream` for SSE, not TanStack Query. TanStack Query is for cacheable server state; streaming responses are ephemeral conversation state with incremental updates.
- **GraphView**: React Flow visualization with collection/document filtering (Select dropdowns), node labels matching sidebar format (`#id label`), click-to-select nodes with fade effect on non-connected nodes/edges (opacity 0.15). Layout: canvas left (`min-h-0 flex-1`), fixed 600px right sidebar — `CypherQueryPanel` (top, wrapped in `flex min-h-0 flex-1 flex-col`) with `GraphOverviewPanel` below (`max-h-[45%] overflow-y-auto border-t`). `GraphDetailPanel` is a slide-out overlay (`absolute inset-y-0 right-0 z-20`). Filter controls toggled via a Filter button. Uses `useGraphQuery` with optional `collection_id`/`document_id` params. Nodes have type-prefixed IDs (`Entity-3`, `Event-3`) to avoid collisions. User-created relation edges are colored by relation type via `getRelationTypeColor()` with thicker strokes and labels; structural edges (`MENTIONS`, `INVOLVES`, etc.) are dimmed gray with thinner strokes and no labels. Composite edge IDs (`${source}-${type}-${target}`) dedupe parallel edges. Backend uses a single `fetch_graph` function that fetches all AGE nodes, builds an age→relational ID mapping, converts edge endpoints, and filters by type-specific scoped ID sets from the relational DB. Layout via `computeForceLayout()` (d3-force in `graphLayout.ts`); `STRUCTURAL_EDGES` used to dim structural edges.
- **CypherQueryPanel** (`components/dashboard/CypherQueryPanel/`): Cypher runner + examples in a 2-column grid `grid-cols-[minmax(0,1fr)_250px]`. Runner: textarea, Run button, Ctrl/Cmd+Enter to submit, localStorage history chips (`CYPHER_HISTORY_STORAGE_KEY`, max `CYPHER_HISTORY_MAX = 10`), clear button. Examples: `CYPHER_EXAMPLES` in `constants.ts` is `Array<{ query, description }>`; buttons show full query text (`.break-words`, no truncation). `onGraphResult` prop lifts the result `GraphExportModel` up to GraphView, which renders it on the canvas with a "Cypher results · N nodes · M edges" banner and "Back to graph" button (`cypherGraph` state; renders `cypherGraph ?? graphQuery.data`). Non-graph results render inline as JSON rows. Doc links: `CYPHER_DOCS_URL` (Neo4j manual), `AGE_DOCS_URL` (AGE manual). Grid overflow pitfall: fixed `minmax(0,1fr)` tracks and `min-w-0` on grid/flex children (`min-w-0 truncate` on edge-label spans) — without it, long Cypher strings blow out the layout width.
- **GraphOverviewPanel** (`components/dashboard/GraphOverviewPanel/GraphOverviewPanel.tsx`): Right-sidebar stats panel showing counts per entity type, event type (from `node.properties.type`), and relationship type (edge labels), color dots via `getEntityTypeColor()`/`getEventTypeColor()`/`getRelationTypeColor()`. "Filter types…" Input filters all three groups case-insensitively; shows "No types match" empty state. **Pitfall**: don't wrap filtered arrays in `useMemo` with an inline `filterTypes` predicate — React Compiler errors with "Existing memoization could not be preserved". Use plain computed variables.
- **GraphDetailPanel**: Right-side slide-out overlay panel showing node type badge (color-coded), display text, type badge, properties list, connected nodes list (clickable to navigate), and action buttons (Edit/Delete).
- **Forms**: Use `react-hook-form` + `zod` + `@hookform/resolvers/zod` for all form state and validation. Use `Controller` from react-hook-form for controlled inputs. Use `Field`/`FieldGroup`/`FieldLabel`/`FieldDescription`/`FieldError` from `components/ui/field` for form field layout. Never trigger mutations on blur or change — always use a Save/Submit button.
- **Constants organization**: Move constants to their own files. Component-specific constants go in a `constants.ts` file in the component's directory. Shared constants used across multiple components go in `src/lib/constants.ts`.
- **Component organization**: Any file in the dashboard folder that includes multiple components should be split up as follows: create a folder with the name of the main component and inside add a file for each component. For example: `SidebarPanel` would be the folder name, and `ItemCard.tsx` and `Section.tsx` would be files, as well as `SidebarPanel.tsx`.
- **Reusable container components**: When a pattern of `<div>` with repeated Tailwind classes emerges (e.g., cards, form grids, empty states), extract it into a reusable component in `components/ui/`. Prefer `<Card>`, `<FormField>`, `<FormGrid>`, `<TextPreview>`, `<EmptyState>`, `<ErrorBanner>`, and `<LegendBadge>` over raw divs with Tailwind class strings. Custom React components for layout containers are encouraged over inline "Tailwind vomit".
<!-- TODO: I do not like this replacement stuff. Why not use only one version?-->
- **Reusable field components**: Use `<Field>`, `<FieldGroup>`, `<FieldLabel>`, `<FieldDescription>`, `<FieldError>` from `components/ui/field` for form fields. These replace `<FormField>` from `form-field.tsx` in new code. `<FormField>` and `<FormGrid>` (layout helpers) remain in `form-field.tsx` for backward compatibility.
<!-- TODO: This is weird. Why use incompatible libraries? Get rid of legacy code. -->
- **Notifications**: Use `toast` from `sonner` for all user-facing success/error feedback. Keep `console.error` for debugging. Do not use status bar text for errors.
- **Collapsible flex-grow pattern**: When building collapsible sections where open sections should expand to fill freed space, use `flex min-h-0 flex-col` on the Collapsible wrapper with conditional `flex-1` (open) or `flex-[0_0_auto]` (closed). The parent container must be `flex min-h-0 flex-col overflow-hidden`.
- **ESLint `react-hooks/set-state-in-effect` rule** (`eslint-plugin-react-hooks` v7+): Catches all `setState` calls directly in effect bodies. Calls inside nested callbacks (event handlers, rAF) pass lint fine. For components that inherently require DOM measurement → state update (e.g. `SelectionMenu`), use a block `/* eslint-disable react-hooks/set-state-in-effect */` around the specific effects with a comment explaining why.
<!-- TODO: This is weird. Why use incompatible libraries? -->
- **ESLint `react-hooks/incompatible-library` warning**: React Hook Form's `watch()` and `useForm()` APIs trigger this warning. It is expected and does not indicate a bug — only a React Compiler compatibility note.

### Backend
- Layered architecture: endpoints → services → repositories → models
- All endpoints in `app/api/v1/endpoints/`, router assembled in `api.py`
- Repositories use Apache AGE Cypher for graph operations (`repositories/age.py`)
- SQLModel for relational data, Cypher for graph data
- Async throughout — use `async def` for all route handlers
- **Use `session.exec()` for all queries**: Replaces deprecated `session.execute()` + `.scalars()`. Returns `ScalarResult` — use `.first()`, `.one()`, `.all()` on the awaited result. For raw SQL: `session.exec(text(...))`. Always use `sqlmodel.select` (not `sqlalchemy.select`) to get model instances instead of `Row` objects.
- API keys encrypted with Fernet (`core/crypto.py`), stored in Collection model
- **Crypto helpers**: `get_decrypted()` and `get_masked()` in `core/crypto.py` — use directly instead of wrapper functions.
- AI providers: factory pattern in `services/ai/__init__.py`, each provider extends `BaseLLMProvider`
- **Embeddings**: `OpenAIEmbeddings(check_embedding_ctx_length=False)` skips tokenization and sends raw text to the API. Works for all OpenAI-compatible providers (openai_compatible, openrouter, local_llama). Google uses `GoogleGenerativeAIEmbeddings` which sends raw text natively.
- `metadata` column on `Collection` is stored as `metadata_` in SQLModel (reserved by SQLAlchemy)
- **AGE node metadata**: Entity/Event nodes store `label` and `type` properties; Document/Collection nodes store `title` properties. Updated `ensure_entity_node`, `ensure_event_node`, `ensure_document_node`, `ensure_collection_node` in `repositories/graph.py` to accept and persist these. Graph fetch reads display text from AGE properties first, falling back to relational SQL lookup. A single `fetch_graph` function handles both filtered and unfiltered graph queries: fetches all AGE nodes to build an age→relational ID mapping, converts edge endpoints through the map, and filters by type-specific scoped ID sets (`scoped_entity_ids`, `scoped_event_ids`, etc.) from the relational DB. Node IDs are prefixed by type to avoid collisions (e.g., `Entity-3`, `Event-3`). `exec_cypher` must consume results via `.all()` — without this, AGE writes silently fail (Cypher function executes but result cursor is never consumed).
- **Entity follow-up (agentic)**: `POST /collections/{id}/extract/entity-follow-up` accepts `{ document_part_id, event_ids: [...] }` (batch) and returns `EntityFollowUpBatchResponse` (`total_entities_found` + per-event `results[]`). `knowledge.run_entity_follow_up` → `_run_single_event_follow_up`: takes ±200 chars around each event's span, asks the LLM for involved entities via `with_structured_output(FollowUpEntitySchema)`, dedupes by exact label within the collection (reuses the existing entity, marking `is_new: false`), creates new entities via `create_entity_from_span`, and links them with `create_event_involves`. Each result carries `error` on failure instead of raising.
- **INVOLVES is not a structural edge for `/links`**: `INVOLVES` was removed from `_STRUCTURAL_EDGES`, so `GET /links/collections/{id}` returns event→entity INVOLVES edges (the FE uses `from_type === "Event"` to compute which events have entities). **ID-collision fix**: `fetch_relations_for_collection` resolves edge endpoint types/labels via `age_to_type` (AGE internal id → node label) rather than relational ID with Entity-first lookup — Entity #N and Event #N share the same relational ID sequence, which previously made every endpoint resolve as `"Entity"`.
- **Involved entities on events**: `EventFromSpanCreate`/`EventUpdate` accept `involved_entity_ids`; `update_event` diffs current vs new INVOLVES edges (creates missing, deletes removed via `delete_event_involves`). `graph.get_involved_entity_ids_for_event` reads them. Annotation endpoints (`spans.py`, `annotations.py`) populate `involved_entity_ids` on the event `AnnotationNode` so FE popovers can render entity badges.
- **Offset computation**: `_compute_offsets` now returns `(results, skipped)` — labels that can't be located in the body are reported as skipped instead of creating bogus spans with `start_offset=0`. Uses `_find_label_in_body` (context sliding-window LCS via `_find_context_window`) plus `_fold_confusables` (folds Romanian `ţ/ş/ã` variants). Streaming extraction repairs malformed LLM JSON via `_repair_json_text`/`_fix_unescaped_quotes`.
- **Commit strategy**: `create_entity_from_span`/`create_event_from_span` use `flush()` instead of `commit()`; callers own the commit (e.g., `save_extraction_results` commits once at the end; entity/event endpoints commit after creation). `save_extraction_results` auto-creates missing entity/event nodes for relation endpoints so relations can be saved, and returns `entities_skipped_labels`/`events_skipped_labels`. Use `from sqlmodel import select` (not `sqlalchemy`) in services.
- **Document-scoped graph filtering**: `fetch_graph` with a `document_id` also pulls in events via `OCCURS_IN` edges and their connected entities, so a document-filtered graph includes the relevant event/entity nodes.
- **Cypher executor**: `POST /graph/cypher` (`endpoints/graph.py`) accepts `CypherQueryRequest { query, params }` and returns `CypherQueryResponse { graph: GraphExportModel | None, rows: list }`. `repositories/graph.py` `run_cypher_query` executes the query, then `normalize()` each row via `parse_agtype()` (recursive AGTYPE string parser in `repositories/age.py` — handles nested `::vertex`/`::edge`/`::path` suffixes inside maps/paths/arrays) and splits results: rows containing graph entities/edges → `graph` (via `collect_graph`), everything else → `rows`. Errors return 400 `Cypher error: ...`. **AGE constraints**: only single-column results are supported (multiple returned columns error with "return row and column definition list do not match"); `count(*)` fails — use `RETURN count(n)`; `r.label` reads a property not the edge type — use `type(r)`; labels are accessed via `UNWIND labels(n)`. `EdgeModel.id` is a string (AGE internal IDs exceed JS safe integer range).

## Commands

### Frontend
```bash
cd fe
npm run dev        # Start dev server
npm run build      # Production build (tsc + vite)
npm run lint       # ESLint
npm run preview    # Preview production build
```

### Backend
```bash
cd be
poetry install     # Install dependencies
poetry run uvicorn app.main:app --reload  # Start dev server
poetry run pytest  # Run tests
```

## Important Notes

- **NEVER delete TODO comments**: TODO comments are intentional markers for future work. When editing files, always preserve them — never remove, overwrite, or "clean up" TODOs unless explicitly asked to.

- **No unused code**: This project has been cleaned of dead code. Do not re-introduce unused components, hooks, functions, or config fields.
- **DialogPortal** in `dialog.tsx` is intentionally not exported — it's used internally by `DialogContent`.
- **KnowledgeNodeCreate** and **TimestampedRead** in `be/app/schemas/common.py` are mixin base classes used by `KnowledgeNodeRead` → `EntityRead`/`EventRead`. Keep them.
- **No immediate mutations on form changes**: All collection config forms (AIConfigPanel, PromptConfigPanel) use react-hook-form with a Save button. Never trigger API mutations on blur/change — always batch and submit via form submit.
- **Alembic date-based revision IDs**: Format `YYYYMMDD_NNNN`. Autogenerate can't handle custom types (e.g., pgvector `Vector`) — complex migrations need manual writing. After `bulk_insert` with explicit IDs, always add `SELECT setval(...)` to reset sequences.
- **Async SQLAlchemy**: Can't lazy-load relationships — use `selectinload()` (e.g., `selectinload(Document.parts)`) when fetching documents with parts.
