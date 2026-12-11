# 0004: Publishing snapshots the Form

Status: accepted (2026-12-11)

## Context

The Editor autosaves every change into `forms.content`. If respondents were served `content` directly, they would see half-typed labels and half-built Field blocks while the owner edits. The columns of the Submissions table would also change with every keystroke.

## Decision

Publishing copies the Form. "Publish" writes `published_title`, `published_content` and `published_at` from the current `title` and `content`. The Public link (`/f/:id`) serves only that snapshot, and Submissions are validated against it.

- Edits after publishing stay drafts. The owner sees "Unpublished changes" while `updated_at > published_at`, and publishing again replaces the snapshot.
- "Unpublish" sets `published_at` to null. The snapshot and the Submissions are kept, and publishing again keeps the same URL.
- The public id is the first 8 hex characters of the Form's uuid. It is resolved with a range on the primary key (`id BETWEEN '<prefix>-0000-…' AND '<prefix>-ffff-…'`), so no extra column is needed. A unique index on `left(id::text, 8)` keeps prefixes unique; creating or duplicating a Form inserts with `ON CONFLICT DO NOTHING` and draws a new uuid when the prefix is taken.
- Answers are keyed by block id (ADR-0002). The Submissions table takes its columns from the current snapshot, in document order. Answers to Field blocks that were removed before a later publish stay in the database but are not shown.

## Consequences

- Respondents never see a Form mid-edit, and the owner chooses when changes go live.
- Three extra columns on `forms`, plus a "Publish" step the owner has to remember after editing.
- A uuid prefix is not unique on its own. The unique prefix index enforces it in the database, so concurrent inserts cannot collide.
- Showing answers to removed Field blocks would mean storing a label snapshot with each Submission. That is deferred.
