import { expect, test } from "vitest";

import { collectFields, validateAnswers } from "../src/validation";

const field = (id: string, type: string, required = false) => ({
	id,
	type,
	props: { required }
});

test("an empty required field is an error, an optional one is not", () => {
	const blocks = [field("a", "shortAnswer", true), field("b", "shortAnswer")];
	expect(validateAnswers(blocks, {})).toEqual({ a: "This field is required" });
});

test("whitespace-only text counts as empty", () => {
	expect(validateAnswers([field("a", "longAnswer", true)], { a: "   " })).toEqual({
		a: "This field is required"
	});
});

test("an empty checkboxes answer fails required; a picked one passes", () => {
	const blocks = [choice("c", "checkboxes", ["x"], true)];
	expect(validateAnswers(blocks, { c: [] })).toEqual({ c: "This field is required" });
	expect(validateAnswers(blocks, { c: ["x"] })).toEqual({});
});

test("email format is checked when filled, even if optional", () => {
	const blocks = [field("e", "email")];
	expect(validateAnswers(blocks, {})).toEqual({});
	expect(validateAnswers(blocks, { e: "nope" })).toEqual({ e: "Enter a valid email address" });
	expect(validateAnswers(blocks, { e: "a@b.co" })).toEqual({});
});

test("number format is checked when filled", () => {
	const blocks = [field("n", "number")];
	expect(validateAnswers(blocks, { n: "12.5" })).toEqual({});
	expect(validateAnswers(blocks, { n: "-3" })).toEqual({});
	expect(validateAnswers(blocks, { n: "abc" })).toEqual({ n: "Enter a valid number" });
	expect(validateAnswers(blocks, { n: "1e" })).toEqual({ n: "Enter a valid number" });
});

test("non-field blocks are ignored; nested fields are found", () => {
	const blocks = [{ id: "p", type: "paragraph", props: {}, children: [field("k", "email", true)] }];
	expect(collectFields(blocks).map((b) => b.id)).toEqual(["k"]);
	expect(validateAnswers(blocks, {})).toEqual({ k: "This field is required" });
});

const choice = (id: string, type: string, options: string[], required = false) => ({
	id,
	type,
	props: { required, options: JSON.stringify(options) }
});

test("a multiple choice or dropdown answer must be one of its Options", () => {
	const blocks = [choice("m", "multipleChoice", ["a", "b"]), choice("d", "dropdown", ["x"])];
	expect(validateAnswers(blocks, { m: "a", d: "x" })).toEqual({});
	expect(validateAnswers(blocks, { m: "c", d: "y" })).toEqual({
		m: "Choose one of the options",
		d: "Choose one of the options"
	});
});

test("checkbox answers must be a subset of the Options", () => {
	const blocks = [choice("c", "checkboxes", ["a", "b", "c"])];
	expect(validateAnswers(blocks, { c: ["a", "c"] })).toEqual({});
	expect(validateAnswers(blocks, { c: ["a", "z"] })).toEqual({ c: "Choose only from the options" });
});

test("an answer of the wrong shape is rejected", () => {
	const blocks = [field("t", "shortAnswer"), choice("c", "checkboxes", ["a"])];
	expect(validateAnswers(blocks, { t: ["a"], c: "a" })).toEqual({
		t: "Invalid answer",
		c: "Invalid answer"
	});
});

test("answers to blocks that are not Field blocks are rejected", () => {
	const blocks = [field("a", "shortAnswer"), { id: "p", type: "paragraph", props: {} }];
	expect(validateAnswers(blocks, { a: "x", p: "sneaky", ghost: "boo" })).toEqual({
		p: "Unknown field",
		ghost: "Unknown field"
	});
});

test("answers beyond the length caps are rejected", () => {
	const options = Array.from({ length: 101 }, (_, i) => `o${i}`);
	const blocks = [field("t", "longAnswer"), choice("c", "checkboxes", options)];
	expect(validateAnswers(blocks, { t: "x".repeat(10_000) })).toEqual({});
	expect(validateAnswers(blocks, { t: "x".repeat(10_001) })).toEqual({ t: "Answer is too long" });
	expect(validateAnswers(blocks, { c: options.slice(0, 100) })).toEqual({});
	expect(validateAnswers(blocks, { c: options })).toEqual({ c: "Too many choices" });
});
