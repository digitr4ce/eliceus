import httpx

from app.services.ai.base import BaseLLMProvider


class OpenRouterProvider(BaseLLMProvider):
    async def extract(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        api_key: str,
        endpoint: str | None = None,
    ) -> str:
        url = endpoint or "https://openrouter.ai/api/v1/chat/completions"

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": "https://eliceus.app",
            "X-OpenRouter-Title": "Eliceus",
        }

        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {"type": "json_object"},
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()

        content = data.get("choices", [{}])[0].get("message", {}).get("content")
        if not content:
            raise ValueError("No content in LLM response")
        return content
