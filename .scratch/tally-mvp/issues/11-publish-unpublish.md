# 11: Publish and unpublish a Form

Status: needs-triage
Blocked by: none (replaces part of 10)
ADR: docs/adr/0004-publishing-snapshots-the-form.md

## What to do

- Migration (`bun run db:generate`, never push): add `published_title text`, `published_content jsonb` and `published_at timestamptz` (all nullable) to `forms`.
- `forms.publish({ id })`: copy `title`/`content` into the snapshot and set `published_at = now()`. `forms.unpublish({ id })`: set `published_at = null` and keep the snapshot. Both are owner-only.
- `forms.get` and `forms.list` return `publishedAt` and `hasUnpublishedChanges` (`published_at` is set and `updated_at > published_at`).
- Prefix guard: `forms.create` and `forms.duplicate` generate the uuid in code. While another Form has the same first 8 hex characters, generate a new one.
- `forms.duplicate` leaves the snapshot columns null, so the copy is an unpublished draft.
- A header shared by the Editor (and the Submissions page in 14):
    - an **Edit** tab (Submissions is added in 14)
    - **Publish** while unpublished, with "Unpublished changes" + **Publish** when there are draft edits, and **Unpublish** once published
    - **Copy share link** (`<origin>/f/<first 8 chars>`), shown only while published
- Dashboard: a **Published** / **Draft** badge on each Form.

## Done when

- Vitest:
    - publish snapshots both title and content
    - later edits change `content` but not `published_content`, and set `hasUnpublishedChanges`
    - unpublish keeps the snapshot
    - publishing again refreshes the snapshot
    - user B cannot publish or unpublish user A's Form
    - create/duplicate regenerate a uuid whose prefix collides (force the collision through an injectable id generator)
    - a duplicate is unpublished

## Comments
