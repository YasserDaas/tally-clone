# 0002: Form content stored as one JSONB document

Status: accepted (2026-12-11)

## Context

The editor (BlockNote) produces an ordered array of Blocks. Nothing queries individual Field blocks in v1.

## Decision

`forms.content` is a `jsonb` column that holds the BlockNote block array as-is. A zod schema in `packages/api` validates the custom Field blocks on every write. There is no per-field table.

## Consequences

- Saving is a single write, and autosave stays simple.
- The server never stores a malformed Form, but the zod schema must be kept in step with the custom block specs.
- If Submissions are built (stretch), Answers reference Field blocks by BlockNote block id.
