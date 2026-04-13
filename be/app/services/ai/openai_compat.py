import httpx

from app.services.ai.base import BaseLLMProvider


class OpenAICompatibleProvider(BaseLLMProvider):
    async def extract(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        api_key: str,
        endpoint: str | None = None,
    ) -> str:
        if not endpoint:
            raise ValueError("Endpoint is required for OpenAI-compatible provider")

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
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
            response = await client.post(endpoint, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()

        content = data.get("choices", [{}])[0].get("message", {}).get("content")
        if not content:
            raise ValueError("No content in LLM response")
        return content
