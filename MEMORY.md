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

- `POST /users`
- `GET /users`
- `GET /users/{id}`
- `DELETE /users/{id}`
- `POST /projects`
- `GET /projects/{id}`
- `GET /users/{id}/projects`

## Frontend Notes

- All data fetching is done with TanStack React Query.
- UI uses shadcn/ui components; avoid custom components or extra styling.
- Main screen lives in `fe/src/App.tsx`.
