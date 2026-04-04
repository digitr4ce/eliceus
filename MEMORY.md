# Project Memory

## Repo Overview

This repo is split into backend and frontend folders:

- `be/`: FastAPI + SQLModel API with Alembic migrations and Docker setup.
- `fe/`: Vite + React frontend using TanStack React Query and shadcn/ui.

## Key Commands

Backend:

```bash
cd be
poetry install
poetry run uvicorn app.main:app --reload
```

Docker backend:

```bash
cd be
docker-compose up --build
```

Frontend:

```bash
cd fe
npm install
npm run dev
```

## Environment

Frontend reads the API base URL from `fe/.env`:

```bash
VITE_API_URL=http://localhost:8000
```

Backend reads `.env` in `be/` (see `be/.env.example`).

## API Routes (Backend)

- `POST /documents` — Create document
- `GET /documents` — List documents
- `GET /documents/{id}` — Get document
- `GET /documents/{id}/spans` — List spans for document
- `GET /documents/{id}/entities` — List entities for document
- `GET /documents/{id}/events` — List events for document
- `POST /spans` — Create span
- `GET /entities` — List entities
- `POST /entities` — Create entity from span
- `GET /events` — List events
- `POST /events` — Create event from span
- `POST /links` — Create link
- `GET /graph` — Full graph export

## Frontend Notes

- All data fetching is done with TanStack React Query.
- UI uses shadcn/ui components; avoid custom components or extra styling.
- Main screen lives in `fe/src/pages/Dashboard.tsx`.
- No barrel exports for components — use explicit file path imports.
- Types have a barrel export at `types/index.ts`.
