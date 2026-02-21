import aiosqlite
import uuid
from pathlib import Path
from app.config import DB_PATH, BOOKS_DIR, DATA_DIR


async def init_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """CREATE TABLE IF NOT EXISTS books (
                book_id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                uploaded_at INTEGER NOT NULL,
                path_ref TEXT NOT NULL
            )"""
        )
        await db.execute(
            """CREATE TABLE IF NOT EXISTS chapters (
                chapter_id TEXT PRIMARY KEY,
                book_id TEXT NOT NULL,
                title TEXT NOT NULL,
                "order" INTEGER NOT NULL,
                content TEXT NOT NULL,
                FOREIGN KEY (book_id) REFERENCES books(book_id)
            )"""
        )
        await db.execute(
            """CREATE TABLE IF NOT EXISTS cache (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                created_at INTEGER NOT NULL
            )"""
        )
        await db.commit()


async def insert_book(title: str, path_ref: str) -> str:
    import time
    book_id = str(uuid.uuid4())
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT INTO books (book_id, title, uploaded_at, path_ref) VALUES (?, ?, ?, ?)",
            (book_id, title, int(time.time()), path_ref),
        )
        await db.commit()
    return book_id


async def insert_chapters(book_id: str, chapters: list[dict]):
    async with aiosqlite.connect(DB_PATH) as db:
        for ch in chapters:
            await db.execute(
                """INSERT INTO chapters (chapter_id, book_id, title, "order", content)
                   VALUES (?, ?, ?, ?, ?)""",
                (ch["chapter_id"], book_id, ch["title"], ch["order"], ch["content"]),
            )
        await db.commit()


async def get_book(book_id: str) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT book_id, title, uploaded_at, path_ref FROM books WHERE book_id = ?",
            (book_id,),
        ) as cur:
            row = await cur.fetchone()
            return dict(row) if row else None


async def list_books() -> list[dict]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT book_id, title, uploaded_at FROM books ORDER BY uploaded_at DESC"
        ) as cur:
            rows = await cur.fetchall()
            return [dict(r) for r in rows]


async def get_chapters(book_id: str) -> list[dict]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT chapter_id, book_id, title, "order" FROM chapters
               WHERE book_id = ? ORDER BY "order\"""",
            (book_id,),
        ) as cur:
            rows = await cur.fetchall()
            return [dict(r) for r in rows]


async def get_chapter(chapter_id: str) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT chapter_id, book_id, title, "order", content FROM chapters
               WHERE chapter_id = ?""",
            (chapter_id,),
        ) as cur:
            row = await cur.fetchone()
            return dict(row) if row else None


def _safe_path_ref(path_ref: str) -> Path:
    p = Path(path_ref).resolve()
    base = BOOKS_DIR.resolve()
    if base not in p.parents and p != base:
        raise ValueError("Invalid path_ref")
    return p


def get_book_path(path_ref: str) -> Path:
    return _safe_path_ref(path_ref)


async def cache_get(key: str) -> str | None:
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            "SELECT value FROM cache WHERE key = ?", (key,)
        ) as cur:
            row = await cur.fetchone()
            return row[0] if row else None


async def cache_set(key: str, value: str):
    import time
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "INSERT OR REPLACE INTO cache (key, value, created_at) VALUES (?, ?, ?)",
            (key, value, int(time.time())),
        )
        await db.commit()
