from abc import ABC, abstractmethod
import asyncio
import httpx

from app.config import settings


class EmbeddingProvider(ABC):
    @abstractmethod
    async def embed(self, texts: list[str]) -> list[list[float]]:
        raise NotImplementedError


class LLMProvider(ABC):
    @abstractmethod
    async def generate(self, prompt: str) -> str:
        raise NotImplementedError


class GeminiEmbeddingProvider(EmbeddingProvider):
    async def embed(self, texts: list[str]) -> list[list[float]]:
        if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY.startswith("replace_"):
            raise RuntimeError("GEMINI_API_KEY is not configured")
        url = f"{settings.GEMINI_API_BASE_URL}/v1beta/models/{settings.GEMINI_EMBEDDING_MODEL}:embedContent"
        vectors = []
        async with httpx.AsyncClient(timeout=60) as client:
            for text in texts:
                response = await client.post(url, params={"key": settings.GEMINI_API_KEY}, json={"content": {"parts": [{"text": text}]}})
                response.raise_for_status()
                vectors.append(response.json()["embedding"]["values"])
                await asyncio.sleep(0.05)
        return vectors


class GeminiLLMProvider(LLMProvider):
    async def generate(self, prompt: str) -> str:
        if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY.startswith("replace_"):
            raise RuntimeError("GEMINI_API_KEY is not configured")
        url = f"{settings.GEMINI_API_BASE_URL}/v1beta/models/{settings.GEMINI_LLM_MODEL}:generateContent"
        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post(url, params={"key": settings.GEMINI_API_KEY}, json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2}})
            response.raise_for_status()
            data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]


def get_embedding_provider() -> EmbeddingProvider:
    if settings.AI_PROVIDER == "gemini":
        return GeminiEmbeddingProvider()
    raise RuntimeError(f"Unsupported AI provider: {settings.AI_PROVIDER}")


def get_llm_provider() -> LLMProvider:
    if settings.AI_PROVIDER == "gemini":
        return GeminiLLMProvider()
    raise RuntimeError(f"Unsupported AI provider: {settings.AI_PROVIDER}")
