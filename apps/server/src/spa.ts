import { stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import type { MiddlewareHandler } from "hono";

const API_PREFIXES = ["/api", "/trpc"];

function isApiPath(path: string) {
  return API_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

async function fileAt(root: string, path: string) {
  const full = normalize(join(root, path));
  if (full !== root && !full.startsWith(root + sep)) return null;
  const info = await stat(full).catch(() => null);
  return info?.isFile() ? full : null;
}

/**
 * Serves the built SPA from `root`: real files as-is, any other non-API path falls back to
 * index.html so deep links work. Mount last, after the API routes (ADR-0001).
 */
export function spa(rootDir: string): MiddlewareHandler {
  const root = normalize(rootDir);
  return async (c, next) => {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") return next();
    let path: string;
    try {
      path = decodeURIComponent(c.req.path);
    } catch {
      return c.notFound();
    }
    if (isApiPath(path)) return next();

    const file = await fileAt(root, path);
    if (file) {
      const immutable = path.startsWith("/assets/");
      return new Response(Bun.file(file), {
        headers: {
          "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
        },
      });
    }
    // A missing file with an extension is a broken asset reference, not a route.
    if (extname(path)) return c.notFound();

    const index = await fileAt(root, "index.html");
    if (!index) return c.notFound();
    return new Response(Bun.file(index), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
    });
  };
}
