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
| `ENCRYPTION_KEY` | `` | Base64-encoded 32-byte AES-GCM key for encrypting API keys |
| `LLAMA_MODELS` | `` | JSON mapping of model name → .gguf path (pre-seeded on startup) |
| `LLAMA_N_GPU_LAYERS` | `-1` | GPU offload layers for llama-cpp-python (`-1` = all, `0` = CPU) |
| `ML_MAX_LOADED_MODELS` | `1` | Max local models loaded simultaneously (memory management) |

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

### AI Config (`/documents/{id}/ai-config`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/documents/{id}/ai-config` | Get AI config for document (lazy-create with defaults) |
| `PUT` | `/documents/{id}/ai-config` | Create or update AI config (encrypts API key) |
| `DELETE` | `/documents/{id}/ai-config` | Delete AI config |

### AI Extraction (`/documents/{id}/extract`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/documents/{id}/extract` | Run AI extraction using document's config |

### Model Registry (`/models/registry`)
| Method | Route | Description |
|---|---|---|
| `GET` | `/models/registry` | List registered local models |
| `POST` | `/models/registry` | Register a model (name + .gguf path) |
| `DELETE` | `/models/registry/{name}` | Unregister a model |
| `POST` | `/models/registry/{name}/load` | Load model into memory |
| `POST` | `/models/registry/{name}/unload` | Unload model from memory |
| `GET` | `/models/registry/status` | Loaded models + memory info |

### Document Export (`/documents/{id}/export`)
| Method | Route | Description |
|---|---|---|
| `POST` | `/documents/{id}/export` | Export annotations (JSON/CSV/Parquet/BIO/JSONL/spaCy/GraphML/GraphSON/Cypher/Custom) |

### AI Annotation Architecture

AI annotation is fully server-side. Per-document `AIConfig` stores **provider** (`auto`|`openai_api`|`local`), endpoint, encrypted API key, model, prompt template, entity/event types, and instructions in the `ai_configs` table. API keys are encrypted at rest with AES-GCM using the `ENCRYPTION_KEY` env var (not required for local models).

**Extraction workflow** (`app/ml/tasks/extraction.py`): LangGraph `StateGraph` (build_prompt → extract → validate → conditional retry). The `extract` node uses the `MLModelProvider` interface, resolved from `AIConfig.provider` via `build_provider_from_config()` in `registry.py`. Structured output uses `with_structured_output` for OpenAI-compatible providers and JSON schema constraint for llama-cpp-python local models.

**Provider resolution** (`app/ml/registry.py`):
- `provider="local"` → `LocalProvider` (llama-cpp-python, loads .gguf from file or registry)
- `provider="openai_api"` → `OpenAIAPIProvider` (ChatOpenAI wrapper)
- `provider="auto"` → heuristic: HTTP endpoint → OpenAI, `.gguf` path or registered model → local, fallback → OpenAI

**Model Registry**: Singleton (`ModelRegistry`) manages local .gguf models by name. Pre-seeded from `LLAMA_MODELS` env var on startup. Auto-evicts LRU model when `ML_MAX_LOADED_MODELS` limit reached. Users can register/load/unload models via UI or API.

**Exports** (`app/ml/exports/`): 11 formats via `ExportStrategy` interface — JSON, CSV, Parquet, BIO/IOB2, JSONL (instruction-tuning), spaCy, GraphML, GraphSON, Cypher (AGE/Neo4j), Custom Jinja2 templates.

## Frontend Notes

- All data fetching is done with TanStack React Query (hooks in `api/knowledge.ts`).
- UI uses shadcn/ui components; prefer reusable components from `components/ui/` over raw divs with Tailwind class strings.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- Graph visualization uses `@xyflow/react` with dagre auto-layout (`components/graphLayout.ts`).
- Text selection handled by custom `useSelection` hook (`hooks/useSelection.ts`).
- AI annotation handled by `useAIAnnotation` hook (`hooks/useAIAnnotation.ts`) — manages config via BE API, prompt templates, and extraction results. Config persists to `ai_configs` table via `saveAIConfig` mutation. Prompt template is persisted on blur via `savePromptTemplate`.
- Notifications use Sonner toasts (`toast.success()`, `toast.error()`). Keep `console.error` for debugging.
- `<Toaster />` is mounted in `main.tsx` with `position="bottom-right"`.
- No barrel exports for components — use explicit file path imports.
- Types have a barrel export at `types/index.ts`.
- AI types (`AIConfigRead`, `AIConfigUpdate`, `AIProvider`, `ModelRegistryEntry`, `ExportFormat`, `ExtractionResult`, `PromptConfig`) live in `types/ai.ts`.
- **DialogTrigger** is exported from `components/ui/dialog.tsx`.
- **`document` variable shadowing**: In Dashboard.tsx, use `window.document` to access the DOM `document` object — the `document` state variable holds the selected Document model.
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
- **SidebarPanel** (`components/dashboard/SidebarPanel/SidebarPanel.tsx`): Tabbed sidebar with "Nodes & Edges", "AI Config", "Models", and "Prompts" tabs (4 tabs). The Nodes tab has collapsible Spans/Entities/Events sections that flex-grow when siblings collapse.

### Reusable UI Components

- `<ErrorBanner>` (`components/ui/error-banner.tsx`): Standardized error display with AlertCircle icon and destructive styling. Used in GraphView, AIExtractionsPanel, and anywhere errors need consistent display.
- `<Tabs>` (`components/ui/tabs.tsx`): Radix Tabs primitive (shadcn style).

## Backend Notes

- Layered architecture: endpoints → services → repositories → models
- SQLModel for relational data, Apache AGE (Cypher) for graph data
- `get_document_or_404` in `api/deps.py` is the primary dependency injection helper
- Business logic lives in `services/knowledge.py`
- Graph operations in `repositories/graph.py` use AGE Cypher queries; `get_entities()`, `get_events()`, `get_relations()` added for export
- AI config stored per-document in `ai_configs` table (`models/ai_config.py`), API keys encrypted with AES-GCM (`core/crypto.py`)
- `provider` column added to `ai_configs` (default `"auto"`); `api_key_encrypted` is now nullable
- LangGraph extraction workflow in `ml/tasks/extraction.py` — build_prompt → extract (provider-agnostic) → validate → conditional retry
- `ENCRYPTION_KEY` env var required for API key encryption/decryption
- **Alembic env.py**: Configured with naming conventions, `include_object` filter (skips all indexes), `process_revision_directives` filter (strips FK rename ops via `ops.DropConstraintOp` + `ops.CreateForeignKeyOp`), and `file_template = %(year)d%(month).2d%(day).2d_%(rev)s_%(slug)s` in `alembic.ini`
- **ML Framework** (`app/ml/`):
  - `MLModelProvider` abstract interface (`base.py`) — `generate()`, `generate_batch()`, `provider_type` property
  - `OpenAIAPIProvider` — wraps `ChatOpenAI` for any OpenAI-compatible endpoint
  - `LocalProvider` — wraps llama-cpp-python `Llama` for .gguf files, uses `response_format` JSON schema for structured output
  - `ModelRegistry` — singleton for registering/loading/unloading local models, pre-seeded from `LLAMA_MODELS` env var
  - `build_provider_from_config()` — resolves provider from `AIConfig` based on `provider` field + heuristics
- **Exports** (`app/ml/exports/`): `ExportStrategy` interface with 11 implementations; `get_export_strategy(format)` factory
- **llama-cpp-python**: Optional dependency (`poetry install --extras local`). Requires CMake. GPU: `CMAKE_ARGS="-DGGML_CUDA=on"`. Uses `asyncio.to_thread()` to wrap synchronous `create_chat_completion()`

## Future ML Work (Not Yet Implemented)

The ML framework is structured for future expansion but only extraction + export are functional now:

- **Fine-tuning**: Skeleton for `FineTuningTask` in `ml/tasks/` — QLoRA, LoRA via `unsloth`/`axolotl`
- **BERT/NER**: `NERTask` — train/fine-tune transformer NER models, export BIO format
- **Classification**: `ClassificationTask` — MLP/scikit-learn classifiers for document categorization
- **Training job management**: `training_jobs` DB table, background worker (Celery/ARQ), status tracking API
- **Pluggable model registry**: Add `BERTProvider`, `MLPProvider` implementations of `MLModelProvider`