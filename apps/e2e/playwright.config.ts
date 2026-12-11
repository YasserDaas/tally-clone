import { defineConfig } from "@playwright/test";

// BASE_URL: the origin serving the app (Vite dev server, production image, or the live URL).
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
  },
});
