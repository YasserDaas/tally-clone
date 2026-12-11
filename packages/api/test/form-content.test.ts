import { describe, expect, it } from "vitest";

import { formContentSchema } from "../src/form-content";

const label = [{ type: "text", text: "Label", styles: {} }];
const block = (type: string, props: Record<string, unknown>) => ({
  id: `${type}-1`,
  type,
  props,
  content: label,
  children: [],
});
const options = (...o: string[]) => JSON.stringify(o);

const validFieldBlocks = [
  block("shortAnswer", { placeholder: "", required: false }),
  block("longAnswer", { placeholder: "Tell us more", required: true }),
  block("email", { placeholder: "you@example.com", required: true }),
  block("number", { placeholder: "0", required: false }),
  block("multipleChoice", { options: options("A", "B"), required: false }),
  block("checkboxes", { options: options("A"), required: true }),
  block("dropdown", { placeholder: "Select…", options: options("A", "B"), required: false }),
];

describe("formContentSchema: Field blocks", () => {
  it.each(validFieldBlocks.map((b) => [b.type, b] as const))("accepts a valid %s", (_t, b) => {
    expect(formContentSchema.safeParse([b]).success).toBe(true);
  });

  it("accepts all Field blocks together with Content blocks", () => {
    const paragraph = { id: "p", type: "paragraph", props: {}, content: [], children: [] };
    expect(formContentSchema.safeParse([paragraph, ...validFieldBlocks]).success).toBe(true);
  });

  it.each([
    ["multipleChoice", { required: false }],
    ["checkboxes", { options: options(), required: false }],
    ["dropdown", { placeholder: "", options: options(), required: false }],
  ])("rejects a %s with no options", (type, props) => {
    expect(formContentSchema.safeParse([block(type, props)]).success).toBe(false);
  });

  it.each([
    ["a text Field without required", "shortAnswer", { placeholder: "" }],
    ["a text Field without placeholder", "email", { required: true }],
    ["a text Field with options", "number", { placeholder: "", required: true, options: options("A") }],
    ["a choice Field with a placeholder", "checkboxes", { placeholder: "x", options: options("A"), required: true }],
    ["a dropdown without placeholder", "dropdown", { options: options("A"), required: false }],
    ["non-array options", "multipleChoice", { options: '{"a":1}', required: false }],
    ["non-JSON options", "multipleChoice", { options: "A,B", required: false }],
    ["non-string options", "checkboxes", { options: "[1,2]", required: false }],
    ["a non-boolean required", "longAnswer", { placeholder: "", required: "yes" }],
  ])("rejects %s", (_name, type, props) => {
    expect(formContentSchema.safeParse([block(type, props)]).success).toBe(false);
  });
});

describe("formContentSchema: Content blocks", () => {
  const content = (type: string) => ({ id: `${type}-1`, type, props: {}, content: [], children: [] });

  it.each(["paragraph", "heading"])("accepts a %s", (type) => {
    expect(formContentSchema.safeParse([content(type)]).success).toBe(true);
  });

  it.each(["divider", "bulletListItem", "numberedListItem", "checkListItem", "quote", "image"])(
    "rejects %s, which the editor does not support",
    (type) => {
      expect(formContentSchema.safeParse([content(type)]).success).toBe(false);
    },
  );
});
