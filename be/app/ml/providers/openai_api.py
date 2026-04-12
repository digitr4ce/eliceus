from typing import Any

from langchain_openai import ChatOpenAI
from pydantic import BaseModel

from app.ml.base import MLModelProvider


class OpenAIAPIProvider(MLModelProvider):
    """Provider for OpenAI-compatible API endpoints.

    Works with any service implementing the OpenAI chat completion API
    (OpenAI, Azure, Together, Groq, local vLLM, etc.).
    """

    def __init__(
        self,
        model: str,
        api_key: str = "",
        base_url: str | None = None,
    ):
        self._model = model
        self._client = ChatOpenAI(
            model=model,
            base_url=base_url or None,
            api_key=api_key or "not-configured",
        )

    async def generate(
        self,
        messages: list[dict[str, str]],
        response_schema: type[BaseModel] | None = None,
    ) -> Any:
        if response_schema:
            structured_client = self._client.with_structured_output(response_schema)
            return await structured_client.ainvoke(messages)

        response = await self._client.ainvoke(messages)
        return response.content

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
        return "openai_api"
