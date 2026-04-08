# Project Memory

## Repo Overview

Eliceus is a **knowledge graph annotation tool**. Users upload documents, select text spans, create entities/events from those spans, link them together, and visualize the resulting graph.

- `be/`: FastAPI + SQLModel API with Alembic migrations, Apache AGE for graph storage, and Docker setup.
- `fe/`: React 19 + Vite 8 frontend using TanStack React Query 5, shadcn/ui, and @xyflow/react for graph visualization.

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
| `DATABASE_NAME` | `eliceus` | Database name |
| `DB_EXTERNAL_PORT` | `5432` | Host port for DB container |
| `API_PORT` | `8000` | Backend internal port |
| `HOST_PORT` | `8000` | Backend host port |
| `FE_EXTERNAL_PORT` | `5173` | Frontend host port |

## API Routes (Backend)

### Documents (`/documents`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/documents` | Create document from title/body |
| `POST` | `/documents/upload` | Upload file (multipart) |
| `GET` | `/documents` | List documents (limit/offset) |
| `GET` | `/documents/{id}` | Get document by ID |
| `PUT` | `/documents/{id}` | Update document |
| `GET` | `/documents/{id}/spans` | List spans for document |
| `GET` | `/documents/{id}/entities` | List entities for document |
| `GET` | `/documents/{id}/events` | List events for document |

### Spans (`/spans`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/spans` | Create span from document text |

### Entities (`/entities`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/entities` | List entities (limit/offset) |
| `POST` | `/entities` | Create entity from span |

### Events (`/events`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/events` | List events (limit/offset) |
| `POST` | `/events` | Create event from span |

### Links (`/links`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/links` | Create link (edge) between nodes (204) |

### Graph (`/graph`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/graph` | Full graph export |

### AI Annotation (TODO - Frontend calls external LLM APIs directly)

The AI annotation feature currently calls external LLM APIs (OpenAI-compatible) directly from the browser. API endpoint, key, and model are configured per-user in the sidebar and persisted to `localStorage`. No backend AI endpoint exists yet.

## Frontend Notes

- All data fetching is done with TanStack React Query (hooks in `api/knowledge.ts`).
- UI uses shadcn/ui components; prefer reusable components from `components/ui/` over raw divs with Tailwind class strings.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- Graph visualization uses `@xyflow/react` with dagre auto-layout (`components/graphLayout.ts`).
- Text selection handled by custom `useSelection` hook (`hooks/useSelection.ts`).
- AI annotation handled by `useAIAnnotation` hook (`hooks/useAIAnnotation.ts`) — manages LLM config, prompt templates, and extraction results. Config persists to `localStorage`.
- Notifications use Sonner toasts (`toast.success()`, `toast.error()`). Keep `console.error` for debugging.
- `<Toaster />` is mounted in `main.tsx` with `position="bottom-right"`.
- No barrel exports for components — use explicit file path imports.
- Types have a barrel export at `types/index.ts`.
- AI types (`AIConfig`, `ExtractionResult`, `PromptConfig`) live in `types/ai.ts`.
- **Constants organization**: Move constants to their own files. Component-specific constants go in a `constants.ts` file in the component's directory. Shared constants used across multiple components go in `src/lib/constants.ts`.
- **Component organization**: Any file in the dashboard folder that includes multiple components should be split up as follows: create a folder with the name of the main component and inside add a file for each component. For example: `SidebarPanel` would be the folder name, and `ItemCard.tsx` and `Section.tsx` would be files, as well as `SidebarPanel.tsx`.

### ESLint (eslint-plugin-react-hooks v7)

- The `react-hooks/set-state-in-effect` rule catches all `setState` calls directly in effect bodies.
- Calls inside nested callbacks (event handlers, rAF) pass lint fine.
- For components that inherently require DOM measurement → state update (e.g. `SelectionMenu`), use a block `/* eslint-disable react-hooks/set-state-in-effect */` around the specific effects.
- `GraphView.tsx` derives error state via `useMemo` from the query error (avoids the rule entirely). A separate effect with a `useRef` guard handles the toast side-effect.

### Layout Patterns

- **Collapsible flex-grow**: When sections should expand to fill freed space when siblings collapse, use `flex min-h-0 flex-col` on the Collapsible wrapper with conditional `flex-1` (open) or `flex-[0_0_auto]` (closed). The parent container must be `flex min-h-0 flex-col overflow-hidden`.
- **AnnotateView** (`components/dashboard/AnnotateView/AnnotateView.tsx`): Dual-panel layout (Manual Annotation + AI Extractions) with stacked or side-by-side modes. Each panel is independently collapsible; collapsed panels shrink to header-only while open panels fill remaining space.
- **SidebarPanel** (`components/dashboard/SidebarPanel/SidebarPanel.tsx`): Tabbed sidebar with "Nodes & Edges", "AI Config", and "Prompts" tabs. The Nodes tab has collapsible Spans/Entities/Events sections that flex-grow when siblings collapse.

### Reusable UI Components

- `<ErrorBanner>` (`components/ui/error-banner.tsx`): Standardized error display with AlertCircle icon and destructive styling. Used in GraphView, AIExtractionsPanel, and anywhere errors need consistent display.
- `<Tabs>` (`components/ui/tabs.tsx`): Radix Tabs primitive (shadcn style).

## Backend Notes

- Layered architecture: endpoints → services → repositories → models
- SQLModel for relational data, Apache AGE (Cypher) for graph data
- `get_document_or_404` in `api/deps.py` is the primary dependency injection helper
- Business logic lives in `services/knowledge.py`
- Graph operations in `repositories/graph.py` use AGE Cypher queries