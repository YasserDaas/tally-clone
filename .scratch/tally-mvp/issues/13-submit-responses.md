# 13: Respondents submit the Published form

Status: resolved
Blocked by: 12
ADR: docs/adr/0004-publishing-snapshots-the-form.md, docs/adr/0002-form-content-as-jsonb.md

## What to do

- Migration: `submissions (id uuid pk, form_id uuid → forms.id on delete cascade, answers jsonb, created_at timestamptz default now())`, indexed on `(form_id, created_at)`.
- Move `validateAnswers`/`collectFields` (and the React-free `field-types` they depend on) out of `apps/web/src/editor/` into code that the web app and `packages/api` can both import. Pick a shared location, for example a new `packages/forms`. Web Preview keeps working unchanged.
- Extend server-side validation beyond what Preview checks:
    - reject block ids that are not Field blocks of the snapshot
    - a multiple choice or dropdown answer must be one of its Options
    - checkbox answers must be a subset of the Options
    - zod caps the answer length (for example 10k chars per text answer and 100 checkbox items)
- `submissions.create({ shortId, answers })` is a `publicProcedure`:
    - resolve the Form as in 12
    - reject if the Form isn't published
    - validate against `published_content`
    - insert the Submission
    - return BAD_REQUEST with per-block errors on failure
- `/f/:id`:
    - Submit runs the shared validation on the client
    - if the client check passes, call `submissions.create`
    - show server errors inline per block
    - on success, replace the Form with "Thanks! Your response was submitted."
- No dedupe and no respondent tracking (no IP, no cookie), and no rate limiting (out of scope).

## Done when

- Vitest:
    - a valid submission is stored with answers keyed by block id
    - a missing required answer is rejected, and so are a bad email/number, an unknown Option, an unknown block id, and an oversized answer
    - submitting to an unpublished or unknown Form fails
    - the same respondent can submit twice
    - deleting the Form deletes its Submissions
- The validator unit tests (moved from `apps/web/test/validation.test.ts`) pass in their new home.

## Comments

- Added `packages/forms` (`@tally-clone/forms`: `field-types`, `validation`) shared by web and API; validator tests moved there. The validator now also rejects unknown block ids, answers outside the Options, wrong answer shapes and over-long answers (10k chars, 100 checkbox items).
- `submissions` table + `submissions.create` (own router file `routers/submissions.ts`). BAD_REQUEST carries per-block errors as `data.blockErrors` (tRPC errorFormatter in `packages/api/src/index.ts`).
- `/f/:id` has Submit with client validation, inline server errors and the thank-you state. Verified in a browser logged out against a source-built server.
