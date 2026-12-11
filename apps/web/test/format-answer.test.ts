import { expect, test } from "bun:test";

import { formatAnswer } from "../src/lib/format-answer";

test("text as-is, checkboxes joined, missing answer empty", () => {
	expect(formatAnswer("Ada")).toBe("Ada");
	expect(formatAnswer(["a", "c"])).toBe("a, c");
	expect(formatAnswer([])).toBe("");
	expect(formatAnswer(undefined)).toBe("");
});
