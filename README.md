# AI Reading App

A desktop-style reading application: upload EPUB books, read in a split interface, ask questions about the text (RAG), and get chapter summaries. Uses **local embeddings** (sentence-transformers) and a **remote LLM** for answers and summaries.

---

## Overview

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS. Three main pages: Books, Reader, Chapter study. Includes a **demo mode** (no backend required) to try the UI.
- **Backend:** FastAPI. EPUB parsing (ebooklib + BeautifulSoup), chunking, embeddings via sentence-transformers, vector store (Chroma), SQLite for metadata and cache, remote LLM (OpenAI-compatible API) for Q&A and summaries.
- **Data flow (ask question):** Upload EPUB → parse → chunk → embed → store in Chroma → user asks → embed question → similarity search → top-k chunks + question → LLM → answer (cached by question hash).

---

## Tech stack

| Layer        | Technology                    |
|-------------|-------------------------------|
| Frontend    | React 18, Vite, TypeScript, Tailwind CSS, React Router |
| Backend     | FastAPI, Python 3.11+         |
| Embeddings  | sentence-transformers (in-process, e.g. `all-MiniLM-L6-v2`) |
| Vector DB   | Chroma (persistent, file-based) |
| Metadata    | SQLite (books, chapters, cache) |
| Book parsing| ebooklib, BeautifulSoup       |
| LLM         | Remote API (OpenAI-compatible) |
| Container   | Docker, docker-compose         |

---

## Prerequisites

- **Python 3.11+** (backend)
- **Node.js 18+** (frontend)
- **LLM_API_KEY** — required for Q&A and summaries (OpenAI, Together, or other OpenAI-compatible provider)
- First run downloads the embedding model from HuggingFace (sentence-transformers)

---

## Run locally (no Docker)

**Backend**

```bash
cd backend
pip install -r requirements.txt
export LLM_API_KEY=your_key
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend (development)**

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/upload`, `/books`, `/chapters`, `/chapter`, `/question`, `/summary`, `/health` to the backend at port 8000.

**Frontend (production build)**

```bash
cd frontend
npm run build
```

Then start only the backend; it serves the built app from `frontend/dist` at **http://localhost:8000** (SPA fallback for all routes).

---

## Run with Docker

```bash
export LLM_API_KEY=your_key
docker compose up --build
```

Open **http://localhost:8000**. Data (SQLite, Chroma, uploaded EPUBs) is stored in the `app-data` volume.

---

## Environment variables

| Variable        | Default                                  | Purpose |
|----------------|------------------------------------------|---------|
| `DATA_DIR`     | `./data`                                 | Root for SQLite, Chroma, and uploaded EPUBs |
| `EMBED_MODEL`  | `sentence-transformers/all-MiniLM-L6-v2` | HuggingFace model for embeddings (in-process) |
| `LLM_API_KEY`  | —                                        | **Required** for Q&A and summary |
| `LLM_BASE_URL` | `https://api.openai.com/v1`              | LLM API base URL |
| `LLM_MODEL`    | `gpt-4o-mini`                            | Chat model name |
| `MAX_UPLOAD_MB`| `50`                                     | Max EPUB file size (MB) |
| `QUESTION_MAX_LENGTH` | (backend config)                  | Max question length (default 2000) |
| `TOP_K_CHUNKS` | (backend config)                         | Number of chunks sent to LLM (default 8) |

See `.env.example` for a template.

---

## Frontend

### Routes (React Router)

| Path | Page | Description |
|------|------|-------------|
| `/` | Books | List uploaded books, drag-and-drop or click to upload EPUB. **Try example (demo)** opens a sample book without backend. |
| `/reader/:bookId` | Reader | Three columns: chapter list, chapter content, Q&A panel. Summary button, “Chapter study” link. |
| `/study/:bookId/:chapterId` | Chapter study | Load summary for the chapter; placeholder Q&A with show/hide answer. |
| Any other path | Not found | Message and link back to Books. |

### Demo mode

- On the Books page, **Try example (demo)** opens the reader with a built-in sample book (`bookId=demo`).
- No backend or upload required. Sample chapters, summary, and a placeholder Q&A response are all client-side mock data.
- Use it to see the full flow: Books → Reader → Chapter study.

### Project structure (frontend)

```
frontend/
  index.html          # Vite entry
  package.json
  vite.config.ts      # Proxy to backend in dev
  tailwind.config.js
  postcss.config.js
  tsconfig.json
  public/
    favicon.svg
  src/
    main.tsx          # React root + BrowserRouter
    App.tsx           # Routes + NotFound
    index.css         # Tailwind directives
    vite-env.d.ts
    api.ts            # Typed fetch: listBooks, uploadBook, getChapters, getChapter, askQuestion, getSummary
    types.ts          # Book, ChapterMeta, ChapterContent, QuestionResponse, SummaryResponse
    demoData.ts       # Mock data for demo book (DEMO_BOOK_ID, chapters, summary, etc.)
    pages/
      Books.tsx       # List, upload, "Try example" → /reader/demo
      Reader.tsx     # 3-column layout; handles demo vs API
      Study.tsx       # Summary + show/hide answer items; handles demo
```

---

## Backend

### API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check. |
| POST | `/upload` | Upload EPUB (multipart form, field `file`). Validates type (`.epub`) and size. Returns `book_id`, `title`, `chapters`. |
| GET | `/books` | List all books. Response: `{ "books": [ { "book_id", "title", "uploaded_at" } ] }`. |
| GET | `/chapters/{book_id}` | List chapters of a book. Response: `{ "book_id", "title", "chapters": [ { "chapter_id", "title", "order" } ] }`. |
| GET | `/chapter/{chapter_id}` | Full chapter content. Response: `{ "chapter_id", "book_id", "title", "order", "content" }`. |
| POST | `/question` | Body: `{ "book_id", "question" }`. Optional: `"context"`. Returns `{ "answer", "sources" }`. Cached by hash(book_id + question). |
| POST | `/summary` | Body: `{ "book_id", "chapter_id" }`. Returns `{ "summary", "key_ideas" }`. Cached by (book_id, chapter_id). |

All API errors return JSON `{ "detail": "..." }`. Validation: book_id/chapter_id length; question length ≤ QUESTION_MAX_LENGTH; upload file type and size.

### Project structure (backend)

```
backend/
  requirements.txt
  Dockerfile        # Python 3.11-slim, uvicorn
  app/
    main.py         # FastAPI app, CORS, lifespan init_db, routers, static mount (dist or frontend)
    config.py       # DATA_DIR, paths, env (EMBED_MODEL, LLM_*, MAX_UPLOAD_BYTES, etc.)
    db.py           # SQLite: init_db, books/chapters/cache tables, insert/get/list, cache_get/set
    routers/
      upload.py     # POST /upload: validate EPUB, parse, store, embed chunks, return book + chapters
      books.py      # GET /books, /chapters/{book_id}, /chapter/{chapter_id}
      question.py   # POST /question: vector search, LLM, cache
      summary.py    # POST /summary: LLM summary + key_ideas, cache
    services/
      epub_service.py      # parse_epub (ebooklib, BeautifulSoup), chunk_text
      embedding_service.py # SentenceTransformer, embed / embed_batch (run_in_executor)
      vector_store.py      # Chroma add_chunks, search(book_id, query, top_k)
      llm_service.py       # OpenAI-compatible chat(system, user)
```

### Static files

- If `frontend/dist` exists (after `npm run build`), the backend serves it at `/` with SPA fallback (`html=True`).
- Otherwise, if `frontend/` exists, it serves that directory (for development without a separate Vite server).

---

## Security and validation

- **Upload:** Allowed type `.epub` / `application/epub+zip`; max size from `MAX_UPLOAD_MB`. Reject invalid input.
- **Inputs:** `book_id`, `chapter_id` length-bounded; question length ≤ QUESTION_MAX_LENGTH.
- **Secrets:** `LLM_API_KEY` from environment only; not logged or exposed in UI.
- **Paths:** Book files stored under `DATA_DIR/books`; path validation in `db.py` (no `../` or unsafe symlinks).

---

## Project plan

See **PROJECT_PLAN.md** for the full roadmap (Phase 1 MVP, Phase 2 learning intelligence, Phase 3 spaced repetition, Phase 4 hardening). The current codebase implements Phase 1 (upload, read, ask, summary) plus the frontend pages and demo mode described above.
