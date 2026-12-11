import { AuthForm } from "@/components/auth-form";
import { redirectIfSignedIn } from "@/lib/session";

import type { Route } from "./+types/sign-up";
import { pageTitle } from "@/lib/page-title";

export const clientLoader = ({ request }: Route.ClientLoaderArgs) => redirectIfSignedIn(request);

export const meta = () => pageTitle("Sign up");

export default function Page() {
	return <AuthForm mode="sign-up" />;
}
