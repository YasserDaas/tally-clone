# Tally clone

A simplified [Tally](https://tally.so) form builder: write a form like a document, type `/` to insert inputs, and preview it exactly as a respondent would see it.

- **Live:** <LIVE_URL>
- **Demo account:** `demo@example.com` / `<DEMO_PASSWORD>` (it comes with two sample forms). You can also sign up with your own email and password.

## What it does

- **Auth**: email and password sign-up, sign-in and sign-out (Better Auth).
- **Dashboard**: lists your forms with title and last edited time. You can create, open, duplicate and delete forms.
- **Editor**: a document-style editor built on BlockNote. The title sits above the blocks. Content blocks are heading and paragraph. Field blocks are short answer, long answer, email, number, multiple choice, checkboxes and dropdown. Each field has a label, an optional placeholder, editable options for the choice types, and a required toggle.
- **Autosave**: edits are saved automatically after a short pause, with a Saving / Saved indicator and a retry on failure. There is no Save button.
- **Preview** (`/forms/:id/preview`): the form rendered with working inputs and validation (required, email and number formats). Submitting saves nothing, and a notice says so.

## How it works

A Bun monorepo: React Router app (`apps/web`), Hono + tRPC API (`apps/server`, logic in `packages/api`), Drizzle on PostgreSQL (`packages/db`), Better Auth (`packages/auth`), shared shadcn/ui (`packages/ui`) and a Playwright smoke test (`apps/e2e`).

Design decisions are recorded as ADRs:

- [0001: one Railway service on a single origin](docs/adr/0001-single-origin-railway-service.md). Hono serves both the API and the built SPA, which keeps login cookies same-site.
- [0002: form content stored as one JSONB document](docs/adr/0002-form-content-as-jsonb.md)
- [0003: Preview renders the form with read-only BlockNote](docs/adr/0003-preview-on-readonly-blocknote.md). The editor and the preview can't drift apart.

Terms are defined in [GLOSSARY.md](GLOSSARY.md).

## Publishing and Submissions

- **Publish**: the Editor header has Publish and Unpublish. Publishing snapshots the title and content (ADR-0004), so later edits stay drafts ("Unpublished changes") until you publish again.
- **Public link** (`/f/:id`): anyone can fill in a Published form without logging in. Answers are validated against the snapshot, and the respondent sees a thank-you screen.
- **Submissions** (`/forms/:id/submissions`): a table per form, newest first, with Submitted at (your local time) and one column per Field block of the snapshot. The dashboard shows each form's submission count.

## Run locally

Requires [Bun](https://bun.sh) and Docker (for PostgreSQL).

```bash
bun install
cp apps/server/.env.example apps/server/.env   # then set BETTER_AUTH_SECRET (32+ chars)
cp apps/web/.env.example apps/web/.env
bun db:start        # Postgres via docker compose; set POSTGRES_PORT if 5432 is taken
bun db:push         # apply the schema
bun db:seed         # optional: Demo account and sample forms (needs DATABASE_URL, see below)
bun dev             # web on http://localhost:5173, API on http://localhost:3000
```

The first page load after a fresh install can show a blank "Loading..." while Vite optimises dependencies; reload once.

If you change `POSTGRES_PORT`, update the port in `DATABASE_URL` in `apps/server/.env` to match. `bun db:stop` / `bun db:down` stop the database.

### Seeding

```bash
DATABASE_URL=postgresql://postgres:password@localhost:5432/tally-clone bun db:seed
```

Creates the Demo account and the sample forms. It is safe to run repeatedly and never overwrites existing forms. Override the account with `DEMO_EMAIL`, `DEMO_PASSWORD` and `DEMO_NAME` (defaults: `demo@example.com`, `demo-password-1234`, `Demo`). The schema must already be applied.

### Tests

```bash
bun run test            # unit and API tests (the API tests need the Postgres from `bun db:start`)
bun run check-types
```

Smoke test (Playwright, against a running app):

```bash
bunx --cwd apps/e2e playwright install chromium   # first time only
BASE_URL=http://localhost:5173 bun run --cwd apps/e2e smoke
```

## Deploy

Deployed as one Railway service plus Railway Postgres. `scripts/railway-setup.sh` is an interactive wizard that walks through the Railway setup and the required environment variables. The container applies database migrations on start.

## Agent session logs

Sent separately.
