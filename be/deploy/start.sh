#!/usr/bin/env bash
set -e

echo "Environment: ${APP_ENV:-unknown}"
echo "Running migrations..."
alembic upgrade head

echo "Running server..."
exec uvicorn app.main:app --host "${API_HOST:-0.0.0.0}" --port "${API_PORT:-8000}"
