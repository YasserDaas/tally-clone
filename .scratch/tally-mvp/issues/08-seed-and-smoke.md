# 08: Demo seed and Playwright smoke test

Status: ready-for-agent
Blocked by: 07, 03

## What to do

- `bun db:seed`: create the Demo account through Better Auth's sign-up API (credentials from env with defaults), plus 2–3 sample Forms ("Customer feedback", "Event RSVP", …) that together use every block type. Running it twice must not create duplicates.
- Playwright smoke test (`BASE_URL` configurable): sign up → create Form → add a Field block → reload → it persists → Preview → a required error shows.

## Done when

- The smoke test passes locally and against the live URL. The live DB is seeded.

## Comments

Local half done on `tally-mvp` (merge 38d431c): `bun db:seed` (idempotent, any DATABASE_URL) and Playwright smoke in apps/e2e (BASE_URL configurable), passing against dev and the prod image. Open: seed the live DB with a non-default DEMO_PASSWORD and run the smoke test with BASE_URL=<live url>.
