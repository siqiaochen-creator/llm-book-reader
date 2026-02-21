/**
 * Mock data for the "Try example" demo (no backend required).
 */
export const DEMO_BOOK_ID = "demo";
export const DEMO_BOOK_TITLE = "Sample Book (demo)";

export const DEMO_CHAPTERS = [
  { chapter_id: "demo-ch1", book_id: DEMO_BOOK_ID, title: "Introduction", order: 0 },
  { chapter_id: "demo-ch2", book_id: DEMO_BOOK_ID, title: "Main ideas", order: 1 },
  { chapter_id: "demo-ch3", book_id: DEMO_BOOK_ID, title: "Conclusion", order: 2 },
];

const DEMO_CONTENT: Record<string, string> = {
  "demo-ch1": `Introduction

This is a sample chapter so you can try the app without uploading a book.

You can:
• Click chapters in the sidebar to switch
• Use "Summary" to see a demo summary
• Use "Chapter study" to try show/hide answers
• Ask a question (demo will return a placeholder; use a real book + backend for real answers)`,
  "demo-ch2": `Main ideas

In this demo, the content is static. Once you upload an EPUB and run the backend, you'll get real text, embeddings, and AI-powered Q&A and summaries.

The app uses local embeddings (sentence-transformers) and a remote LLM for answers.`,
  "demo-ch3": `Conclusion

Thanks for trying the AI Reading App. Upload your own EPUB from the Books page to get started for real.`,
};

export function getDemoChapterContent(chapterId: string): string {
  return DEMO_CONTENT[chapterId] ?? "No content.";
}

export const DEMO_SUMMARY = "This demo chapter shows how the reader and study views work. Upload a real EPUB and run the backend to get AI-generated summaries and Q&A.";
export const DEMO_KEY_IDEAS = [
  "The app supports EPUB upload and chapter-based reading.",
  "Summary and Q&A require the backend and an uploaded book.",
  "Chapter study lets you review with show/hide answers.",
];
