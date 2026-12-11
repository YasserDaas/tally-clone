import type { Config } from "@react-router/dev/config";

export default {
  appDirectory: "src",
  // Static SPA: Hono serves build/client with an index.html fallback (ADR-0001).
  ssr: false,
} satisfies Config;
