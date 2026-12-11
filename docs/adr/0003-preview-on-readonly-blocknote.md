# 0003: Preview renders the Form with read-only BlockNote

Status: accepted (2026-12-11)

## Context

Preview needs real, working inputs. The alternative was a separate renderer that walks the block JSON. It was rejected in favour of reusing the editor's block specs, so that the Editor and Preview always look the same.

## Decision

Each custom Field block renders in two modes, chosen by `editor.isEditable`: edit (label editing plus a greyed fake input) or preview (real inputs). Preview mounts the Form with `editable = false`. Answers live in a React context keyed by block id, outside the BlockNote document. A Submit button below the editor validates required fields and shows "Preview — responses aren't saved".

## Consequences

- One block spec per field type covers both modes.
- Interactive inputs inside a read-only editor may fight BlockNote/ProseMirror over focus, selection and key handling. Contain this with `contentEditable={false}` wrappers and by stopping event propagation. If it gets out of hand, fall back to the separate renderer.
- The stretch public link reuses Preview, with a real submit.
