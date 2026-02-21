import re
import uuid
import ebooklib
from ebooklib import epub
from bs4 import BeautifulSoup
from typing import Iterator


def _is_epub_path(filename: str) -> bool:
    return filename.lower().endswith(".epub")


def _html_to_text(html: str) -> str:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def parse_epub(file_path: str) -> tuple[str, list[dict]]:
    """
    Parse EPUB and return (title, chapters) where each chapter is
    { chapter_id, title, order, content, chunks }.
    content is full text; chunks are list of strings for embedding.
    """
    book = epub.read_epub(file_path)
    title = book.get_metadata("DC", "title")
    title = title[0][0] if title else "Untitled"

    chapters: list[dict] = []
    order = 0
    for item in book.get_items():
        if item.get_type() != ebooklib.ITEM_DOCUMENT:
            continue
        html = item.get_content().decode("utf-8", errors="replace")
        text = _html_to_text(html)
        if not text or len(text.strip()) < 50:
            continue
        chapter_id = str(uuid.uuid4())
        chunks = _chunk_text(text, max_chars=800, overlap=100)
        chapters.append(
            {
                "chapter_id": chapter_id,
                "title": _chapter_title(item.get_name(), text),
                "order": order,
                "content": text,
                "chunks": chunks,
            }
        )
        order += 1

    if not chapters:
        chapters.append(
            {
                "chapter_id": str(uuid.uuid4()),
                "title": "Chapter 1",
                "order": 0,
                "content": "",
                "chunks": [],
            }
        )
    return title, chapters


def _chapter_title(name: str, text: str) -> str:
    if name:
        base = name.replace(".xhtml", "").replace("_", " ").strip()
        if base:
            return base[:200]
    first_line = text.split("\n")[0].strip()[:200] if text else ""
    return first_line or "Untitled"


def _chunk_text(text: str, max_chars: int = 800, overlap: int = 100) -> list[str]:
    chunks = []
    start = 0
    text = text.strip()
    while start < len(text):
        end = start + max_chars
        if end < len(text):
            next_break = text.rfind("\n\n", start, end + 1)
            if next_break > start:
                end = next_break + 1
            else:
                space = text.rfind(" ", start, end + 1)
                if space > start:
                    end = space + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start = end - overlap if end < len(text) else len(text)
    return chunks
