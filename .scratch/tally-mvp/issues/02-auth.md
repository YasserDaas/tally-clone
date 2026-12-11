# 02: Email + password auth

Status: resolved
Blocked by: 01

## What to do

- Sign-up, sign-in and sign-out pages using Better Auth email + password. Keep the forms clean and shadcn-styled, and show inline errors.
- A route guard: `/forms/*` and `/` (dashboard) require a session and redirect to sign-in when there isn't one.
- A tRPC `protectedProcedure` that rejects calls without a session.

## Done when

- A user can sign up, reload and stay signed in, then sign out.
- A Vitest test: a protected procedure without a session returns UNAUTHORIZED.

## Comments

Resolved on `tally-mvp` (merge eedee2f). Sign-up/reload/sign-out checked in the browser; UNAUTHORIZED Vitest test passes.
