import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The website runs on port 5173 and the API on port 3000.
// Requests to /api/... are forwarded to the API, so the browser
// sees one address and no CORS setup is needed.
// Binance's public market data sends CORS headers, so the browser calls it directly.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": "/src" },
    },
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: env.API_TARGET || "http://localhost:3000",
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
