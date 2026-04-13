import httpx

from app.services.ai.base import BaseLLMProvider

ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
ANTHROPIC_VERSION = "2023-06-01"


class AnthropicProvider(BaseLLMProvider):
    async def extract(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        api_key: str,
        endpoint: str | None = None,
    ) -> str:
        headers = {
            "Content-Type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": ANTHROPIC_VERSION,
        }

        payload = {
            "model": model,
            "max_tokens": 4096,
            "system": system_prompt,
            "messages": [
                {"role": "user", "content": user_prompt},
            ],
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(ANTHROPIC_API_URL, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()

        content = data.get("content", [{}])[0].get("text")
        if not content:
            raise ValueError("No content in LLM response")
        return content
