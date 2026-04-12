from abc import ABC, abstractmethod
from typing import Any

from pydantic import BaseModel


class MLModelProvider(ABC):
    """Abstract interface for all ML model providers.

    This allows swapping between OpenAI-compatible APIs, local llama.cpp models,
    future BERT/classification models, etc., without changing extraction workflows.
    """

    @abstractmethod
    async def generate(
        self,
        messages: list[dict[str, str]],
        response_schema: type[BaseModel] | None = None,
    ) -> Any:
        """Generate a response from the model.

        Args:
            messages: List of message dicts with "role" and "content" keys.
            response_schema: Optional Pydantic model for structured output.

        Returns:
            If response_schema is provided, returns a parsed instance of that model.
            Otherwise returns the raw text response.
        """

    @abstractmethod
    async def generate_batch(
        self,
        message_batches: list[list[dict[str, str]]],
        response_schema: type[BaseModel] | None = None,
    ) -> list[Any]:
        """Generate responses for multiple message sets concurrently.

        Args:
            message_batches: List of message lists (each is a conversation).
            response_schema: Optional Pydantic model for structured output.

        Returns:
            List of responses (parsed if schema provided, otherwise raw text).
        """

    @property
    @abstractmethod
    def provider_type(self) -> str:
        """Return the provider type identifier.

        Examples: "openai_api", "local", "bert", "mlp"
        """

    @property
    def supports_structured_output(self) -> bool:
        """Whether this provider supports JSON schema-constrained output."""
        return True

    @property
    def supports_fine_tuning(self) -> bool:
        """Whether this provider supports fine-tuning."""
        return False

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(type={self.provider_type!r})"
