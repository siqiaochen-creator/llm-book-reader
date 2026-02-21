export interface Book {
  book_id: string;
  title: string;
  uploaded_at: number;
}

export interface ChapterMeta {
  chapter_id: string;
  book_id: string;
  title: string;
  order: number;
}

export interface ChapterContent extends ChapterMeta {
  content: string;
}

export interface QuestionSource {
  chapter_id: string;
  snippet: string;
  position: number;
}

export interface QuestionResponse {
  answer: string;
  sources: QuestionSource[];
}

export interface SummaryResponse {
  summary: string;
  key_ideas: string[];
}
