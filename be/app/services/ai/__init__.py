from app.services.ai.base import BaseLLMProvider
from app.services.ai.openai_compat import OpenAICompatibleProvider
from app.services.ai.openrouter import OpenRouterProvider
from app.services.ai.anthropic import AnthropicProvider
from app.services.ai.google import GoogleProvider
from app.services.ai.local_llama import LocalLlamaProvider


# TODO: This will likely change with the updates changing to langchain providers.
PROVIDER_MAP: dict[str, type[BaseLLMProvider]] = {
    "openai_compatible": OpenAICompatibleProvider,
    "openrouter": OpenRouterProvider,
    "anthropic": AnthropicProvider,
    "google": GoogleProvider,
    "local_llama": LocalLlamaProvider,
}


def get_provider(provider_name: str) -> BaseLLMProvider:
    cls = PROVIDER_MAP.get(provider_name)
    if not cls:
        raise ValueError(f"Unknown provider: {provider_name}")
    return cls()
