/**
 * The one list of Field block types on the web side. React-free: field-blocks.tsx, the slash menu
 * and validation.ts all derive from it. The zod mirror in packages/api/src/form-content.ts stays
 * separate (ADR-0002); test/field-types.test.ts keeps the two in step.
 */

export type FieldDescriptor = {
  /** Text-like inputs ("text", "textarea") hold a string answer; "choice" picks from `options`. */
  kind: "text" | "textarea" | "choice";
  /** Choice Fields only: which control renders and which marker the editor shows. */
  choice?: "radio" | "checkbox" | "select";
  /** Extra format check applied when an answer is filled in. */
  format?: "email" | "number";
  label: string;
  subtext: string;
  aliases: string[];
};

export const fieldDescriptors = {
  shortAnswer: {
    kind: "text",
    label: "Short answer",
    subtext: "A single line of text",
    aliases: ["text", "input"],
  },
  longAnswer: {
    kind: "textarea",
    label: "Long answer",
    subtext: "A multi-line text box",
    aliases: ["textarea", "paragraph"],
  },
  email: {
    kind: "text",
    format: "email",
    label: "Email",
    subtext: "An email address",
    aliases: ["mail"],
  },
  number: {
    kind: "text",
    format: "number",
    label: "Number",
    subtext: "A numeric value",
    aliases: ["numeric"],
  },
  multipleChoice: {
    kind: "choice",
    choice: "radio",
    label: "Multiple choice",
    subtext: "Pick one option",
    aliases: ["radio", "single"],
  },
  checkboxes: {
    kind: "choice",
    choice: "checkbox",
    label: "Checkboxes",
    subtext: "Pick any number of options",
    aliases: ["multi", "checkbox"],
  },
  dropdown: {
    kind: "choice",
    choice: "select",
    label: "Dropdown",
    subtext: "Pick one from a list",
    aliases: ["select"],
  },
} as const satisfies Record<string, FieldDescriptor>;

export type FieldType = keyof typeof fieldDescriptors;

export const fieldTypes = Object.keys(fieldDescriptors) as FieldType[];

export const isFieldType = (type: string): type is FieldType => type in fieldDescriptors;

export const describeField = (type: FieldType): FieldDescriptor => fieldDescriptors[type];

export const isChoiceType = (type: FieldType) => describeField(type).kind === "choice";

/** Radio and checkbox lists have no placeholder; every other Field type does. */
export const hasPlaceholder = (type: FieldType) => {
  const { choice } = describeField(type);
  return choice !== "radio" && choice !== "checkbox";
};
