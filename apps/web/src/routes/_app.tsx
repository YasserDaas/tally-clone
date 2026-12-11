import { Outlet } from "react-router";

import { requireSession } from "@/lib/session";

import type { Route } from "./+types/_app";

// Pathless layout: everything nested here (dashboard `/`, `/forms/*`) requires a session.
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const { user } = await requireSession(request);
  return { user };
}

export default function ProtectedLayout() {
  return <Outlet />;
}
