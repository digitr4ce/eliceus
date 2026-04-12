# Eliceus - Agent Instructions

## Project Overview

Eliceus is a **knowledge graph annotation tool**. Users upload documents, select text spans, create entities/events from those spans, link them together, and visualize the resulting graph.

## Architecture

### Frontend (`fe/`)
- **React 19** + TypeScript + Vite 8
- **UI**: shadcn/ui (Radix UI primitives), Tailwind CSS 3.4, CVA, Lucide React
- **Notifications**: Sonner toasts
- **State**: TanStack React Query 5
- **Graph**: @xyflow/react (React Flow) + dagre (auto-layout)
- **Fonts**: Geist Variable
- **Linting**: ESLint 9 + typescript-eslint

### Backend (`be/`)
- **Python 3.12+** with FastAPI 0.116.1
- **ORM**: SQLModel 0.0.24 / SQLAlchemy 2.0, asyncpg for async PostgreSQL
- **Migrations**: Alembic (auto-generated with `file_template = %(year)d%(month).2d%(day).2d_%(rev)s_%(slug)s`, naming conventions configured in `env.py`)
- **Graph**: Apache AGE (Cypher queries) for graph storage
- **AI/ML**: Provider-agnostic ML framework (`app/ml/`) with `MLModelProvider` interface
  - **Providers**: `OpenAIAPIProvider` (ChatOpenAI wrapper), `LocalProvider` (llama-cpp-python for .gguf models)
  - **Registry**: `ModelRegistry` singleton for registering/loading local models by name
  - **Extraction**: LangGraph StateGraph workflow (moved to `ml/tasks/extraction.py`) using provider registry
  - **Exports**: 11 formats — JSON, CSV, Parquet, BIO/IOB2, JSONL, spaCy, GraphML, GraphSON, Cypher, Custom Jinja2
- **Crypto**: AES-GCM encryption for API keys at rest (`cryptography` library)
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
│   │   │   └── knowledge.ts     # API hooks (TanStack Query)
│   │   ├── components/
│   │   │   ├── ui/              # shadcn/ui primitives
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── collapsible.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── empty-state.tsx
│   │   │   │   ├── error-banner.tsx
│   │   │   │   ├── form-field.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── legend-badge.tsx
│   │   │   │   ├── select.tsx
│   │   │   │   ├── separator.tsx
│   │   │   │   ├── sonner.tsx
│   │   │   │   ├── tabs.tsx
│   │   │   │   ├── text-preview.tsx
│   │   │   │   ├── textarea.tsx
│   │   │   │   └── tooltip.tsx
│   │   │   ├── dashboard/       # Domain components (each in its own folder)
│   │   │   │   ├── AIConfigPanel/
│   │   │   │   │   └── AIConfigPanel.tsx  # Provider selector (auto/openai/local), model selection
│   │   │   │   ├── AIExtractionsPanel/
│   │   │   │   │   ├── AIExtractionsPanel.tsx
│   │   │   │   │   └── ResultsSection.tsx
│   │   │   │   ├── AnnotateView/
│   │   │   │   │   ├── AnnotateView.tsx
│   │   │   │   │   └── PanelHeader.tsx
│   │   │   │   ├── DocumentPanel/
│   │   │   │   │   └── DocumentPanel.tsx
│   │   │   │   ├── DocumentUploadDialog/
│   │   │   │   │   └── DocumentUploadDialog.tsx
│   │   │   │   ├── DocumentViewer/
│   │   │   │   │   ├── constants.ts
│   │   │   │   │   └── DocumentViewer.tsx
│   │   │   │   ├── EntityDialog.tsx          # Single component, no folder needed
│   │   │   │   ├── EventDialog/
│   │   │   │   │   └── EventDialog.tsx
│   │   │   │   ├── ExportDialog/
│   │   │   │   │   └── ExportDialog.tsx       # Format selector (11 formats + custom template)
│   │   │   │   ├── LinkDialog/
│   │   │   │   │   └── LinkDialog.tsx
│   │   │   │   ├── ModelRegistryPanel/
│   │   │   │   │   └── ModelRegistryPanel.tsx  # Register/load/unload local .gguf models
│   │   │   │   ├── PromptConfigPanel/
│   │   │   │   │   ├── PromptConfigPanel.tsx
│   │   │   │   │   └── TokenBadge.tsx
│   │   │   │   ├── SelectionMenu/
│   │   │   │   │   ├── constants.ts
│   │   │   │   │   └── SelectionMenu.tsx
│   │   │   │   └── SidebarPanel/
│   │   │   │       ├── constants.ts
│   │   │   │       ├── ItemCard.tsx
│   │   │   │       ├── Section.tsx
│   │   │   │       └── SidebarPanel.tsx
│   │   │   └── GraphView.tsx    # React Flow visualization
│   │   ├── lib/
│   │   │   ├── constants.ts     # Shared constants (TEXT_XS, TEXT_XS_MUTED, etc.)
│   │   │   └── utils.ts         # cn() utility
│   │   ├── hooks/
│   │   │   ├── useAIAnnotation.ts  # AI annotation state + BE API calls
│   │   │   └── useSelection.ts     # Text selection hook
│   │   ├── lib/                 # Utilities (see below)
│   │   ├── pages/Dashboard.tsx  # Main page orchestrator
│   │   ├── types/
│   │   │   ├── ai.ts            # AIConfigRead/Update, AIProvider, ModelRegistryEntry, ExportFormat, ExtractionResult
│   │   │   ├── common.ts
│   │   │   ├── document.ts
│   │   │   ├── graph.ts
│   │   │   ├── index.ts         # Barrel export
│   │   │   ├── link.ts
│   │   │   └── span.ts
│   │   └── components/graphLayout.ts  # Dagre auto-layout
│   └── ...
├── be/                          # Backend (FastAPI)
│   ├── app/
│   │   ├── main.py              # FastAPI app entry + lifespan (seeds model registry on startup)
│   │   ├── api/
│   │   │   ├── deps.py          # Dependency injection (get_document_or_404)
│   │   │   └── v1/
│   │   │       ├── api.py       # Router assembly
│   │   │       └── endpoints/
│   │   │           ├── ai_config.py    # Per-document AI config CRUD
│   │   │           ├── documents.py  # CRUD + upload + nested resources
│   │   │           ├── extraction.py   # AI extraction endpoint
│   │   │           ├── export.py       # Document annotation export
│   │   │           ├── models.py       # Model registry CRUD + load/unload
│   │   │           ├── spans.py      # Span creation
│   │   │           ├── entities.py   # Entity CRUD from spans
│   │   │           ├── events.py     # Event CRUD from spans
│   │   │           ├── links.py      # Link creation (graph edges)
│   │   │           └── graph.py      # Full graph export
│   │   ├── ai/                  # (legacy — extraction moved to ml/)
│   │   │   ├── __init__.py
│   │   │   ├── llm.py              # (deprecated — use ml/providers/)
│   │   │   └── workflow.py         # (deprecated — use ml/tasks/extraction.py)
│   │   ├── ml/                  # Provider-agnostic ML framework
│   │   │   ├── __init__.py
│   │   │   ├── base.py              # MLModelProvider abstract interface
│   │   │   ├── registry.py          # ModelRegistry singleton + build_provider_from_config()
│   │   │   ├── providers/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── openai_api.py    # OpenAI-compatible API provider
│   │   │   │   └── local.py         # llama-cpp-python .gguf provider
│   │   │   ├── tasks/
│   │   │   │   ├── __init__.py
│   │   │   │   └── extraction.py    # LangGraph extraction workflow (provider-agnostic)
│   │   │   └── exports/
│   │   │       ├── __init__.py
│   │   │       ├── base.py          # ExportStrategy interface
│   │   │       ├── structured.py    # JSON, CSV, Parquet
│   │   │       ├── training.py      # BIO/IOB2, JSONL, spaCy
│   │   │       ├── graph.py         # GraphML, GraphSON, Cypher
│   │   │       └── template.py      # Custom Jinja2 templates
│   │   ├── core/
│   │   │   ├── config.py       # Pydantic settings
│   │   │   └── crypto.py       # AES-GCM encrypt/decrypt
│   │   ├── db/db.py             # Engine, session, connection
│   │   ├── models/
│   │   │   ├── ai_config.py
│   │   │   ├── document.py
│   │   │   ├── span.py
│   │   │   ├── entity.py
│   │   │   ├── event.py
│   │   │   └── types.py
│   │   ├── repositories/
│   │   │   ├── ai_config.py     # AI config queries
│   │   │   ├── documents.py     # Relational document queries
│   │   │   ├── spans.py         # Relational span queries
│   │   │   ├── graph.py         # AGE Cypher graph operations
│   │   │   └── age.py           # (legacy/alias)
│   │   ├── schemas/
│   │   │   ├── common.py        # Mixin base classes (KnowledgeNodeCreate, TimestampedRead)
│   │   │   ├── ai_config.py     # AI config schemas (provider field added)
│   │   │   ├── extraction.py    # Extraction result schemas
│   │   │   ├── export.py        # Export request schema (11 format options)
│   │   │   ├── document.py
│   │   │   ├── span.py
│   │   │   ├── entity.py
│   │   │   ├── event.py
│   │   │   ├── links.py
│   │   │   ├── graph.py
│   │   │   └── __init__.py
│   │   └── services/
│   │       └── knowledge.py     # Business logic orchestration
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
- `cn()` from `@/lib/utils` for className merging
- **Constants organization**: Move constants to their own files. Component-specific constants go in a `constants.ts` file in the component's directory. Shared constants used across multiple components go in `src/lib/constants.ts`.
- **Component organization**: Any file in the dashboard folder that includes multiple components should be split up as follows: create a folder with the name of the main component and inside add a file for each component. For example: `SidebarPanel` would be the folder name, and `ItemCard.tsx` and `Section.tsx` would be files, as well as `SidebarPanel.tsx`.
- **Reusable container components**: When a pattern of `<div>` with repeated Tailwind classes emerges (e.g., cards, form grids, empty states), extract it into a reusable component in `components/ui/`. Prefer `<Card>`, `<FormField>`, `<FormGrid>`, `<TextPreview>`, `<EmptyState>`, `<ErrorBanner>`, and `<LegendBadge>` over raw divs with Tailwind class strings. Custom React components for layout containers are encouraged over inline "Tailwind vomit".
- **Notifications**: Use `toast` from `sonner` for all user-facing success/error feedback. Keep `console.error` for debugging. Do not use status bar text for errors.
- **Collapsible flex-grow pattern**: When building collapsible sections where open sections should expand to fill freed space, use `flex min-h-0 flex-col` on the Collapsible wrapper with conditional `flex-1` (open) or `flex-[0_0_auto]` (closed). The parent container must be `flex min-h-0 flex-col overflow-hidden`.
- **ESLint `react-hooks/set-state-in-effect` rule** (`eslint-plugin-react-hooks` v7+): Catches all `setState` calls directly in effect bodies. Calls inside nested callbacks (event handlers, rAF) pass lint fine. For components that inherently require DOM measurement → state update (e.g. `SelectionMenu`), use a block `/* eslint-disable react-hooks/set-state-in-effect */` around the specific effects with a comment explaining why.

### Backend
- Layered architecture: endpoints → services → repositories → models
- All endpoints in `app/api/v1/endpoints/`, router assembled in `api.py`
- Repositories use Apache AGE Cypher for graph operations (`repositories/age.py`)
- SQLModel for relational data, Cypher for graph data
- Async throughout — use `async def` for all route handlers
- **Alembic**: Auto-generate migrations only (never manual). Configured with `file_template = %(year)d%(month).2d%(day).2d_%(rev)s_%(slug)s`, naming conventions, `include_object` filter for indexes, and `process_revision_directives` filter for FK rename noise
- **ML providers**: New code goes in `app/ml/`. The `MLModelProvider` interface (`base.py`) is the abstraction for all model backends. Use `build_provider_from_config()` in `registry.py` to resolve a provider from an `AIConfig`
- **No `__all__`**: Never use `__all__` in `__init__.py` files — use explicit imports only
- **Dependencies**: `llama-cpp-python` is optional (`poetry install --extras local`). Requires CMake; for GPU: `CMAKE_ARGS="-DGGML_CUDA=on"`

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

- **No unused code**: This project has been cleaned of dead code. Do not re-introduce unused components, hooks, functions, or config fields.
- **DialogPortal** in `dialog.tsx` is intentionally not exported — it's used internally by `DialogContent`.
- **KnowledgeNodeCreate** and **TimestampedRead** in `be/app/schemas/common.py` are mixin base classes used by `KnowledgeNodeRead` → `EntityRead`/`EventRead`. Keep them.
