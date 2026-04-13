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
| `DATABASE_NAME` | `projman` | Database name (not `eliceus`) |
| `DB_EXTERNAL_PORT` | `5432` | Host port for DB container |
| `API_PORT` | `8000` | Backend internal port |
| `HOST_PORT` | `8000` | Backend host port |
| `FE_EXTERNAL_PORT` | `5173` | Frontend host port |
| `ENCRYPTION_KEY` | — | Fernet key for encrypting API keys (required) |

## Data Model

**Collection** (top-level) → **Documents** → **DocumentParts** → **Spans**

- Collections group documents and hold AI provider config (provider, encrypted API key, endpoint, model, entity/event types, instructions, prompt template).
- Documents belong to a collection (`collection_id` FK). No `body` field — text lives in DocumentParts.
- DocumentParts have `position` (integer ordering) and `body` (text content). Belong to a document.
- Spans reference a single `document_part_id` (no cross-part spans).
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

### Entities (`/entities`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/entities` | List entities (limit/offset) |
| `POST` | `/entities` | Create entity from span (document_part_id) |

### Events (`/events`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/events` | List events (limit/offset) |
| `POST` | `/events` | Create event from span (document_part_id) |

### Links (`/links`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/links` | Create link (edge) between nodes (204) |

### Graph (`/graph`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/graph` | Full graph export |

## AI Providers (Backend)

Multi-provider LLM support via factory pattern (`services/ai/__init__.py`). Each provider extends `BaseLLMProvider` (`services/ai/base.py`):

<!-- TODO: Use langchain for all of these instead of defining separate code for what was already solved. -->
| Provider | Module | Notes |
|---|---|---|
| `openai_compatible` | `openai_compat.py` | OpenAI chat completions API |
| `openrouter` | `openrouter.py` | Adds HTTP-Referer headers |
| `anthropic` | `anthropic.py` | Anthropic Messages API |
| `google` | `google.py` | Google Gemini generateContent API |
| `local_llama` | `local_llama.py` | Alias for openai_compat (local server) |

API keys are encrypted with Fernet (`core/crypto.py`) and stored in the Collection model. The `ENCRYPTION_KEY` env var is required.

## Frontend Notes

- All data fetching is done with TanStack React Query (hooks in `api/knowledge.ts`).
- UI uses shadcn/ui components; prefer reusable components from `components/ui/` over raw divs with Tailwind class strings.
- **Forms**: All collection config forms (AIConfigPanel, PromptConfigPanel) use `react-hook-form` + `zod` + `@hookform/resolvers/zod` with a Save button. Never trigger API mutations on blur/change.
<!-- TODO: Get rid of backward compatibility. -->
- **Field components**: Use `Field`/`FieldGroup`/`FieldLabel`/`FieldDescription`/`FieldError` from `components/ui/field.tsx` for form field layout. The older `FormField`/`FormGrid` from `form-field.tsx` remain for backward compatibility.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- Graph visualization uses `@xyflow/react` with dagre auto-layout (`components/graphLayout.ts`).
- Text selection handled by custom `useSelection` hook (`hooks/useSelection.ts`).
- AI extraction handled by `useAIExtraction` hook (`hooks/useAIExtraction.ts`) — calls backend extraction endpoint.
- Notifications use Sonner toasts (`toast.success()`, `toast.error()`).
- `<Toaster />` is mounted in `main.tsx` with `position="bottom-right"`.
- No barrel exports for components — use explicit file path imports.
- Types have a barrel export at `types/index.ts`.
- **Constants organization**: Component-specific constants go in a `constants.ts` file in the component's directory. Shared constants go in `src/lib/constants.ts`.
- **Component organization**: Multi-component dashboard files are split into folders (e.g., `SidebarPanel/ItemCard.tsx`, `SidebarPanel/Section.tsx`).
- **SidebarPanel** uses a Select dropdown (not tabs) to switch between "Nodes & Edges", "AI Config", and "Prompts" views.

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
- **SidebarPanel** (`components/dashboard/SidebarPanel/SidebarPanel.tsx`): Select dropdown switches between "Nodes & Edges" (collapsible Spans/Entities/Events sections), "AI Config", and "Prompts" views.

### Reusable UI Components

- `<ErrorBanner>` (`components/ui/error-banner.tsx`): Standardized error display with AlertCircle icon and destructive styling.
- `<Field>` / `<FieldGroup>` / `<FieldLabel>` / `<FieldDescription>` / `<FieldError>` (`components/ui/field.tsx`): shadcn v4-style form field components with `data-invalid` and `data-disabled` attribute support.
<!-- TODO: This again. Get rid of legacy code. -->
- `<FormField>` / `<FormGrid>` (`components/ui/form-field.tsx`): Legacy layout helpers. Prefer `<Field>`/`<FieldGroup>` in new code.

## Backend Notes

- Layered architecture: endpoints → services → repositories → models
- SQLModel for relational data, Apache AGE (Cypher) for graph data
- Dependency injection helpers in `api/deps.py`: `get_collection_or_404`, `get_document_or_404`, `get_document_part_or_404`
- Business logic lives in `services/knowledge.py`
- Graph operations in `repositories/graph.py` use AGE Cypher queries (collection-scoped)
- `metadata` column on `Collection` is stored as `metadata_` in SQLModel (SQLAlchemy reserved word). A `field_validator` in `CollectionRead` handles the alias.
<!-- TODO: N+1 issue? -->
- Async SQLAlchemy can't lazy-load relationships — use `selectinload()` (e.g., `selectinload(Document.parts)`) when fetching documents with parts.
- API key encryption uses Fernet (`core/crypto.py`): `encrypt_api_key()`, `decrypt_api_key()`, `mask_api_key()`.
- `ENCRYPTION_KEY` env var is required — configured in Docker Compose and `env.example`.

## Migrations

- Alembic date-based revision IDs: format `YYYYMMDD_NNNN`.
- Autogenerate can't handle custom types (e.g., pgvector `Vector`) — complex migrations need manual writing.
- After `bulk_insert` with explicit IDs, always add `SELECT setval(...)` to reset sequences.

## Known Issues / TODOs

- Graph AGE queries for collection-scoped entities/events use `BELONGS_TO` edge but `ensure_collection_node` + `BELONGS_TO` edge between Document and Collection nodes isn't fully wired in `ensure_document_node`.
- No BE tests written yet.
- No `ENCRYPTION_KEY` set in production Docker config.
- Alembic autogenerate still generates hash-based IDs (date-based format not automatic).
