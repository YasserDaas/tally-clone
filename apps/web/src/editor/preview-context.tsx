import { createContext, useCallback, useContext, useMemo, useState } from "react";

import {
	validateAnswers,
	type Answer,
	type Answers,
	type Errors,
	type ValidatableBlock
} from "@tally-clone/forms/validation";

/**
 * Preview state (ADR-0003). Answers are keyed by block id and live here, never in the BlockNote
 * document, so filling in the Preview cannot change the saved Form.
 */
export type PreviewState = {
	answers: Answers;
	errors: Errors;
	setAnswer: (blockId: string, answer: Answer) => void;
};

export const PreviewContext = createContext<PreviewState | null>(null);

export function usePreview(): PreviewState {
	const ctx = useContext(PreviewContext);
	if (!ctx) throw new Error("Preview inputs need a PreviewContext provider");
	return ctx;
}

/**
 * Owns a Form's answers, errors and submitted notice (Preview and Public link). Changing an answer
 * clears that block's error and the notice; `validate` checks the document's Field blocks.
 */
export function usePreviewState(content: unknown[]) {
	const [answers, setAnswers] = useState<Answers>({});
	const [errors, setErrors] = useState<Errors>({});
	const [submitted, setSubmitted] = useState(false);

	const setAnswer = useCallback((blockId: string, answer: Answer) => {
		setAnswers((a) => ({ ...a, [blockId]: answer }));
		setErrors(({ [blockId]: _cleared, ...rest }) => rest);
		setSubmitted(false);
	}, []);

	const state = useMemo(() => ({ answers, errors, setAnswer }), [answers, errors, setAnswer]);

	/** Runs the shared validation, shows its errors, and says whether the answers are valid. */
	const validate = () => {
		// Stored content is validated by the API schema (packages/api/src/form-content.ts).
		const found = validateAnswers(content as ValidatableBlock[], answers);
		setErrors(found);
		return Object.keys(found).length === 0;
	};

	const submit = () => setSubmitted(validate());

	return {
		state,
		submit,
		validate,
		/** Shows errors that came back from the server, per block id. */
		setServerErrors: setErrors,
		submitted,
		hasErrors: Object.keys(errors).length > 0
	};
}
