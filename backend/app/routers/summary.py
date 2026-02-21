import hashlib
import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from app.db import get_book, get_chapter, cache_get, cache_set
from app.services.llm_service import chat

router = APIRouter()


class SummaryRequest(BaseModel):
    book_id: str = Field(..., min_length=1, max_length=64)
    chapter_id: str = Field(..., min_length=1, max_length=64)


@router.post("/summary")
async def generate_summary(req: SummaryRequest):
    book = await get_book(req.book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    ch = await get_chapter(req.chapter_id)
    if not ch or ch["book_id"] != req.book_id:
        raise HTTPException(status_code=404, detail="Chapter not found")
    cache_key = "s:" + hashlib.sha256(
        (req.book_id + ":" + req.chapter_id).encode()
    ).hexdigest()
    cached = await cache_get(cache_key)
    if cached:
        return json.loads(cached)
    content = (ch["content"] or "")[:12000]
    if not content.strip():
        return {"summary": "No content to summarize.", "key_ideas": []}
    system = (
        "Summarize the following chapter clearly. Then list 3–5 key ideas as a JSON array of strings. "
        "Respond with exactly two lines: first line = summary paragraph, second line = JSON array only (e.g. [\"idea1\", \"idea2\"])."
    )
    user = f"Chapter: {ch['title']}\n\n{content}"
    try:
        raw = await chat(system, user)
    except Exception:
        raise HTTPException(status_code=503, detail="LLM unavailable")
    lines = raw.strip().split("\n")
    summary = lines[0].strip() if lines else ""
    key_ideas = []
    if len(lines) > 1:
        rest = "\n".join(lines[1:]).strip()
        if rest.startswith("["):
            try:
                key_ideas = json.loads(rest)
                if not isinstance(key_ideas, list):
                    key_ideas = []
                key_ideas = [str(x) for x in key_ideas][:10]
            except json.JSONDecodeError:
                pass
    result = {"summary": summary, "key_ideas": key_ideas}
    await cache_set(cache_key, json.dumps(result))
    return result
