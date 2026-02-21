import asyncio
from sentence_transformers import SentenceTransformer
from app.config import EMBED_MODEL

_model = None


def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(EMBED_MODEL)
    return _model


async def embed(text: str) -> list[float]:
    loop = asyncio.get_event_loop()
    model = _get_model()
    vec = await loop.run_in_executor(None, lambda: model.encode(text, convert_to_numpy=True))
    return vec.tolist()


async def embed_batch(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    loop = asyncio.get_event_loop()
    model = _get_model()
    matrix = await loop.run_in_executor(
        None, lambda: model.encode(texts, convert_to_numpy=True)
    )
    return [matrix[i].tolist() for i in range(len(texts))]
