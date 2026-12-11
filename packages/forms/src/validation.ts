/**
 * Answer validation, shared by Preview, the Public link and `submissions.create` (ADR-0003, 0004).
 * Pure: Answers keyed by block id, no React, no BlockNote.
 */

import { describeField, isFieldType, type FieldType } from "./field-types";

export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export type Errors = Record<string, string>;

export type ValidatableBlock = {
	id: string;
	type: string;
	props: { required?: boolean; options?: string };
	children?: ValidatableBlock[];
};

const FORMATS = {
	email: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address" },
	number: { pattern: /^-?(\d+\.?\d*|\.\d+)$/, message: "Enter a valid number" }
} as const;

/** Field blocks in document order, including any nested under other blocks. */
export function collectFields(blocks: ValidatableBlock[]): ValidatableBlock[] {
	return blocks.flatMap((b) => [...(isFieldType(b.type) ? [b] : []), ...collectFields(b.children ?? [])]);
}

export const MAX_TEXT_LENGTH = 10_000;
export const MAX_CHECKBOX_ITEMS = 100;

/** Options live in a block prop as a JSON string (see form-content.ts in packages/api). */
function optionsOf(block: ValidatableBlock): string[] {
	try {
		const parsed: unknown = JSON.parse(block.props.options ?? "[]");
		return Array.isArray(parsed) ? parsed.filter((o): o is string => typeof o === "string") : [];
	} catch {
		return [];
	}
}

const isEmpty = (a: Answer | undefined) =>
	a === undefined || (Array.isArray(a) ? a.length === 0 : a.trim() === "");

/** Error message per failing block id; an empty object means the Form can be submitted. */
export function validateAnswers(blocks: ValidatableBlock[], answers: Answers): Errors {
	const errors: Errors = {};
	const fields = collectFields(blocks);
	const known = new Set(fields.map((f) => f.id));
	for (const id of Object.keys(answers)) {
		if (!known.has(id)) errors[id] = "Unknown field";
	}
	for (const block of fields) {
		const answer = answers[block.id];
		if (isEmpty(answer)) {
			if (block.props.required) errors[block.id] = "This field is required";
			continue;
		}
		const type = block.type as FieldType;
		const { kind, choice, format } = describeField(type);
		const wantsList = choice === "checkbox";
		if (Array.isArray(answer) !== wantsList || (typeof answer !== "string" && !Array.isArray(answer))) {
			errors[block.id] = "Invalid answer";
		} else if (Array.isArray(answer)) {
			const options = optionsOf(block);
			if (answer.length > MAX_CHECKBOX_ITEMS) errors[block.id] = "Too many choices";
			else if (answer.some((a) => typeof a !== "string" || !options.includes(a))) {
				errors[block.id] = "Choose only from the options";
			}
		} else if (kind === "choice") {
			if (!optionsOf(block).includes(answer)) errors[block.id] = "Choose one of the options";
		} else if (answer.length > MAX_TEXT_LENGTH) {
			errors[block.id] = "Answer is too long";
		} else if (format && !FORMATS[format].pattern.test(answer.trim())) {
			errors[block.id] = FORMATS[format].message;
		}
	}
	return errors;
}
