# AI Reading App — Project Plan (Revised)

---

## 1. Project Overview

**Goal:**  
Build a desktop reading application where users can upload EPUB books, read in a split interface, ask questions about the text, and generate summaries and flashcards using:

- **Local** embeddings + vector search (privacy, cost control)
- **Remote** LLM for reasoning and generation (quality)
- **Fully containerized** backend
- **Lightweight** desktop frontend (HTML/JS → React later, Tauri later)

**Core value:** RAG + local compute + learning science in one product.

**Implementation status (as of current codebase):**  
Phase 1 MVP is implemented: backend (FastAPI, EPUB pipeline, sentence-transformers + Chroma, LLM, cache), frontend (React + Vite + Tailwind, Books / Reader / Study pages), demo mode (no backend), Docker. See **README.md** for run instructions and project structure.

---

## 2. Architecture (Clarified)

```
Frontend (React SPA)
        │
        ▼
FastAPI Backend (Docker)
        │
 ┌──────┴──────┬─────────────┬─────────────┐
 ▼             ▼             ▼             ▼
EPUB Parser   Vector DB   Cache DB    LLM Client
        │         │            │             │
        └─────────┴────────────┴─────────────┘
                        │
                        ▼
        Local Embedding (sentence-transformers)
                        │
                        ▼
              Remote LLM API
```

**Data flow (Ask Question):**  
Upload → Parse → Chunk → Embed → Store → [User asks] → Embed question → Vector search → Top-k chunks + question → LLM → Answer.

---

## 3. Tech Stack (Current Implementation)

| Layer           | Technology                    | Reason / status              |
|----------------|-------------------------------|------------------------------|
| Frontend       | React 18, Vite, TypeScript, Tailwind, React Router | Implemented; SPA with Books, Reader, Study pages |
| Desktop        | Tauri (later)                 | Planned                      |
| Backend        | FastAPI                       | Implemented                  |
| Embeddings     | sentence-transformers (in-process) | Implemented; no separate server |
| Vector DB      | Chroma                        | Implemented; persistent      |
| Book parsing   | ebooklib + BeautifulSoup      | Implemented                  |
| LLM            | Remote API (OpenAI-compatible)| Implemented                  |
| Container      | Docker, docker-compose        | Implemented                  |

---

## 3.1 Frontend pages (views)

At least three main pages:

| Page | Purpose |
|------|--------|
| **Books collection** | Navigate and browse all uploaded books. List/cards of books; upload button; click a book to open it (→ Reader). |
| **Reader** | Read a chosen book: chapter list + chapter content + Q&A panel. Includes a **Summary** button to fetch and show the current chapter’s summary (e.g. panel or modal). |
| **Chapter study** | Post-chapter study view for one chapter: summary, questions (and later flashcards/quiz). Each question/card has **show / hide answer** (user reveals when ready). |

**Navigation:** Books collection → (select book) → Reader → (optional) Chapter study for current chapter.  
**Summary button:** Lives on the Reader (and/or Chapter study); calls `POST /summary` for current `book_id` + `chapter_id` and displays result.

---

## 4. Prerequisites (Phase 0)

Before Phase 1, define and document:

| Item | Purpose / implementation |
|------|--------------------------|
| **Embeddings** | sentence-transformers (in-process). Model from env: `EMBED_MODEL` (default `sentence-transformers/all-MiniLM-L6-v2`). No separate server. |
| **Remote LLM** | API base URL, auth (API key from env). Env: `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`. No secrets in code or logs. |
| **Docker** | Engine + Compose. Backend image; volume for data. |
| **Config** | Env vars for DATA_DIR, EMBED_MODEL, LLM_*, MAX_UPLOAD_MB. Config file in Phase 4. |

**Security baseline:**  
- All external input (uploaded files, question text, book_id, chapter_id) validated and bounded.  
- Reject invalid input; do not “sanitize” and continue.  
- Secrets from env/secret store only; never in logs or UI.

---

## 5. Development Phases (Improved)

---

### Phase 1 — Core MVP (Foundation)

**Goal:** Upload book → read chapters → ask question → get answer grounded in book.

#### Backend (order matters)

1. **Docker base**  
   - Dockerfile + optional docker-compose.  
   - Python 3.11+, minimal deps. Multi-stage if helpful for size.

2. **FastAPI app**  
   - Health check: `GET /health`.  
   - CORS configured for frontend origin (explicit allowlist later).

3. **EPUB pipeline**  
   - `POST /upload`: accept EPUB file (type + size validation; reject non-EPUB, max size e.g. 50MB).  
   - Parse with ebooklib → extract chapters/sections.  
   - Chunk text (e.g. by paragraph or fixed token size with overlap).  
   - Output: `book_id`, list of chapters with `chapter_id` and chunk metadata.

4. **Embedding + vector store**  
   - For each chunk: call Ollama embedding API → store in vector DB.  
   - Record: `id`, `book_id`, `chapter_id`, `text`, `embedding`, (optional) `position`.  
   - Prefer batch embedding if Ollama supports it.

5. **Similarity search**  
   - Given `book_id` + query text: embed query → top-k similar chunks (e.g. k=5–10).  
   - Return chunk texts (and chapter refs) for context.

6. **LLM query endpoint**  
   - `POST /question`: body `{ "book_id", "question", "context" (optional) }`.  
   - Validate `book_id` exists, `question` length bounded (e.g. max 2000 chars).  
   - If no `context`: run similarity search, build context from top-k chunks.  
   - Call remote LLM with system + user prompt (book context + question).  
   - Return answer (e.g. `{ "answer", "sources": [{ "chapter_id", "snippet" }] }`).

7. **Read endpoints**  
   - `GET /chapters/{book_id}` → list chapters (id, title, order).  
   - `GET /chapter/{chapter_id}` → full chapter text (lazy load).

#### Frontend

**Pages (see §3.1):**

1. **Books collection page**  
   - List (or grid) of uploaded books; **Upload** button → `POST /upload` → add to list.  
   - Click a book → go to Reader for that book.

2. **Reader page**  
   - 3-column layout: **chapter list** | **chapter content** | **Q&A panel**.  
   - Select chapter → `GET /chapter/{chapter_id}` → render text.  
   - **Ask:** text input → `POST /question` → show answer and sources.  
   - **Summary button:** for current chapter, call `POST /summary` → show summary (e.g. in a panel or modal).  
   - Link/button to open **Chapter study** for current chapter.

3. **Chapter study page**  
   - Shows content for one chapter: **summary** (or “Load summary” if not yet fetched), **questions** (and later flashcards/quiz).  
   - Each question (and each flashcard) has **show / hide answer** (toggle to reveal or hide the answer).  
   - Summary can be loaded here too (same `POST /summary`); optional **Summary** button if not auto-shown.

#### Done criteria (unchanged)

- [ ] User can upload a book.  
- [ ] User can read chapters.  
- [ ] User can ask a question.  
- [ ] Answer is grounded in book content (and ideally sources shown).

**Estimate:** 2–3 weeks.

---

### Phase 2 — Learning Intelligence

**Goal:** After reading a chapter: summary, key ideas, test questions, flashcards.

**Backend:**  
- Chapter summary generator: `POST /summary` (e.g. `book_id`, `chapter_id`).  
- Flashcard generator: `POST /flashcards` (same).  
- Quiz generator: `POST /quiz` (same).  
- **Result caching:** cache by `(book_id, chapter_id, type)` to avoid re-calling LLM.  
- **Study progress:** store completion/views per chapter (simple store; schema in Phase 4).

**Frontend:**  
- **Reader:** Summary button calls `POST /summary`, shows result (panel/modal).  
- **Chapter study page:** Displays summary, quiz questions, and flashcards for the chapter; each item has **show / hide answer**. Load summary and generate quiz/flashcards from this page (or from Reader) as needed.

**Done criteria:**  
User finishes chapter → can request and see summary, key ideas, test questions, flashcards (with show/hide answers on Chapter study page).

**Estimate:** 2 weeks.

---

### Phase 3 — Learning Optimization Engine

**Goal:** Spaced repetition and retention.

- Spaced repetition scheduling (next review date per item).  
- Difficulty rating (per flashcard/quiz item).  
- Review reminders.  
- Retention scoring (optional).

**Estimate:** 1–2 weeks.

---

### Phase 4 — System Hardening

**Goal:** Stable, observable, cost-controlled.

- Persistent volumes for vector DB and cache.  
- Config file + env hierarchy.  
- Structured logging (no secrets, no PII in logs).  
- Error recovery and user-facing generic errors.  
- API timeout and retry (with backoff).  
- Token/cost limiter and caching layer.  
- Security: rate limiting, input validation audit, dependency pinning.

**Estimate:** 1–2 weeks.

---

## 6. API Specification (Tightened)

Base URL: `/api` or root; same for all.

### Upload book

```http
POST /upload
Content-Type: multipart/form-data
Body: file (EPUB)
```

**Validation:**  
- Allowed type: `application/epub+zip` (and/or `.epub` filename).  
- Max size: e.g. 50MB (configurable).

**Response (201):**

```json
{
  "book_id": "uuid",
  "title": "string",
  "chapters": [ { "chapter_id": "string", "title": "string", "order": 0 } ]
}
```

**Errors:** 400 invalid file, 413 too large, 500 processing error (generic message).

---

### Get chapters

```http
GET /chapters/{book_id}
```

**Response (200):**

```json
{
  "book_id": "string",
  "chapters": [ { "chapter_id": "string", "title": "string", "order": 0 } ]
}
```

**Errors:** 404 book not found.

---

### Read chapter

```http
GET /chapter/{chapter_id}
```

**Response (200):**

```json
{
  "chapter_id": "string",
  "book_id": "string",
  "title": "string",
  "content": "string",
  "order": 0
}
```

**Errors:** 404 chapter not found.

---

### Ask question

```http
POST /question
Content-Type: application/json
```

**Request:**

```json
{
  "book_id": "string",
  "question": "string",
  "context": "string | null"
}
```

- `context`: optional; if provided, can skip or augment vector search (e.g. for “current paragraph” focus).

**Validation:**  
- `book_id` exists.  
- `question` length in [1, 2000] (configurable).

**Response (200):**

```json
{
  "answer": "string",
  "sources": [
    { "chapter_id": "string", "snippet": "string", "position": 0 }
  ]
}
```

**Errors:** 400 validation, 404 book not found, 502/503 LLM unavailable (generic message).

---

### Generate summary (Phase 2)

```http
POST /summary
Content-Type: application/json
```

**Request:** `{ "book_id": "string", "chapter_id": "string" }`  
**Response (200):** `{ "summary": "string", "key_ideas": ["string"] }`  
**Cache key:** `(book_id, chapter_id, "summary")`.

---

### Generate flashcards (Phase 2)

```http
POST /flashcards
Content-Type: application/json
```

**Request:** `{ "book_id": "string", "chapter_id": "string" }`  
**Response (200):** `{ "flashcards": [ { "front": "string", "back": "string" } ] }`  
**Cache key:** `(book_id, chapter_id, "flashcards")`.

---

## 7. Storage Design (Concrete)

### Vector store (per chunk)

| Field      | Type     | Notes                    |
|-----------|----------|--------------------------|
| id        | string   | Unique chunk id          |
| book_id   | string   | Indexed                  |
| chapter_id| string   | Indexed                  |
| text      | string   | Raw chunk text           |
| embedding | float[]  | From Ollama              |
| position  | int      | Order in chapter         |

- Index: `book_id`, `chapter_id`; vector index for similarity.

### Cache (LLM / derived results)

| Field        | Type   | Notes                          |
|-------------|--------|--------------------------------|
| key         | string | Hash of (book_id, chapter_id, type) or (question_hash) |
| value       | blob   | JSON: answer / summary / flashcards |
| created_at  | int    | TTL / eviction                 |

- For questions: key = hash(book_id + question); value = `{ "answer", "sources" }`.

### Books / chapters (metadata)

- **Books:** `book_id`, `title`, `uploaded_at`, `path_or_ref` (where EPUB or extracted text is stored).  
- **Chapters:** `chapter_id`, `book_id`, `title`, `order`, `content` (or pointer to chunk set).  
- Store outside executable paths; validate paths (no `../`, no symlinks to sensitive dirs).

---

## 8. Performance Strategy

| Component   | Optimization              |
|------------|----------------------------|
| Embedding  | Batch chunks per chapter   |
| LLM        | Cache by question/summary/flashcard key |
| Reader     | Lazy load chapter content  |
| Vector DB  | Indexed by book_id/chapter_id; efficient top-k |
| Docker     | Multi-stage build; volumes for DBs |

---

## 9. Cost Strategy

- Send only **top-k** chunks to LLM (e.g. 5–10).  
- **Cache** all LLM responses (question, summary, flashcards).  
- Prefer **local** summarization where possible (e.g. extractive).  
- **Batch** generation (e.g. summary + flashcards in one request in Phase 2 if model supports it).  
- **Phase 4:** token/cost limiter and optional usage caps.

---

## 10. Risks and Mitigation

| Risk            | Mitigation                          |
|-----------------|-------------------------------------|
| Embedding slow  | Batch jobs; show “Indexing…” in UI  |
| Large books     | Chunk streaming; size limit + clear error |
| LLM cost        | Cache; top-k limit; token limiter   |
| UI lag          | Virtual scrolling; lazy chapters    |
| Docker size     | Multi-stage; volumes for data      |
| Invalid EPUB    | Validate early; reject with 400    |
| Secrets leak    | Env-only; redact in logs            |

---

## 11. Development Priority Order (Strict)

1. EPUB parser (upload + chunking)  
2. Embedding + vector store + similarity search  
3. Ask-question endpoint (search + LLM)  
4. Remote LLM integration (prompt, error handling)  
5. Basic UI (upload, reader, ask)  
6. Summaries (Phase 2)  
7. Flashcards (Phase 2)  
8. Progress tracking (Phase 2)  

**Do not build UI first.** Backend and RAG are the core value.

---

## 12. MVP Success Definition

MVP is complete when:

- [ ] Upload book works (validated, bounded).  
- [ ] Reading chapters works.  
- [ ] Ask question works.  
- [ ] Answers reference book content (and preferably show sources).

Everything else is iteration.

---

## 13. Review Card (Security / Quality)

Before considering MVP done, confirm:

- **Threat snapshot:** Upload (malicious file), user input (injection), LLM output (no raw secrets).  
- **Validation:** All inputs validated and bounded; reject on failure.  
- **Secrets:** From env only; not in code or logs.  
- **Auth/session:** Out of scope for MVP; add in Phase 4 if needed.  
- **Logging:** Structured; no credentials or PII.  
- **Files:** Type/size checks; paths validated; store outside executable paths.  
- **Dependencies:** Pinned versions; documented; no high-risk unused packages.

---

## Next Step

Use this plan to generate the **project folder structure and starter code skeleton** (backend + minimal frontend) so you can start coding Phase 1 immediately.
