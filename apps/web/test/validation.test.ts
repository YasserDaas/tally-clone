import { expect, test } from "bun:test";

import { collectFields, validateAnswers } from "../src/editor/validation";

const field = (id: string, type: string, required = false) => ({
  id,
  type,
  props: { required },
});

test("an empty required field is an error, an optional one is not", () => {
  const blocks = [field("a", "shortAnswer", true), field("b", "shortAnswer")];
  expect(validateAnswers(blocks, {})).toEqual({ a: "This field is required" });
});

test("whitespace-only text counts as empty", () => {
  expect(validateAnswers([field("a", "longAnswer", true)], { a: "   " })).toEqual({
    a: "This field is required",
  });
});

test("an empty checkboxes answer fails required; a picked one passes", () => {
  const blocks = [field("c", "checkboxes", true)];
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
  const blocks = [
    { id: "p", type: "paragraph", props: {}, children: [field("k", "email", true)] },
  ];
  expect(collectFields(blocks).map((b) => b.id)).toEqual(["k"]);
  expect(validateAnswers(blocks, {})).toEqual({ k: "This field is required" });
});
