import hashlib
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.config import QUESTION_MAX_LENGTH, TOP_K_CHUNKS
from app.db import get_book, cache_get, cache_set
from app.services.vector_store import search
from app.services.llm_service import chat

router = APIRouter()


class QuestionRequest(BaseModel):
    book_id: str = Field(..., min_length=1, max_length=64)
    question: str = Field(..., min_length=1, max_length=QUESTION_MAX_LENGTH)
    context: str | None = None


@router.post("/question")
async def ask_question(req: QuestionRequest):
    book = await get_book(req.book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    cache_key = "q:" + hashlib.sha256(
        (req.book_id + "\n" + req.question).encode()
    ).hexdigest()
    cached = await cache_get(cache_key)
    if cached:
        return json.loads(cached)
    sources = await search(req.book_id, req.question, top_k=TOP_K_CHUNKS)
    context_parts = [s["snippet"] for s in sources]
    if req.context:
        context_parts.insert(0, req.context)
    context_block = "\n\n---\n\n".join(context_parts) if context_parts else "No relevant passages."
    system = (
        "You answer questions based only on the provided book excerpts. "
        "Cite the text; if the answer is not in the excerpts, say so. Keep answers concise."
    )
    user = f"Book excerpts:\n\n{context_block}\n\nQuestion: {req.question}"
    try:
        answer = await chat(system, user)
    except Exception:
        raise HTTPException(status_code=503, detail="LLM unavailable")
    result = {
        "answer": answer,
        "sources": [
            {"chapter_id": s["chapter_id"], "snippet": s["snippet"][:500], "position": s["position"]}
            for s in sources
        ],
    }
    await cache_set(cache_key, json.dumps(result))
    return result
