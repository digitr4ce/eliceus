from langchain_core.embeddings import Embeddings
from langchain_openai import OpenAIEmbeddings

# TODO: Need to test all providers. Most likely will have some issues.
def get_embedding_model(
    provider: str,
    model: str,
    api_key: str,
    endpoint: str | None = None,
) -> Embeddings:
    provider_map = {
        "openai_compatible": _openai_compatible,
        "openrouter": _openrouter,
        "google": _google,
        "local_llama": _local_llama,
    }

    factory = provider_map.get(provider)
    if not factory:
        raise ValueError(f"Unknown AI provider for embeddings: {provider}")

    return factory(model, api_key, endpoint)


def _openai_compatible(
    model: str, api_key: str, endpoint: str | None
) -> Embeddings:
    if not endpoint:
        raise ValueError("Endpoint is required for OpenAI-compatible provider")

    return OpenAIEmbeddings(
        model=model,
        api_key=api_key,
        base_url=endpoint,
        check_embedding_ctx_length=False,
        model_kwargs={"encoding_format": "float"},
    )


def _openrouter(
    model: str, api_key: str, _endpoint: str | None
) -> Embeddings:
    return OpenAIEmbeddings(
        model=model,
        api_key=api_key,
        base_url="https://openrouter.ai/api/v1",
        default_headers={
            "HTTP-Referer": "https://eliceus.app",
            "X-OpenRouter-Title": "Eliceus",
        },
        check_embedding_ctx_length=False,
        model_kwargs={"encoding_format": "float"},
    )


def _google(model: str, api_key: str, _endpoint: str | None) -> Embeddings:
    from langchain_google_genai import GoogleGenerativeAIEmbeddings

    return GoogleGenerativeAIEmbeddings(
        model=model,
        google_api_key=api_key,
    )


def _local_llama(
    model: str, api_key: str, endpoint: str | None
) -> Embeddings:
    if not endpoint:
        raise ValueError("Endpoint is required for local_llama provider")

    return OpenAIEmbeddings(
        model=model,
        api_key=api_key or "not-needed",
        base_url=endpoint,
        check_embedding_ctx_length=False,
        model_kwargs={"encoding_format": "float"},
    )