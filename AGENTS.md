# Eliceus - Agent Instructions

## Project Overview

Eliceus is a **knowledge graph annotation tool**. Users upload documents, select text spans, create entities/events from those spans, link them together, and visualize the resulting graph.

## Architecture

### Frontend (`fe/`)
- **React 19** + TypeScript + Vite 8
- **UI**: shadcn/ui (Radix UI primitives), Tailwind CSS 3.4, CVA, Lucide React
- **State**: TanStack React Query 5
- **Graph**: @xyflow/react (React Flow) + dagre (auto-layout)
- **Fonts**: Geist Variable
- **Linting**: ESLint 9 + typescript-eslint

### Backend (`be/`)
- **Python 3.12+** with FastAPI 0.116.1
- **ORM**: SQLModel 0.0.24 / SQLAlchemy 2.0, asyncpg for async PostgreSQL
- **Migrations**: Alembic
- **Graph**: Apache AGE (Cypher queries) for graph storage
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
│   │   │   │   ├── form-field.tsx
│   │   │   │   ├── input.tsx
│   │   │   │   ├── label.tsx
│   │   │   │   ├── legend-badge.tsx
│   │   │   │   ├── select.tsx
│   │   │   │   ├── separator.tsx
│   │   │   │   ├── text-preview.tsx
│   │   │   │   ├── textarea.tsx
│   │   │   │   └── tooltip.tsx
│   │   │   ├── dashboard/       # Domain components
│   │   │   │   ├── DocumentPanel.tsx
│   │   │   │   ├── DocumentUploadDialog.tsx
│   │   │   │   ├── DocumentViewer.tsx
│   │   │   │   ├── EntityDialog.tsx
│   │   │   │   ├── EventDialog.tsx
│   │   │   │   ├── LinkDialog.tsx
│   │   │   │   ├── SelectionMenu.tsx
│   │   │   │   └── SidebarPanel.tsx
│   │   │   └── GraphView.tsx    # React Flow visualization
│   │   ├── hooks/
│   │   │   └── useSelection.ts  # Text selection hook
│   │   ├── lib/utils.ts         # cn() utility
│   │   ├── pages/Dashboard.tsx  # Main page orchestrator
│   │   ├── types/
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
│   │   ├── main.py              # FastAPI app entry + lifespan
│   │   ├── api/
│   │   │   ├── deps.py          # Dependency injection (get_document_or_404)
│   │   │   └── v1/
│   │   │       ├── api.py       # Router assembly
│   │   │       └── endpoints/
│   │   │           ├── documents.py  # CRUD + upload + nested resources
│   │   │           ├── spans.py      # Span creation
│   │   │           ├── entities.py   # Entity CRUD from spans
│   │   │           ├── events.py     # Event CRUD from spans
│   │   │           ├── links.py      # Link creation (graph edges)
│   │   │           └── graph.py      # Full graph export
│   │   ├── core/config.py       # Pydantic settings
│   │   ├── db/db.py             # Engine, session, connection
│   │   ├── models/
│   │   │   ├── document.py
│   │   │   ├── span.py
│   │   │   ├── entity.py
│   │   │   ├── event.py
│   │   │   └── types.py
│   │   ├── repositories/
│   │   │   ├── documents.py     # Relational document queries
│   │   │   ├── spans.py         # Relational span queries
│   │   │   ├── graph.py         # AGE Cypher graph operations
│   │   │   └── age.py           # (legacy/alias)
│   │   ├── schemas/
│   │   │   ├── common.py        # Mixin base classes (KnowledgeNodeCreate, TimestampedRead)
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
- **Reusable container components**: When a pattern of `<div>` with repeated Tailwind classes emerges (e.g., cards, form grids, empty states), extract it into a reusable component in `components/ui/`. Prefer `<Card>`, `<FormField>`, `<FormGrid>`, `<TextPreview>`, `<EmptyState>`, and `<LegendBadge>` over raw divs with Tailwind class strings. Custom React components for layout containers are encouraged over inline "Tailwind vomit".

### Backend
- Layered architecture: endpoints → services → repositories → models
- All endpoints in `app/api/v1/endpoints/`, router assembled in `api.py`
- Repositories use Apache AGE Cypher for graph operations (`repositories/age.py`)
- SQLModel for relational data, Cypher for graph data
- Async throughout — use `async def` for all route handlers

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
