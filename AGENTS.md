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
│   │   ├── api/                 # API layer (client, hooks, config)
│   │   ├── components/
│   │   │   ├── ui/              # shadcn/ui primitives
│   │   │   ├── dashboard/       # Domain components
│   │   │   └── GraphView.tsx    # React Flow visualization
│   │   ├── hooks/               # Custom hooks (useSelection)
│   │   ├── lib/utils.ts         # cn() utility
│   │   ├── pages/Dashboard.tsx  # Main page orchestrator
│   │   └── types/               # TypeScript type definitions
│   └── ...
├── be/                          # Backend (FastAPI)
│   ├── app/
│   │   ├── main.py              # FastAPI app entry
│   │   ├── api/v1/endpoints/    # Route handlers
│   │   ├── core/config.py       # Pydantic settings
│   │   ├── db/db.py             # Engine, session, connection
│   │   ├── models/              # SQLModel definitions
│   │   ├── repositories/        # Data access (incl. AGE Cypher)
│   │   ├── schemas/             # Pydantic schemas
│   │   └── services/knowledge.py # Business logic
│   ├── alembic/                 # Database migrations
│   ├── tests/
│   └── deploy/                  # Docker, startup scripts
└── ...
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
npm run build      # Production build
npm run lint       # ESLint
npm run typecheck  # TypeScript check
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
