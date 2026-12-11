import { expect, test } from "bun:test";

import { formatSubmittedAt } from "../src/lib/format-submitted-at";

// Built from local-time parts so the test holds in any time zone.
test("formats like `Dec 11, 02:27 PM` in the viewer's local time", () => {
	expect(formatSubmittedAt(new Date(2026, 11, 11, 14, 27))).toBe("Dec 11, 02:27 PM");
});

test("pads the hour and day-of-month as shown, and handles midnight and noon", () => {
	expect(formatSubmittedAt(new Date(2026, 0, 5, 0, 5))).toBe("Jan 5, 12:05 AM");
	expect(formatSubmittedAt(new Date(2026, 6, 20, 12, 0))).toBe("Jul 20, 12:00 PM");
	expect(formatSubmittedAt(new Date(2026, 8, 3, 9, 41))).toBe("Sep 3, 09:41 AM");
});

test("accepts an ISO string", () => {
	const date = new Date(2026, 11, 11, 14, 27);
	expect(formatSubmittedAt(date.toISOString())).toBe("Dec 11, 02:27 PM");
});
