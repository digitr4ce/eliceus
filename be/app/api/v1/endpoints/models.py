"""Model registry API endpoints.

Allows users to register, load, unload, and delete local .gguf models.
"""

from pydantic import BaseModel
from fastapi import APIRouter, HTTPException

from app.ml.registry import ModelRegistry

router = APIRouter(prefix="/models/registry", tags=["models"])


class ModelRegisterRequest(BaseModel):
    name: str
    model_path: str


@router.get("")
async def list_models():
    """List all registered models."""
    registry = ModelRegistry()
    return registry.status()


@router.post("", status_code=201)
async def register_model(payload: ModelRegisterRequest):
    """Register a local model."""
    registry = ModelRegistry()
    try:
        model = registry.register(payload.name, payload.model_path)
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "name": model.name,
        "model_path": model.model_path,
        "file_exists": model.file_exists,
        "is_loaded": model.is_loaded,
        "file_size_mb": round(model.file_size_mb, 2),
    }


@router.delete("/{name}", status_code=204)
async def unregister_model(name: str):
    """Unregister a model."""
    registry = ModelRegistry()
    if not registry.get(name):
        raise HTTPException(status_code=404, detail=f"Model {name!r} not found")
    registry.unregister(name)


@router.post("/{name}/load")
async def load_model(name: str, n_ctx: int = 8192, n_gpu_layers: int = -1):
    """Load a model into memory."""
    registry = ModelRegistry()
    if not registry.get(name):
        raise HTTPException(status_code=404, detail=f"Model {name!r} not found")

    try:
        provider = registry.load(name, n_ctx=n_ctx, n_gpu_layers=n_gpu_layers)
    except (FileNotFoundError, ValueError, KeyError) as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "name": name,
        "is_loaded": True,
        "provider_type": provider.provider_type,
    }


@router.post("/{name}/unload")
async def unload_model(name: str):
    """Unload a model from memory."""
    registry = ModelRegistry()
    if not registry.get(name):
        raise HTTPException(status_code=404, detail=f"Model {name!r} not found")
    registry.unload(name)
    return {"name": name, "is_loaded": False}


@router.get("/status")
async def model_status():
    """Get status of all registered models."""
    registry = ModelRegistry()
    return registry.status()
