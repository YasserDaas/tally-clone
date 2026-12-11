# 07: Preview

Status: resolved
Blocked by: 06
ADR: docs/adr/0003-preview-on-readonly-blocknote.md

## What to do

- `/forms/:id/preview`: the same document in BlockNote with `editable = false`.
- Every Field block renders real inputs when `!editor.isEditable`.
- Answers live in a React context keyed by block id, never written to the document.
- A Submit button validates required fields and email/number formats and shows errors inline. On success it shows "Preview — responses aren't saved".
- Watch for focus and keyboard fights with ProseMirror (use `contentEditable={false}` wrappers and stop propagation). If it can't be contained, raise it before switching approach (see the ADR).

## Done when

- Every input type can be filled in and keeps its value. A required empty field blocks submit with an inline error. Typing in Preview never changes the saved Form.

## Comments

Resolved on `tally-mvp` (merge 5b8489a). All inputs fillable, required/format errors inline, saved Form byte-identical after preview.
