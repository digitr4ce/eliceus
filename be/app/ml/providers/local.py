import json
import os
from typing import Any

from pydantic import BaseModel

from app.core.config import settings
from app.ml.base import MLModelProvider


class LocalProvider(MLModelProvider):
    """Provider for local .gguf models via llama-cpp-python.

    Loads models directly from GGUF file paths. Supports structured output
    via JSON schema constraint (llama-cpp-python's response_format parameter).

    Requires llama-cpp-python installed:
        pip install llama-cpp-python
        # For GPU acceleration:
        CMAKE_ARGS="-DGGML_CUDA=on" pip install llama-cpp-python
    """

    def __init__(
        self,
        model_path: str,
        n_ctx: int = 8192,
        n_gpu_layers: int = -1,
        verbose: bool = False,
    ):
        from llama_cpp import Llama

        self._model_path = model_path
        self._n_ctx = n_ctx
        self._n_gpu_layers = n_gpu_layers if n_gpu_layers >= 0 else int(
            os.environ.get("LLAMA_N_GPU_LAYERS", "-1")
        )

        self._model = Llama(
            model_path=model_path,
            n_ctx=n_ctx,
            n_gpu_layers=self._n_gpu_layers,
            verbose=verbose,
            n_batch=512,
        )

    async def generate(
        self,
        messages: list[dict[str, str]],
        response_schema: type[BaseModel] | None = None,
    ) -> Any:
        request_params: dict[str, Any] = {
            "messages": messages,
            "max_tokens": self._n_ctx - self._estimate_prompt_tokens(messages),
            "temperature": 0.1,
        }

        if response_schema and self.supports_structured_output:
            request_params["response_format"] = {
                "type": "json_object",
                "schema": response_schema.model_json_schema(),
            }

        # llama-cpp-python uses synchronous API, wrap in thread
        import asyncio

        def _run() -> dict:
            return self._model.create_chat_completion(**request_params)

        response = await asyncio.to_thread(_run)

        content = response["choices"][0]["message"]["content"]

        if response_schema:
            return response_schema.model_validate_json(content)

        return content

    async def generate_batch(
        self,
        message_batches: list[list[dict[str, str]]],
        response_schema: type[BaseModel] | None = None,
    ) -> list[Any]:
        return [
            await self.generate(batch, response_schema) for batch in message_batches
        ]

    @property
    def provider_type(self) -> str:
        return "local"

    @property
    def supports_structured_output(self) -> bool:
        return True

    def _estimate_prompt_tokens(self, messages: list[dict[str, str]]) -> int:
        """Rough token count for max_tokens calculation."""
        return sum(len(m["content"]) // 4 for m in messages)

    @property
    def model_name(self) -> str:
        """Return the filename of the loaded model."""
        return os.path.basename(self._model_path)

    def memory_usage_bytes(self) -> int:
        """Estimate memory usage of the loaded model (file size)."""
        try:
            return os.path.getsize(self._model_path)
        except OSError:
            return 0
