import { createContext, useContext } from "react";

import type { Answer, Answers, Errors } from "./validation";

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
