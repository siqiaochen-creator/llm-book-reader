from fastapi import APIRouter, HTTPException
from app.db import list_books, get_book, get_chapters, get_chapter

router = APIRouter()


@router.get("/books")
async def books_list():
    books = await list_books()
    return {"books": books}


@router.get("/chapters/{book_id}")
async def chapters_list(book_id: str):
    if not book_id or len(book_id) > 64:
        raise HTTPException(status_code=400, detail="Invalid book_id")
    book = await get_book(book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    chapters = await get_chapters(book_id)
    return {"book_id": book_id, "title": book["title"], "chapters": chapters}


@router.get("/chapter/{chapter_id}")
async def chapter_content(chapter_id: str):
    if not chapter_id or len(chapter_id) > 64:
        raise HTTPException(status_code=400, detail="Invalid chapter_id")
    ch = await get_chapter(chapter_id)
    if not ch:
        raise HTTPException(status_code=404, detail="Chapter not found")
    return {
        "chapter_id": ch["chapter_id"],
        "book_id": ch["book_id"],
        "title": ch["title"],
        "order": ch["order"],
        "content": ch["content"],
    }
