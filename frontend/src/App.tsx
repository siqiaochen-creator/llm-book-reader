import { Routes, Route, Link } from "react-router-dom";
import Books from "./pages/Books";
import Reader from "./pages/Reader";
import Study from "./pages/Study";

function NotFound() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <h1 className="text-xl font-semibold text-zinc-200 mb-2">Page not found</h1>
      <p className="text-zinc-500 text-sm mb-4">
        Chapters live inside a book. Open a book from the library to read and see its chapters.
      </p>
      <Link to="/" className="text-blue-400 hover:text-blue-300">
        ← Back to Books
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Books />} />
      <Route path="/reader/:bookId" element={<Reader />} />
      <Route path="/study/:bookId/:chapterId" element={<Study />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
