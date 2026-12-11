/** Preview validation (ADR-0003). Pure: Answers keyed by block id, no React, no BlockNote. */

import { describeField, isFieldType } from "./field-types";

export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export type Errors = Record<string, string>;

export type ValidatableBlock = {
  id: string;
  type: string;
  props: { required?: boolean };
  children?: ValidatableBlock[];
};

const FORMATS = {
  email: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address" },
  number: { pattern: /^-?(\d+\.?\d*|\.\d+)$/, message: "Enter a valid number" },
} as const;

/** Field blocks in document order, including any nested under other blocks. */
export function collectFields(blocks: ValidatableBlock[]): ValidatableBlock[] {
  return blocks.flatMap((b) => [
    ...(isFieldType(b.type) ? [b] : []),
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
    const format = isFieldType(block.type) ? describeField(block.type).format : undefined;
    if (format && !FORMATS[format].pattern.test(text)) errors[block.id] = FORMATS[format].message;
  }
  return errors;
}
