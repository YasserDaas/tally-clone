import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { varlockVitePlugin } from "@varlock/vite-integration";
import { defineConfig } from "vite";

// In dev the Hono server runs on its own port; proxying keeps the browser same-origin
// (ADR-0001), so cookies, auth and tRPC use relative URLs exactly as in production.
const serverUrl = process.env.SERVER_URL ?? "http://localhost:3000";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    entries: ["src/**/*.{ts,tsx}"],
  },
  server: {
    proxy: {
      "/api": { target: serverUrl, changeOrigin: false },
      "/trpc": { target: serverUrl, changeOrigin: false },
    },
  },
  plugins: [varlockVitePlugin({ ssrInjectMode: "auto-load" }), tailwindcss(), reactRouter()],
});
