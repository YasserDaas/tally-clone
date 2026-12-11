# 05: Editor page with autosave

Status: resolved
Blocked by: 04

## What to do

- `/forms/:id`: a large title input above a BlockNote editor (`@blocknote/shadcn`), styled like Tally's clean centred page.
- The `/` slash menu offers headings and paragraphs (Field blocks come in 06). Trim the default menu to what we support.
- Debounced autosave (~800ms) of title and content through `forms.update`, with a "Saving…/Saved" indicator and an error state if a save fails.
- Header: back to the dashboard, and a Preview button (the route is built in 07).

## Done when

- Edit, reload, and the changes persist. Fast typing doesn't send a request on every keystroke.

## Comments

Resolved on `tally-mvp` (merge edd17f2). Edits persist across reload; ~70 keystrokes produced 2 saves.
