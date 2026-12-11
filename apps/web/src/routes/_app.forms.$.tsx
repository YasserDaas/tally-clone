import { pageTitle } from "@/lib/page-title";

// Placeholder so the session guard in `_app` covers every `/forms/*` URL (also unknown ones).
// Real form routes (`_app.forms.$id...`) take precedence over this splat.
export const meta = () => pageTitle("Not found");

export default function FormsNotFound() {
	return (
		<div className="container mx-auto max-w-3xl px-4 py-6">
			<h1 className="text-2xl font-semibold">Not found</h1>
		</div>
	);
}
