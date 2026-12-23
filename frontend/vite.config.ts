import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The website runs on port 5173 and the API on port 3000.
// Requests to /api/... are forwarded to the API, so the browser
// sees one address and no CORS setup is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
