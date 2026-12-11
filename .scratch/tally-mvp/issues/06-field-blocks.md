# 06: Field blocks

Status: resolved
Blocked by: 05

## What to do

Custom BlockNote blocks (`createReactBlockSpec`) for: short answer, long answer, email, number, multiple choice, checkboxes, dropdown. All appear in the `/` menu under an "Inputs" group.

Edit-mode behaviour (from the spec):

- Label = inline content, typed directly.
- Placeholder = typed into the greyed stand-in input (a prop).
- Options = editable rows inside the block. Enter adds one; Backspace on an empty row removes it.
- Required = a toggle in a hover toolbar, with a red `*` after the label when on.

Finish the zod content schema so it matches these block specs exactly.

## Done when

- Every type can be inserted, configured and reloaded with its configuration intact.
- Vitest: the schema accepts every Field block with valid props and rejects bad ones (e.g. a choice block with no options).

## Comments

Resolved on `tally-mvp` (merge 88adf8e). All 7 Field blocks insert, configure and reload intact; schema tests pass.
