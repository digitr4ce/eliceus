import httpx

from app.services.ai.base import BaseLLMProvider

# TODO: Eww, at least move the constants.
GOOGLE_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class GoogleProvider(BaseLLMProvider):
    async def extract(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        api_key: str,
        endpoint: str | None = None,
    ) -> str:
        url = f"{GOOGLE_API_BASE}/{model}:generateContent?key={api_key}"

        payload = {
            "contents": [
                {"role": "user", "parts": [{"text": user_prompt}]},
            ],
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "generationConfig": {
                "responseMimeType": "application/json",
            },
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()

        content = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text")
        )
        if not content:
            raise ValueError("No content in LLM response")
        return content
