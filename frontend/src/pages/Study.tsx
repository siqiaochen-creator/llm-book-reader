import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getSummary } from "../api";
import { DEMO_BOOK_ID, DEMO_SUMMARY, DEMO_KEY_IDEAS } from "../demoData";

const PLACEHOLDER_ITEMS = [
  { q: "What is the main argument of this chapter?", a: "Reveal in Reader by asking the same question." },
  { q: "Which details support that argument?", a: "Use the Q&A panel in the Reader with the chapter selected." },
];

const isDemo = (id: string | undefined) => id === DEMO_BOOK_ID;

export default function Study() {
  const { bookId, chapterId } = useParams<{ bookId: string; chapterId: string }>();
  const [summary, setSummary] = useState<{ summary: string; key_ideas: string[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  async function loadSummary() {
    if (!bookId || !chapterId) return;
    setLoading(true);
    setError(null);
    setSummary(null);
    if (isDemo(bookId)) {
      await new Promise((r) => setTimeout(r, 400));
      setSummary({ summary: DEMO_SUMMARY, key_ideas: DEMO_KEY_IDEAS });
      setLoading(false);
      return;
    }
    try {
      const data = await getSummary(bookId, chapterId);
      setSummary({ summary: data.summary, key_ideas: data.key_ideas ?? [] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load summary.");
    } finally {
      setLoading(false);
    }
  }

  function toggleReveal(i: number) {
    setRevealed((prev) => ({ ...prev, [i]: !prev[i] }));
  }

  if (!bookId || !chapterId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/" className="text-blue-400 hover:underline">← Books</Link>
        <p className="mt-4 text-zinc-500">Missing book or chapter.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <nav className="text-sm text-zinc-500 mb-6">
        <Link to="/" className="text-blue-400 hover:text-blue-300">Books</Link>
        <span className="mx-2">→</span>
        <Link to={`/reader/${bookId}`} className="text-blue-400 hover:text-blue-300">Reader</Link>
        <span className="mx-2">→</span>
        <span className="text-zinc-400">Chapter study</span>
      </nav>

      <section className="mb-8">
        <h2 className="text-lg font-semibold text-zinc-200 border-b border-zinc-700 pb-2 mb-3">
          Summary
        </h2>
        {!summary && !loading && !error && (
          <button
            type="button"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm"
            onClick={loadSummary}
          >
            Load summary
          </button>
        )}
        {loading && <p className="text-zinc-500 text-sm">Loading…</p>}
        {error && <p className="text-red-400 text-sm">{error}</p>}
        {summary && (
          <div className="p-4 rounded-xl bg-zinc-800 border border-zinc-700">
            <p className="text-zinc-200 leading-relaxed">{summary.summary}</p>
            {summary.key_ideas.length > 0 && (
              <ul className="mt-3 pl-5 list-disc text-zinc-400 space-y-1 text-sm">
                {summary.key_ideas.map((i, k) => (
                  <li key={k}>{i}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-zinc-200 border-b border-zinc-700 pb-2 mb-3">
          Questions &amp; review
        </h2>
        <p className="text-zinc-500 text-sm mb-4">
          Quiz and flashcards will appear here (Phase 2). Use the Reader to ask questions.
        </p>
        <div className="space-y-3">
          {PLACEHOLDER_ITEMS.map((item, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-zinc-800 border border-zinc-700"
            >
              <p className="font-medium text-zinc-200">{item.q}</p>
              <button
                type="button"
                className="mt-2 text-sm text-blue-400 hover:text-blue-300"
                onClick={() => toggleReveal(i)}
              >
                {revealed[i] ? "Hide answer" : "Show answer"}
              </button>
              {revealed[i] && (
                <p className="mt-2 pt-2 border-t border-zinc-700 text-zinc-400 text-sm">
                  {item.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
