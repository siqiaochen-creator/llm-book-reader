import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getChapters, getChapter, askQuestion, getSummary } from "../api";
import type { ChapterMeta } from "../types";
import {
  DEMO_BOOK_ID,
  DEMO_BOOK_TITLE,
  DEMO_CHAPTERS,
  getDemoChapterContent,
  DEMO_SUMMARY,
  DEMO_KEY_IDEAS,
} from "../demoData";

const isDemo = (id: string | undefined) => id === DEMO_BOOK_ID;

export default function Reader() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const [bookTitle, setBookTitle] = useState("");
  const [chapters, setChapters] = useState<ChapterMeta[]>([]);
  const [currentChapterId, setCurrentChapterId] = useState<string | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState<{ summary: string; key_ideas: string[] } | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<string>("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookId) {
      navigate("/", { replace: true });
      return;
    }
    if (isDemo(bookId)) {
      setBookTitle(DEMO_BOOK_TITLE);
      setChapters(DEMO_CHAPTERS);
      setCurrentChapterId(DEMO_CHAPTERS[0].chapter_id);
      return;
    }
    getChapters(bookId)
      .then((data) => {
        setBookTitle(data.title || "Book");
        const list = (data.chapters ?? []).map((ch) => ({ ...ch, book_id: data.book_id }));
        setChapters(list);
        if (list.length) {
          setCurrentChapterId(list[0].chapter_id);
        }
      })
      .catch(() => navigate("/", { replace: true }));
  }, [bookId, navigate]);

  const loadChapter = useCallback(
    async (chapterId: string) => {
      if (!bookId) return;
      setCurrentChapterId(chapterId);
      setSummary(null);
      if (isDemo(bookId)) {
        const ch = DEMO_CHAPTERS.find((c) => c.chapter_id === chapterId);
        setChapterTitle(ch?.title ?? "Chapter");
        setContent(getDemoChapterContent(chapterId));
        return;
      }
      try {
        const data = await getChapter(chapterId);
        setChapterTitle(data.title);
        setContent(data.content ?? "");
      } catch {
        setContent("");
      }
    },
    [bookId]
  );

  useEffect(() => {
    if (currentChapterId) loadChapter(currentChapterId);
  }, [currentChapterId, loadChapter]);

  async function onSummary() {
    if (!bookId || !currentChapterId) return;
    setSummaryLoading(true);
    setSummary(null);
    if (isDemo(bookId)) {
      await new Promise((r) => setTimeout(r, 400));
      setSummary({ summary: DEMO_SUMMARY, key_ideas: DEMO_KEY_IDEAS });
      setSummaryLoading(false);
      return;
    }
    try {
      const data = await getSummary(bookId, currentChapterId);
      setSummary({ summary: data.summary, key_ideas: data.key_ideas ?? [] });
    } catch {
      setSummary({ summary: "Failed to load summary.", key_ideas: [] });
    } finally {
      setSummaryLoading(false);
    }
  }

  async function onAsk() {
    const q = question.trim();
    if (!q || !bookId) return;
    setQaError(null);
    setAnswer("");
    setQaLoading(true);
    if (isDemo(bookId)) {
      await new Promise((r) => setTimeout(r, 500));
      setAnswer("This is the demo. Upload a real EPUB and run the backend to get AI-powered answers grounded in your book.");
      setSources("Demo — no sources.");
      setQaLoading(false);
      return;
    }
    try {
      const data = await askQuestion(bookId, q);
      setAnswer(data.answer);
      setSources(
        (data.sources ?? [])
          .slice(0, 3)
          .map((s) => (s.snippet ?? "").slice(0, 80) + "…")
          .join(" | ")
      );
    } catch (e) {
      setQaError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setQaLoading(false);
    }
  }

  if (!bookId) return null;

  return (
    <div className="h-screen grid grid-cols-[220px_1fr_320px] gap-0">
      <aside className="bg-zinc-900 border-r border-zinc-800 overflow-y-auto flex flex-col p-3">
        <Link to="/" className="text-sm text-blue-400 hover:text-blue-300 mb-2">
          ← Books
        </Link>
        <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2 truncate" title={bookTitle}>
          {bookTitle}
        </h2>
        {isDemo(bookId) && (
          <p className="text-xs text-blue-400/90 mb-2">Demo — no backend</p>
        )}
        <nav className="flex-1">
          {chapters.map((ch) => (
            <button
              key={ch.chapter_id}
              type="button"
              className={`
                block w-full text-left px-3 py-2 rounded-md text-sm truncate
                ${currentChapterId === ch.chapter_id
                  ? "bg-blue-600 text-white"
                  : "text-zinc-300 hover:bg-zinc-800"}
              `}
              onClick={() => setCurrentChapterId(ch.chapter_id)}
            >
              {ch.title}
            </button>
          ))}
        </nav>
      </aside>

      <main className="bg-zinc-950 overflow-y-auto p-6">
        <h1 className="text-xl font-semibold text-zinc-100 mb-4">{chapterTitle || "Select a chapter"}</h1>
        <div className="text-zinc-300 whitespace-pre-wrap leading-relaxed">
          {content || ""}
        </div>
      </main>

      <aside className="bg-zinc-900 border-l border-zinc-800 overflow-y-auto flex flex-col p-4">
        <h2 className="text-sm font-semibold text-zinc-200 mb-3">Q&A</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm disabled:opacity-50"
            disabled={!currentChapterId || summaryLoading}
            onClick={onSummary}
          >
            {summaryLoading ? "Loading…" : "Summary"}
          </button>
          {currentChapterId && (
            <Link
              to={`/study/${bookId}/${currentChapterId}`}
              className="px-3 py-1.5 rounded-lg border border-zinc-600 text-zinc-300 hover:bg-zinc-800 text-sm"
            >
              Chapter study →
            </Link>
          )}
        </div>
        {summary && (
          <div className="mb-4 p-3 rounded-lg bg-zinc-800 text-sm">
            <p className="text-zinc-200">{summary.summary}</p>
            {summary.key_ideas.length > 0 && (
              <ul className="mt-2 pl-4 list-disc text-zinc-400 space-y-0.5">
                {summary.key_ideas.map((i, k) => (
                  <li key={k}>{i}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <textarea
          className="w-full min-h-[80px] rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 px-3 py-2 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Ask about the book…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button
          type="button"
          className="mt-2 w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm disabled:opacity-50"
          disabled={!question.trim() || qaLoading}
          onClick={onAsk}
        >
          {qaLoading ? "Asking…" : "Ask"}
        </button>
        {qaError && <p className="mt-2 text-sm text-red-400">{qaError}</p>}
        {answer !== null && answer !== "" && (
          <div className="mt-4 p-3 rounded-lg bg-zinc-800">
            <p className="text-zinc-200 text-sm whitespace-pre-wrap">{answer}</p>
            {sources && (
              <p className="mt-2 text-xs text-zinc-500">Sources: {sources}</p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
