import { expect, test } from "bun:test";

import { relativeTime } from "../src/lib/relative-time";

const now = new Date("2026-12-11T12:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

test("formats how long ago a Form was edited", () => {
  expect(relativeTime(ago(10_000), now)).toBe("just now");
  expect(relativeTime(ago(5 * 60_000), now)).toBe("5 minutes ago");
  expect(relativeTime(ago(3 * 3600_000), now)).toBe("3 hours ago");
  expect(relativeTime(ago(24 * 3600_000), now)).toBe("yesterday");
  expect(relativeTime(ago(10 * 24 * 3600_000), now)).toBe("10 days ago");
});
