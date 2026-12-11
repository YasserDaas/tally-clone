/** Preview validation (ADR-0003). Pure: Answers keyed by block id, no React, no BlockNote. */

export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export type Errors = Record<string, string>;

type ValidatableBlock = {
  id: string;
  type: string;
  props: { required?: boolean };
  children?: ValidatableBlock[];
};

const FIELD_TYPES = new Set([
  "shortAnswer",
  "longAnswer",
  "email",
  "number",
  "multipleChoice",
  "checkboxes",
  "dropdown",
]);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

/** Field blocks in document order, including any nested under other blocks. */
export function collectFields(blocks: ValidatableBlock[]): ValidatableBlock[] {
  return blocks.flatMap((b) => [
    ...(FIELD_TYPES.has(b.type) ? [b] : []),
    ...collectFields(b.children ?? []),
  ]);
}

const isEmpty = (a: Answer | undefined) =>
  a === undefined || (Array.isArray(a) ? a.length === 0 : a.trim() === "");

/** Error message per failing block id; an empty object means the Form can be submitted. */
export function validateAnswers(blocks: ValidatableBlock[], answers: Answers): Errors {
  const errors: Errors = {};
  for (const block of collectFields(blocks)) {
    const answer = answers[block.id];
    if (isEmpty(answer)) {
      if (block.props.required) errors[block.id] = "This field is required";
      continue;
    }
    const text = typeof answer === "string" ? answer.trim() : "";
    if (block.type === "email" && !EMAIL.test(text)) errors[block.id] = "Enter a valid email address";
    if (block.type === "number" && !NUMBER.test(text)) errors[block.id] = "Enter a valid number";
  }
  return errors;
}
