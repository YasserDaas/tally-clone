# 0001: One Railway service on a single origin

Status: accepted (2026-12-11)

## Context

The SPA and the Hono API could be deployed separately, e.g. the web app on Cloudflare Workers and the API on Railway. `*.workers.dev` and `*.up.railway.app` are both on the Public Suffix List, so the browser would treat them as cross-site. Better Auth's session cookie would need `SameSite=None`, and Safari, as well as Chrome when it blocks third-party cookies, could silently break login for the reviewers. No custom domain is available.

## Decision

Deploy a single Railway service from `apps/server/Dockerfile`. The image also builds `apps/web`, and Hono serves the static SPA with a fallback to `index.html`. `/api/auth/*` and `/trpc/*` are handled by the API. The database is Railway Postgres. In dev, Vite proxies `/api` and `/trpc` so the setup is same-origin there too.

## Consequences

- No CORS, and the cookie config is the same in dev and prod.
- We maintain a little custom static-serving and Dockerfile wiring that Better-T-Stack doesn't generate.
- The compose `web`/nginx service is unused in production.
