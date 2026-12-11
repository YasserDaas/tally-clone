import { expect, test } from "bun:test";
import { fieldBlockSchemas } from "@tally-clone/api/form-content";

import { fieldTypes, hasPlaceholder, isChoiceType } from "../src/editor/field-types";

test("web Field types match the zod Field block types in packages/api", () => {
  const zodTypes = fieldBlockSchemas.map((schema) => schema.shape.type.value);
  expect([...fieldTypes].sort()).toEqual([...zodTypes].sort());
});

test("choice and placeholder flags match the zod props of each Field block", () => {
  for (const schema of fieldBlockSchemas) {
    const type = schema.shape.type.value;
    const props = Object.keys(schema.shape.props.shape);
    expect(props.includes("options")).toBe(isChoiceType(type));
    expect(props.includes("placeholder")).toBe(hasPlaceholder(type));
  }
});
