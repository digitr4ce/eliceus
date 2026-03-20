# Agents

This file is for AI coding agents. It captures the project layout, key commands, and guardrails so automated edits stay aligned with the repo.

## Repo Layout

- `be/`: FastAPI + SQLModel backend, Alembic migrations, and Docker files.
- `fe/`: Vite + React frontend using TanStack React Query and shadcn/ui.

## Setup & Run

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

## Frontend Rules

- Data fetching must go through TanStack React Query (`useQuery`, `useMutation`, `QueryClientProvider`).
- UI must use shadcn/ui components only. If a new UI component is needed, add it via the shadcn CLI.
- Do not create new custom React components or add custom styling beyond shadcn defaults.
- API base URL comes from `VITE_API_URL` in `fe/.env`.

## Backend Notes

- Routes live in `be/app/api/v1/endpoints` and are mounted in `be/app/main.py`.
- Alembic config is in `be/alembic.ini`.

## Tests

```bash
cd be
poetry run pytest -q
```

## Conventions

- Keep edits minimal and focused.
- Prefer updating existing files over creating new ones unless required.
- Use `rg` for searching the repo.
