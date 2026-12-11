import { afterAll, beforeAll, expect, test } from "bun:test";
import { resolve } from "node:path";
import { createServer, type ViteDevServer } from "vite";

// Seam: the web dev server's origin. The real Hono server runs as a child process (as in
// `bun dev`); the pool connects lazily, so the probed endpoints work without a database.
let apiPort: number;
let api: Bun.Subprocess;
let vite: ViteDevServer;
let webOrigin: string;

async function freePort() {
  const probe = Bun.serve({ port: 0, fetch: () => new Response() });
  const port = probe.port!;
  await probe.stop(true);
  return port;
}

async function waitFor(url: string) {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url);
      return;
    } catch {
      await Bun.sleep(100);
    }
  }
  throw new Error(`${url} never came up`);
}

beforeAll(async () => {
  apiPort = await freePort();
  api = Bun.spawn(["bun", "run", "src/index.ts"], {
    cwd: resolve(import.meta.dir, "../../server"),
    env: {
      ...process.env,
      PORT: String(apiPort),
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://postgres:password@localhost:1/unused",
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-0123",
      BETTER_AUTH_URL: "http://localhost:5173",
      CORS_ORIGIN: "http://localhost:5173",
    },
    stdout: "ignore",
    stderr: "ignore",
  });
  await waitFor(`http://localhost:${apiPort}/`);

  process.env.SERVER_URL = `http://localhost:${apiPort}`;
  vite = await createServer({
    root: resolve(import.meta.dir, ".."),
    server: { port: 0 },
    logLevel: "silent",
  });
  await vite.listen();
  const address = vite.httpServer!.address();
  if (!address || typeof address === "string") throw new Error("vite has no port");
  webOrigin = `http://localhost:${address.port}`;
});

afterAll(async () => {
  await vite?.close();
  api?.kill();
});

test("tRPC health procedure answers through the web dev server's /trpc proxy", async () => {
  const res = await fetch(`${webOrigin}/trpc/healthCheck`);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ result: { data: "OK" } });
});

test("Better Auth answers through the /api proxy", async () => {
  const res = await fetch(`${webOrigin}/api/auth/ok`);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});
