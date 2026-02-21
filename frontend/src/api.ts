import type { QuestionResponse, SummaryResponse } from "./types";

const BASE = "";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(BASE + path, {
    ...options,
    headers: { ...options?.headers },
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function listBooks(): Promise<{ books: { book_id: string; title: string; uploaded_at: number }[] }> {
  return request("/books");
}

export async function uploadBook(file: File): Promise<{
  book_id: string;
  title: string;
  chapters: { chapter_id: string; title: string; order: number }[];
}> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(BASE + "/upload", { method: "POST", body: form });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail ?? res.statusText);
  }
  return res.json();
}

export async function getChapters(bookId: string): Promise<{
  book_id: string;
  title: string;
  chapters: { chapter_id: string; title: string; order: number }[];
}> {
  return request(`/chapters/${encodeURIComponent(bookId)}`);
}

export async function getChapter(chapterId: string): Promise<{
  chapter_id: string;
  book_id: string;
  title: string;
  order: number;
  content: string;
}> {
  return request(`/chapter/${encodeURIComponent(chapterId)}`);
}

export async function askQuestion(bookId: string, question: string): Promise<QuestionResponse> {
  return request("/question", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ book_id: bookId, question }),
  });
}

export async function getSummary(bookId: string, chapterId: string): Promise<SummaryResponse> {
  return request("/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ book_id: bookId, chapter_id: chapterId }),
  });
}
