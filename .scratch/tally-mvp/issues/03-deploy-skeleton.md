# 03: Deploy the skeleton to Railway (single origin)

Status: ready-for-human
Blocked by: 02
ADR: docs/adr/0001-single-origin-railway-service.md

## What to do

- Change `apps/server/Dockerfile` so it also builds `apps/web`, and have Hono serve the static files with a fallback to `index.html` for unknown non-API paths.
- Run migrations on deploy (or as a documented one-off command).
- Railway: one service from the Dockerfile plus the Postgres add-on, with env vars (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`). **The human creates the Railway project and sets the secrets.** An agent can write a step-by-step guide (wizard) for this.

## Done when

- Sign-up and sign-in work on the live `*.up.railway.app` URL in Chrome and Safari.
- Deep-linking to an SPA route (e.g. `/sign-in`) and reloading returns the app, not a 404.

## Comments

Code done on `tally-mvp` (merge c6d4f2a): Dockerfile builds web, Hono serves SPA with index.html fallback, migrations run on container start, verified locally with the prod image. Wizard: `scripts/railway-setup.sh`. Open: human creates the Railway project + secrets and checks sign-up/sign-in and /sign-in reload on the live URL in Chrome and Safari.
