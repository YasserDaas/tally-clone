import { createContext, useCallback, useContext, useMemo, useState } from "react";

import {
  validateAnswers,
  type Answer,
  type Answers,
  type Errors,
  type ValidatableBlock,
} from "./validation";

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
 * Owns a Preview's answers, errors and submitted notice. Changing an answer clears that block's
 * error and the notice; `submit` validates the document's Field blocks.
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

  const submit = () => {
    // Stored content is validated by the API schema (packages/api/src/form-content.ts).
    const found = validateAnswers(content as ValidatableBlock[], answers);
    setErrors(found);
    setSubmitted(Object.keys(found).length === 0);
  };

  return { state, submit, submitted, hasErrors: Object.keys(errors).length > 0 };
}
