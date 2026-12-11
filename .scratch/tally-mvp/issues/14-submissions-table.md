# 14: Owner sees each Form's Submissions

Status: resolved
Blocked by: 13
ADR: docs/adr/0004-publishing-snapshots-the-form.md

## What to do

- `submissions.list({ formId })` is owner-only. It returns:
    - the Field blocks of the current snapshot in document order (block id, label, type)
    - every Submission newest first (`id`, `createdAt`, `answers`), with no pagination
- `forms.list` also returns a submission count for each Form.
- Route `/forms/:id/submissions`, with a **Submissions** tab added to the shared header from 11:
    - Heading: "N submissions". No Completed/Partial tabs and no CSV.
    - Columns: **Submitted at**, in the viewer's local time and formatted like `Dec 11, 02:27 PM`, then one column per snapshot Field block, headed by its label.
    - Cells: text as-is, checkbox answers joined by `, `, and empty for no answer. Answers to Field blocks no longer in the snapshot are not shown.
    - Empty state: "No submissions yet", plus the share link if the Form is published.
- Dashboard: show "N submissions" on each Form.
- No deleting Submissions.
- README: replace "What comes next" with a short description of publishing and Submissions.
- Mark the stretch section in `spec.md` as done.

## Done when

- Vitest:
    - `list` returns columns from the snapshot, not the draft
    - Submissions come newest first
    - user B cannot list user A's Submissions
    - the counts in `forms.list` are correct
- Playwright smoke (`apps/e2e/tests/smoke.spec.ts`), extended:
    - publish the Form
    - open `/f/<id>` in a new logged-out context
    - submit an answer and see the thank-you screen
    - back as the owner, the answer appears as a row in Submissions

## Comments

- `submissions.list` (owner-only, NOT_FOUND for other users) returns snapshot Field columns (labels from inline content) and every Submission newest first; `forms.list` adds `submissionCount` via a left join + group by. Web: `/forms/:id/submissions` (file `_app.forms.$id_.submissions.tsx`), Submissions tab in `FormHeader`, pure formatters `formatSubmittedAt` and `formatAnswer` with unit tests, count on the dashboard. Smoke test extended end to end and passing against a source-built server.
