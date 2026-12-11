import { expect, test } from "bun:test";

import {
  addOptionAfter,
  encodeOptions,
  parseOptions,
  removeOption,
  setOption,
} from "../src/editor/options";

test("options round-trip through the JSON string prop", () => {
  expect(parseOptions(encodeOptions(["A", "B"]))).toEqual(["A", "B"]);
});

test("unparseable options fall back to a single empty option", () => {
  expect(parseOptions("nope")).toEqual([""]);
  expect(parseOptions("[]")).toEqual([""]);
  expect(parseOptions('[1,"a"]')).toEqual([""]);
});

test("Enter adds an empty option right after the row", () => {
  expect(addOptionAfter(["A", "B"], 0)).toEqual(["A", "", "B"]);
  expect(addOptionAfter(["A"], 0)).toEqual(["A", ""]);
});

test("Backspace removes an empty row but never the last one", () => {
  expect(removeOption(["A", "", "B"], 1)).toEqual(["A", "B"]);
  expect(removeOption([""], 0)).toEqual([""]);
});

test("setOption replaces one row", () => {
  expect(setOption(["A", "B"], 1, "C")).toEqual(["A", "C"]);
});
