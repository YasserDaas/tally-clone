# 04: Forms table, CRUD and dashboard

Status: resolved
Blocked by: 02
ADR: docs/adr/0002-form-content-as-jsonb.md

## What to do

- Drizzle `forms` table: `id, owner_id → user.id, title, content jsonb, created_at, updated_at`.
- A zod schema for the Form content in `packages/api`. Allow the built-in BlockNote blocks through, and validate the Field blocks strictly (the full shape is finished in 06).
- tRPC procedures: `forms.list`, `get`, `create`, `update` (title and/or content), `delete`, `duplicate`. Every one checks ownership.
- Dashboard at `/`: a list of Forms (title, last edited, relative time) with Create (opens the new Form), Open, Delete (with a confirm step) and Duplicate. Include an empty state.

## Done when

- Vitest: CRUD, duplicate, rejection of invalid content, and user A cannot get/update/delete user B's Form.

## Comments

Resolved on `tally-mvp` (merge 92330bc). CRUD, duplicate, invalid-content and cross-user ownership tests pass.
