# 01: Scaffold the monorepo

Status: resolved
Spec: ../spec.md

## What to do

- Run the Better-T-Stack command from the spec with `--dry-run` first. Confirm it won't overwrite `AGENTS.md`, `CLAUDE.md`, `.claude/`, `docs/`, `GLOSSARY.md` or `.scratch/`. Then run it for real into the repo root and `bun install`.
- Make sure the React Router app builds as a static SPA (set `ssr: false` if needed).
- Add a Vite dev proxy for `/api` and `/trpc` to the Hono server, and point the client's tRPC and auth base URLs at the same origin (relative paths).
- `bun db:start` brings up Postgres, and the Drizzle schema push/migrate works.

## Done when

- `bun dev` serves the web app, and calling a tRPC health procedure through the proxy succeeds.
- `bun run build` and `oxlint` pass.

## Comments

Resolved on integration branch `tally-mvp` (merge 69f9a5f). Build, oxlint and the dev-proxy health check pass.
