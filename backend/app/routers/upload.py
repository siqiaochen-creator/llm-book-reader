import uuid
from pathlib import Path
from fastapi import APIRouter, File, UploadFile, HTTPException
from app.config import (
    MAX_UPLOAD_BYTES,
    ALLOWED_EXTENSIONS,
    BOOKS_DIR,
    DATA_DIR,
)
from app.db import init_db, insert_book, insert_chapters
from app.services.epub_service import parse_epub, _is_epub_path
from app.services.vector_store import add_chunks

router = APIRouter()


def _validate_epub(filename: str, content_type: str | None, size: int) -> None:
    if size > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large")
    if not _is_epub_path(filename):
        raise HTTPException(status_code=400, detail="Invalid file type; expected .epub")
    allowed = {"application/epub+zip", "application/zip", "application/octet-stream"}
    if content_type and content_type.lower() not in allowed:
        raise HTTPException(status_code=400, detail="Invalid content type")


@router.post("/upload")
async def upload(file: UploadFile = File(...)):
    content = await file.read()
    _validate_epub(file.filename or "", file.content_type, len(content))
    await init_db()
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}_{(file.filename or 'book')[-64:]}"
    path_ref = BOOKS_DIR / safe_name
    path_ref = path_ref.resolve()
    if not str(path_ref).startswith(str(BOOKS_DIR.resolve())):
        raise HTTPException(status_code=400, detail="Invalid path")
    with open(path_ref, "wb") as f:
        f.write(content)
    try:
        title, chapters = parse_epub(str(path_ref))
    except Exception:
        path_ref.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Failed to parse EPUB")
    path_ref_str = str(path_ref)
    book_id = await insert_book(title, path_ref_str)
    chapter_rows = [
        {
            "chapter_id": ch["chapter_id"],
            "title": ch["title"],
            "order": ch["order"],
            "content": ch["content"],
        }
        for ch in chapters
    ]
    await insert_chapters(book_id, chapter_rows)
    for ch in chapters:
        if ch.get("chunks"):
            await add_chunks(book_id, ch["chapter_id"], ch["chunks"])
    return {
        "book_id": book_id,
        "title": title,
        "chapters": [
            {"chapter_id": c["chapter_id"], "title": c["title"], "order": c["order"]}
            for c in chapters
        ],
    }
