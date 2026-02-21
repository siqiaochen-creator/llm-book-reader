import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/upload": "http://localhost:8000",
      "/books": "http://localhost:8000",
      "/chapters": "http://localhost:8000",
      "/chapter": "http://localhost:8000",
      "/question": "http://localhost:8000",
      "/summary": "http://localhost:8000",
      "/health": "http://localhost:8000",
    },
  },
});
