from abc import ABC, abstractmethod

# TODO: Why does this even exist? Clean code?
class BaseLLMProvider(ABC):
    @abstractmethod
    async def extract(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str,
        api_key: str,
        endpoint: str | None = None,
    ) -> str:
        ...
