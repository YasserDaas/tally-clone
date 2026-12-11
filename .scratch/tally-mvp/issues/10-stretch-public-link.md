# 10: (Stretch) Public link and Submissions

Status: needs-triage
Blocked by: 09

## What to do

- `/f/:id`: public, no login, reusing the Preview rendering with a real submit.
- A `submissions` table (`id, form_id, answers jsonb keyed by block id, created_at`) and a public `submissions.create`.
- Owner view: a responses table per Form (one column per Field block).

Only start this once 09 is live.
