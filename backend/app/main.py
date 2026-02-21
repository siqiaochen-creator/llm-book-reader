from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.db import init_db
from app.routers import upload, books, question, summary


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="AI Reading App", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, tags=["upload"])
app.include_router(books.router, tags=["books"])
app.include_router(question.router, tags=["question"])
app.include_router(summary.router, tags=["summary"])

frontend_root = Path(__file__).resolve().parent.parent.parent / "frontend"
frontend_dist = frontend_root / "dist"
if frontend_dist.exists() and (frontend_dist / "index.html").exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")
elif frontend_root.exists():
    app.mount("/", StaticFiles(directory=str(frontend_root), html=True), name="frontend")


@app.get("/health")
def health():
    return {"status": "ok"}
