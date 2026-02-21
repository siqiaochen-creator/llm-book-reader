import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { listBooks, uploadBook } from "../api";
import type { Book } from "../types";

export default function Books() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);

  const load = useCallback(async () => {
    try {
      const { books: list } = await listBooks();
      setBooks(list ?? []);
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleUpload(file: File | null) {
    if (!file || !file.name.toLowerCase().endsWith(".epub")) {
      setUploadError("Please select an EPUB file.");
      setUploadSuccess(null);
      return;
    }
    setUploadError(null);
    setUploadSuccess(null);
    setUploading(true);
    try {
      const data = await uploadBook(file);
      setUploadSuccess(`Added: ${data.title}`);
      load();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold text-zinc-100 mb-6">Books</h1>

      <label
        className={`
          block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
          ${drag ? "border-blue-500 bg-zinc-800/50" : "border-zinc-700 hover:border-zinc-600"}
        `}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) handleUpload(f);
        }}
      >
        <input
          type="file"
          accept=".epub,application/epub+zip"
          className="hidden"
          disabled={uploading}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f);
            e.target.value = "";
          }}
        />
        <span className="text-zinc-400">
          {uploading ? "Uploading…" : "Drop EPUB here or click to upload"}
        </span>
      </label>

      {uploadError && (
        <p className="mt-2 text-sm text-red-400">{uploadError}</p>
      )}
      {uploadSuccess && (
        <p className="mt-2 text-sm text-emerald-400">{uploadSuccess}</p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          className="px-4 py-2 rounded-xl border border-dashed border-blue-500/60 text-blue-400 hover:bg-blue-500/10 text-sm font-medium"
          onClick={() => navigate("/reader/demo")}
        >
          Try example (demo)
        </button>
      </div>

      {loading ? (
        <p className="mt-6 text-zinc-500">Loading…</p>
      ) : books.length === 0 ? (
        <p className="mt-6 text-zinc-500">No books yet. Upload an EPUB to start.</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.map((b) => (
            <button
              key={b.book_id}
              type="button"
              className="text-left p-4 rounded-xl bg-zinc-800/80 border border-zinc-700 hover:border-blue-500/60 hover:bg-zinc-800 transition-colors"
              onClick={() => navigate(`/reader/${b.book_id}`)}
            >
              <h2 className="font-medium text-zinc-100 truncate">{b.title || "Untitled"}</h2>
              <p className="mt-1 text-xs text-zinc-500">
                {new Date(b.uploaded_at * 1000).toLocaleDateString()}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
