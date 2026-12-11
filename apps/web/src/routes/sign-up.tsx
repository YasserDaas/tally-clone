import { AuthForm } from "@/components/auth-form";
import { redirectIfSignedIn } from "@/lib/session";

import type { Route } from "./+types/sign-up";

export const clientLoader = ({ request }: Route.ClientLoaderArgs) => redirectIfSignedIn(request);

export default function Page() {
  return <AuthForm mode="sign-up" />;
}
