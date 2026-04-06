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

## Frontend Notes

- All data fetching is done with TanStack React Query (hooks in `api/knowledge.ts`).
- UI uses shadcn/ui components; prefer reusable components from `components/ui/` over raw divs with Tailwind class strings.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- Graph visualization uses `@xyflow/react` with dagre auto-layout (`components/graphLayout.ts`).
- Text selection handled by custom `useSelection` hook (`hooks/useSelection.ts`).
- No barrel exports for components — use explicit file path imports.
- Types have a barrel export at `types/index.ts`.

## Backend Notes

- Layered architecture: endpoints → services → repositories → models
- SQLModel for relational data, Apache AGE (Cypher) for graph data
- `get_document_or_404` in `api/deps.py` is the primary dependency injection helper
- Business logic lives in `services/knowledge.py`
- Graph operations in `repositories/graph.py` use AGE Cypher queries
