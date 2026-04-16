from langchain_anthropic import ChatAnthropic
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI

# TODO: Why don't we use init_chat_model?
def get_chat_model(
    provider: str,
    model: str,
    api_key: str,
    endpoint: str | None = None,
) -> BaseChatModel:
    """Return a LangChain BaseChatModel for the given provider configuration."""

    provider_map = {
        "openai_compatible": _openai_compatible,
        "openrouter": _openrouter,
        "anthropic": _anthropic,
        "google": _google,
        "local_llama": _local_llama,
    }

    factory = provider_map.get(provider)
    if not factory:
        raise ValueError(f"Unknown AI provider: {provider}")

    return factory(model, api_key, endpoint)


def _openai_compatible(
    model: str, api_key: str, endpoint: str | None
) -> BaseChatModel:
    if not endpoint:
        raise ValueError("Endpoint is required for OpenAI-compatible provider")

    return ChatOpenAI(
        model=model,
        api_key=api_key,
        base_url=endpoint,
        temperature=0,
    )


def _openrouter(
    model: str, api_key: str, _endpoint: str | None
) -> BaseChatModel:
    return ChatOpenAI(
        model=model,
        api_key=api_key,
        base_url="https://openrouter.ai/api/v1",
        temperature=0,
        default_headers={
            "HTTP-Referer": "https://eliceus.app",
            "X-OpenRouter-Title": "Eliceus",
        },
    )


def _anthropic(
    model: str, api_key: str, _endpoint: str | None
) -> BaseChatModel:
    return ChatAnthropic(
        model=model,
        anthropic_api_key=api_key,
        temperature=0,
        max_tokens=4096,
    )


def _google(model: str, api_key: str, _endpoint: str | None) -> BaseChatModel:
    return ChatGoogleGenerativeAI(
        model=model,
        google_api_key=api_key,
        temperature=0,
        convert_system_message_to_human=True,
    )


def _local_llama(
    model: str, api_key: str, endpoint: str | None
) -> BaseChatModel:
    if not endpoint:
        raise ValueError("Endpoint is required for local_llama provider")

    return ChatOpenAI(
        model=model,
        api_key=api_key or "not-needed",
        base_url=endpoint,
        temperature=0,
    )
