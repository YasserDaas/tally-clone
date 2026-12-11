import { redirect } from "react-router";

import { authClient } from "@/lib/auth-client";

async function fetchSession(request: Request) {
  const { data } = await authClient.getSession({ fetchOptions: { signal: request.signal } });
  return data;
}

/** Route guard: returns the session user or redirects to sign-in. */
export async function requireSession(request: Request) {
  const session = await fetchSession(request);
  if (!session) throw redirect("/sign-in");
  return session;
}

/** For the auth pages: bounce already-signed-in users to the dashboard. */
export async function redirectIfSignedIn(request: Request) {
  if (await fetchSession(request)) throw redirect("/");
  return null;
}
