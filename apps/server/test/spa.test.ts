import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";

import { spa } from "../src/spa";

// Seam: a Hono app with API routes registered first and the SPA mounted last,
// exactly how src/index.ts composes them (ADR-0001).
let base: string;
let dir: string;
let app: Hono;

beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), "spa-"));
  dir = join(base, "web");
  mkdirSync(join(dir, "assets"), { recursive: true });
  writeFileSync(join(dir, "index.html"), "<html>app-shell</html>");
  writeFileSync(join(dir, "assets", "main-abc.js"), "console.log(1)");
  writeFileSync(join(base, "secret.txt"), "secret");
  app = new Hono();
  app.get("/trpc/ping", (c) => c.json({ ok: true }));
  app.get("/api/auth/ok", (c) => c.json({ ok: true }));
  app.use("*", spa(dir));
});

afterAll(() => rmSync(base, { recursive: true, force: true }));

test("deep links like /sign-in return the app shell", async () => {
  const res = await app.request("/sign-in");
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("<html>app-shell</html>");
  expect(res.headers.get("content-type")).toContain("text/html");
});

test("root returns the app shell", async () => {
  expect(await (await app.request("/")).text()).toBe("<html>app-shell</html>");
});

test("static assets are served as files", async () => {
  const res = await app.request("/assets/main-abc.js");
  expect(res.status).toBe(200);
  expect(await res.text()).toBe("console.log(1)");
  expect(res.headers.get("cache-control")).toContain("immutable");
});

test("registered API routes still win", async () => {
  expect(await (await app.request("/trpc/ping")).json()).toEqual({ ok: true });
  expect(await (await app.request("/api/auth/ok")).json()).toEqual({ ok: true });
});

test("unknown API paths 404 instead of returning the app shell", async () => {
  expect((await app.request("/api/nope")).status).toBe(404);
  expect((await app.request("/trpc/nope")).status).toBe(404);
});

test("missing files with an extension 404", async () => {
  expect((await app.request("/assets/missing.js")).status).toBe(404);
});

test("path traversal does not escape the web root", async () => {
  const res = await app.request("/..%2fsecret.txt");
  expect(await res.text()).not.toBe("secret");
});
