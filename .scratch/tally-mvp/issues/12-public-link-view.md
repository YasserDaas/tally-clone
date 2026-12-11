# 12: Public link shows the Published form

Status: resolved
Blocked by: 11
ADR: docs/adr/0004-publishing-snapshots-the-form.md, docs/adr/0003-preview-on-readonly-blocknote.md

## What to do

- `public.getForm({ shortId })` is a `publicProcedure`:
    - `shortId` must match `/^[0-9a-f]{8}$/`. Anything else returns NOT_FOUND without a DB query.
    - Resolve with a range on the primary key (`id BETWEEN '<p>-0000-0000-0000-000000000000' AND '<p>-ffff-ffff-ffff-ffffffffffff'`).
    - Return only `{ title: published_title, content: published_content }`, never the draft or the owner.
    - If the Form is missing or was never published, return NOT_FOUND. If it is unpublished but has a snapshot, return a distinct "closed" result so the page can say so.
- Route `/f/:id` outside the `_app` layout, so no session is needed. It is standalone: no app header or user menu.
- Render the snapshot with read-only BlockNote and the Preview inputs (reuse `FormEditor` + `PreviewContext`). Respondents see no "Preview" label and no "Back to editor".
- States: loading skeleton, "Form not found", and "This form is not accepting responses".
- Submit is wired up in 13. Until then, the button is absent or disabled.

## Done when

- Vitest:
    - `getForm` returns the snapshot, not the draft
    - an unknown prefix, a malformed id, or a never-published Form returns NOT_FOUND
    - an unpublished Form returns "closed"
    - it works with no session
- The page works logged out in a fresh browser profile.

## Comments

- Done. `public.getForm({ shortId })` returns `{ status: "open", title, content }` (snapshot only), `{ status: "closed" }` for an unpublished Form, NOT_FOUND otherwise. Prefix resolution lives in `packages/api/src/form-lookup.ts` (`findFormByShortId`, `idPrefixRange`) for ticket 13 to reuse. Page is `apps/web/src/routes/f.$id.tsx` (standalone via `handle = { standalone: true }`, which hides the root header), sharing `FormView` with Preview. Verified logged out in the browser against a source-built server.
