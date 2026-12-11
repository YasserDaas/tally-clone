import { expect, test } from "bun:test";

import { shareUrl } from "../src/components/form-header";

test("share link uses the first 8 characters of the Form id", () => {
	expect(shareUrl("https://app.example", "3f2a9c1e-0000-4000-8000-000000000000")).toBe(
		"https://app.example/f/3f2a9c1e"
	);
});
