# Eliceus

Full-stack project with a Python/FastAPI backend and React/Vite frontend, orchestrated with Docker Compose.

## Project Structure

```
├── be/          # Backend (FastAPI + PostgreSQL)
├── fe/          # Frontend (Vite + React)
├── docker-compose.yml
├── docker-compose.override.yml
├── docker-compose.prod.yml
└── docker-compose.local.yml
```

---

## Local Development (recommended)

Run only the database in Docker and develop the FE and BE locally for hot-reload and faster iteration.

### 1. Start the database

```bash
docker compose -f docker-compose.local.yml up -d
```

### 2. Backend

```bash
cd be
poetry install
poetry run alembic upgrade head
poetry run uvicorn app.main:app --reload
```

API available at `http://localhost:8000`

### 3. Frontend

```bash
cd fe
npm install
npm run dev
```

Frontend available at `http://localhost:5173`

---

## Docker Compose (all-in-one)

Run everything (DB, backend, frontend) inside containers.

### Development mode

```bash
docker compose up --build
```

Uses `docker-compose.yml` + `docker-compose.override.yml` with hot-reload enabled.

### Production mode

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build
```

### Stop everything

```bash
docker compose down
```

---

## Environment

Copy the example file and adjust values as needed:

```bash
cp env.example .env
```

Key variables:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_HOST` | `db` | DB hostname (`localhost` for local dev, `db` for Docker) |
| `DATABASE_PORT` | `5432` | Database port |
| `DATABASE_USER` | `admin` | Database user |
| `DATABASE_PASSWORD` | `admin` | Database password |
| `DATABASE_NAME` | `eliceus` | Database name |
| `DB_EXTERNAL_PORT` | `5432` | Host port for the database container |
| `API_PORT` | `8000` | Backend internal port |
| `HOST_PORT` | `8000` | Backend host port |
| `FE_EXTERNAL_PORT` | `5173` | Frontend host port |
