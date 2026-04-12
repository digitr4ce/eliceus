import json
import os
from pathlib import Path
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.core.config import settings
from app.ml.providers.local import LocalProvider
from app.ml.providers.openai_api import OpenAIAPIProvider


class RegisteredModel(BaseModel):
    """Represents a registered local model."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    name: str
    model_path: str
    file_exists: bool
    instance: Optional[LocalProvider] = Field(default=None, exclude=True, repr=False)

    @property
    def is_loaded(self) -> bool:
        return self.instance is not None

    @property
    def file_size_mb(self) -> float:
        if self.file_exists:
            return Path(self.model_path).stat().st_size / (1024 * 1024)
        return 0.0

    def model_dump_status(self) -> dict[str, Any]:
        """Return a serializable dict without the model instance."""
        return {
            "name": self.name,
            "model_path": self.model_path,
            "file_exists": self.file_exists,
            "is_loaded": self.is_loaded,
            "file_size_mb": round(self.file_size_mb, 2),
        }


class ModelRegistry:
    """Singleton managing registered local .gguf models.

    Allows users to register models by name + path, load/unload them on demand,
    and automatically evict the least-recently-used model when memory pressure hits.

    Pre-seeded from LLAMA_MODELS env var on startup (JSON dict of name -> path).
    """

    _instance: Optional["ModelRegistry"] = None
    _models: dict[str, RegisteredModel]
    _load_order: list[str]  # LRU tracking

    def __new__(cls) -> "ModelRegistry":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._models = {}
            cls._instance._load_order = []
        return cls._instance

    @classmethod
    def reset(cls) -> None:
        """Reset singleton (for testing)."""
        cls._instance = None

    def seed_from_env(self) -> None:
        """Pre-register models from LLAMA_MODELS env var (JSON dict: {name: path})."""
        models_json = os.environ.get("LLAMA_MODELS", "")
        if not models_json:
            return

        try:
            models: dict[str, str] = json.loads(models_json)
            for name, path in models.items():
                self.register(name, path)
        except json.JSONDecodeError:
            pass

    def register(self, name: str, model_path: str) -> RegisteredModel:
        """Register a model. Validates file exists."""
        file_exists = os.path.isfile(model_path)
        if not file_exists:
            raise FileNotFoundError(f"Model file not found: {model_path}")

        # If replacing an existing model, unload it first
        if name in self._models:
            self.unload(name)
            del self._models[name]

        model = RegisteredModel(
            name=name,
            model_path=model_path,
            file_exists=True,
        )
        self._models[name] = model
        return model

    def unregister(self, name: str) -> None:
        """Remove a model from the registry."""
        self.unload(name)
        self._models.pop(name, None)

    def list_models(self) -> list[RegisteredModel]:
        """Return all registered models."""
        return list(self._models.values())

    def get(self, name: str) -> Optional[RegisteredModel]:
        """Get a registered model by name."""
        return self._models.get(name)

    def load(
        self,
        name: str,
        n_ctx: int = 8192,
        n_gpu_layers: int = -1,
        verbose: bool = False,
    ) -> LocalProvider:
        """Load a model into memory. Auto-evicts LRU model if needed."""
        if name not in self._models:
            raise KeyError(f"Model not registered: {name}")

        model = self._models[name]
        if not model.file_exists:
            raise FileNotFoundError(f"Model file not found: {model.model_path}")

        # Already loaded
        if model.instance is not None:
            # Move to end of LRU list
            self._load_order.remove(name)
            self._load_order.append(name)
            return model.instance

        # Check memory limit
        max_loaded = int(os.environ.get("ML_MAX_LOADED_MODELS", "1"))
        while len([m for m in self._models.values() if m.is_loaded]) >= max_loaded:
            # Evict LRU (first in load order)
            lru_name = self._load_order[0]
            self.unload(lru_name)

        # Load the model
        model.instance = LocalProvider(
            model_path=model.model_path,
            n_ctx=n_ctx,
            n_gpu_layers=n_gpu_layers,
            verbose=verbose,
        )
        self._load_order.append(name)
        return model.instance

    def unload(self, name: str) -> None:
        """Free a model from memory."""
        model = self._models.get(name)
        if model and model.instance is not None:
            # Let GC collect the model
            model.instance = None
            if name in self._load_order:
                self._load_order.remove(name)

    def unload_all(self) -> None:
        """Free all models from memory."""
        for name in list(self._load_order):
            self.unload(name)

    def status(self) -> list[dict[str, Any]]:
        """Return status of all registered models."""
        return [m.model_dump_status() for m in self._models.values()]

    def get_provider_for_model(self, model_identifier: str) -> LocalProvider:
        """Get a loaded provider for a model identifier.

        If the identifier is a registered model name, load it if needed.
        If it's a file path, load it directly.
        """
        # Check if it's a registered model
        registered = self.get(model_identifier)
        if registered:
            if not registered.is_loaded:
                return self.load(model_identifier)
            return registered.instance  # type: ignore[return-value]

        # Treat as file path
        if os.path.isfile(model_identifier):
            return LocalProvider(model_path=model_identifier)

        raise ValueError(
            f"Unknown model: {model_identifier!r}. "
            f"Register it first or provide a valid .gguf file path."
        )


# ---------------------------------------------------------------------------
# Provider factory for AI configs
# ---------------------------------------------------------------------------


def build_provider_from_config(config: Any) -> Any:
    """Build an MLModelProvider from an AIConfig.

    Provider selection logic:
    1. If config.provider == "local" → LocalProvider (llama-cpp-python)
    2. If config.provider == "openai_api" → OpenAIAPIProvider
    3. If config.provider == "auto" → heuristic detection
    """
    from app.core.crypto import decrypt
    from app.ml.base import MLModelProvider

    provider = getattr(config, "provider", "auto") or "auto"

    if provider == "local":
        return _build_local_provider(config)
    elif provider == "openai_api":
        return _build_openai_provider(config)
    else:
        # Auto-detect
        if config.api_endpoint and config.api_endpoint.startswith("http"):
            return _build_openai_provider(config)
        elif config.model and (config.model.endswith(".gguf") or ModelRegistry().get(config.model)):
            return _build_local_provider(config)
        else:
            # Fallback to OpenAI with default endpoint
            return _build_openai_provider(config)


def _build_local_provider(config: Any) -> LocalProvider:
    """Load a local llama-cpp-python model."""
    registry = ModelRegistry()

    # Check if model name matches a registered model
    registered = registry.get(config.model)
    if registered:
        return registry.get_provider_for_model(config.model)

    # Treat as file path
    if os.path.isfile(config.model):
        n_gpu_layers = int(os.environ.get("LLAMA_N_GPU_LAYERS", "-1"))
        return LocalProvider(
            model_path=config.model,
            n_gpu_layers=n_gpu_layers,
        )

    raise ValueError(
        f"Local model not found: {config.model!r}. "
        f"Register it via the Model Registry or provide a valid .gguf path."
    )


def _build_openai_provider(config: Any) -> OpenAIAPIProvider:
    """Create an OpenAI-compatible API provider."""
    api_key = decrypt(config.api_key_encrypted) if config.api_key_encrypted else ""
    return OpenAIAPIProvider(
        model=config.model or "gpt-4o",
        api_key=api_key,
        base_url=config.api_endpoint or None,
    )
