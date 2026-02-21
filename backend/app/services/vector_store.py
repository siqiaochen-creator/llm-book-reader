import chromadb
from chromadb.config import Settings
from app.config import CHROMA_DIR
from app.services.embedding_service import embed_batch
import uuid

_client = None
_coll = None


def _get_client():
    global _client
    if _client is None:
        CHROMA_DIR.mkdir(parents=True, exist_ok=True)
        _client = chromadb.PersistentClient(path=str(CHROMA_DIR), settings=Settings(anonymized_telemetry=False))
    return _client


def _get_collection():
    global _coll
    if _coll is None:
        _coll = _get_client().get_or_create_collection(
            "chunks",
            metadata={"description": "Book chunks"},
        )
    return _coll


async def add_chunks(book_id: str, chapter_id: str, chunks: list[str]):
    if not chunks:
        return
    coll = _get_collection()
    embeddings = await embed_batch(chunks)
    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [
        {"book_id": book_id, "chapter_id": chapter_id, "position": i}
        for i in range(len(chunks))
    ]
    coll.add(ids=ids, embeddings=embeddings, documents=chunks, metadatas=metadatas)


async def search(book_id: str, query: str, top_k: int = 8) -> list[dict]:
    from app.services.embedding_service import embed
    query_embedding = await embed(query)
    coll = _get_collection()
    results = coll.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where={"book_id": book_id},
        include=["documents", "metadatas"],
    )
    out = []
    if results["metadatas"] and results["documents"]:
        for meta, doc in zip(results["metadatas"][0], results["documents"][0]):
            out.append(
                {
                    "chapter_id": meta.get("chapter_id", ""),
                    "snippet": doc or "",
                    "position": meta.get("position", 0),
                }
            )
    return out
