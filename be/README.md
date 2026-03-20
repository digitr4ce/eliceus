# Mini User & Project Management API (Backend)

## Run

```bash
cd be
docker-compose up --build
```

API will be available at `http://localhost:8000`.
Configuration is loaded from `.env` (template in `.env.example`).

## Local development (Poetry)

```bash
cd be
poetry install
poetry run pytest -q
poetry run uvicorn app.main:app --reload
```

## Docs

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
