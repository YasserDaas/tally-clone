# Spec: Tally-style form builder MVP

Source: Systeme.io "Product Engineer" test assignment. Spec settled in a grilling session on 2026-12-11.

## Goal

A working, deployed MVP of a simplified [Tally](https://tally.so) form builder, delivered "as if to a client". Reviewers sign in with demo credentials (or sign up) and create a form themselves.

Budget: **1–2 days**. Prefer a narrow scope that is finished well over a broad one with rough edges.

## Deliverables (from the brief)

1. Live URL + demo login credentials.
2. Public GitHub repo link. The remote is created later, by the user. The local branch stays `master`.
3. Agent session logs. **The user collects and sends these separately. Nothing log-related goes in the repo.**
4. Short write-up: what the service is, how it works, which features and why, what comes next. This lives in `README.md`.

## Scope

### In

- **Auth**: email + password sign-up, sign-in, sign-out (Better Auth). Open sign-up stays enabled.
- **Demo account**: seeded user with 2–3 sample forms that use every block type.
- **Dashboard**: list your Forms (title, last edited), with Create, Open, Delete and Duplicate actions.
- **Editor**: Tally-style document editor built on BlockNote, with a `/` slash menu to insert blocks.
    - Form title: a large input above the editor, stored in `forms.title`. It is separate from the blocks.
    - Content blocks: heading, paragraph (BlockNote built-ins).
    - Field blocks: short answer, long answer, email, number, multiple choice, checkboxes, dropdown.
    - Debounced **autosave** with a "Saving…/Saved" indicator. There is no Save button.
- **Preview** at `/forms/:id/preview`: the form rendered as a respondent sees it, with real inputs and required-field validation. Submitting **does not save anything**; a notice says "Preview — responses aren't saved".

### Out (v1)

Payments, OAuth, magic links, file upload, date, rating, signature, conditional logic, multi-page forms, analytics, email notifications.

### Stretch (only after the live deploy works) — done (tickets 11-14)

Public share link `/f/:id` (no login) → stored submissions → a responses table per form in the dashboard. It reuses the Preview rendering with a real submit.

## Editing a Field block

- **Label**: the block's inline content, typed directly.
- **Placeholder**: typed into the greyed stand-in input (block prop).
- **Options** (multiple choice / checkboxes / dropdown): editable rows inside the block. Enter adds an option; Backspace on an empty row removes it.
- **Required**: a toggle in a small hover toolbar on the block. When it is on, a red `*` appears after the label.

## Preview mechanics (see ADR-0003)

- Each custom Field block renders in two modes, chosen by `editor.isEditable`:
    - **edit**: label editing plus a greyed fake input
    - **preview**: a real `<input>` / `<textarea>` / radio / checkbox / `<select>`
- Preview mounts the same BlockNote document with `editable = false`.
- Answers live in a React context keyed by block id, **outside** the BlockNote document. Filling in the preview never mutates the Form.
- A Submit button below the editor validates required fields (plus email/number format) and marks errors inline. On success it shows the preview notice.

## Stack

Scaffolded with Better-T-Stack, into the repo root:

```bash
bun create better-t-stack@latest . \
  --frontend react-router --backend hono --runtime bun --api trpc \
  --auth better-auth --payments none --database postgres --orm drizzle \
  --db-setup docker --package-manager bun --no-git \
  --web-deploy none --server-deploy docker --no-install \
  --addons evlog oxlint turborepo --examples none \
  --directory-conflict merge
```

Run it with `--dry-run` first and confirm it does not overwrite `AGENTS.md`, `CLAUDE.md`, `.claude/`, `docs/` or `.scratch/`. Project name: `tally-clone`.

| Concern        | Choice                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------- |
| Monorepo       | Bun workspaces + Turborepo (Better-T-Stack layout: `apps/web`, `apps/server`, `packages/*`)        |
| Frontend       | React Router (static SPA, `ssr: false` if the template does server rendering), Tailwind, shadcn/ui |
| Editor         | BlockNote with `@blocknote/shadcn`                                                                 |
| API            | Hono on Bun + tRPC (TanStack Query on the client)                                                  |
| Auth           | Better Auth, email + password, cookie sessions                                                     |
| DB             | Postgres + Drizzle. Local: Docker (`bun db:start`). Prod: Railway Postgres                         |
| Lint / logging | oxlint, evlog                                                                                      |
| Tests          | Vitest (API + schema, against the Docker Postgres) + one Playwright smoke test                     |

## Hosting and routing (see ADR-0001)

One Railway service built from `apps/server/Dockerfile`. The image also builds `apps/web`, and Hono serves it. All traffic goes to a single origin:

- `/api/auth/*` → Better Auth
- `/trpc/*` → tRPC
- everything else → SPA static files, falling back to `index.html`

In local dev, Vite proxies `/api` and `/trpc` to the Hono server, so dev is same-origin too. The cookie config is the same in both environments, with no CORS and no cross-host `VITE_SERVER_URL`. The compose `web`/nginx service is not used in production.

## Data model (see ADR-0002)

- Better Auth tables (`user`, `session`, `account`, `verification`).
- `forms`: `id`, `owner_id → user.id`, `title`, `content jsonb`, `created_at`, `updated_at`.
    - `content` is the BlockNote block array, stored as-is.
    - Every write is validated by a zod schema in `packages/api` that describes our custom Field blocks.
- Every form procedure checks `owner_id = session.user.id`.

## Testing

- **Vitest**: auth guard on form procedures, form CRUD, ownership checks (user A cannot read or update B's Form), rejection of an invalid `content`, duplicate.
- **Playwright smoke test** (local and against the live URL): sign up → create Form → add a Field block → reload → it persists → open Preview → a required error shows.

## Build order

See `issues/`. Deploy third, to reduce the risk around Docker, static serving and cookies before any features exist.
