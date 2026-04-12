from langchain_openai import ChatOpenAI

from app.core.crypto import decrypt
from app.models.ai_config import AIConfig


def build_chat_model(config: AIConfig) -> ChatOpenAI:
    api_key = decrypt(config.api_key_encrypted) if config.api_key_encrypted else ""
    return ChatOpenAI(
        model=config.model,
        base_url=config.api_endpoint or None,
        api_key=api_key or "not-configured",
    )
