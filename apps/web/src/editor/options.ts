/** Options of a choice Field block live in a JSON-string prop (BlockNote props are primitives). */
export function parseOptions(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((o) => typeof o === "string")) {
      return parsed;
    }
  } catch {
    // fall through
  }
  return [""];
}

export const encodeOptions = (options: string[]) => JSON.stringify(options);

export const setOption = (options: string[], index: number, value: string) =>
  options.map((o, i) => (i === index ? value : o));

/** Enter on a row: a new empty option right after it. */
export const addOptionAfter = (options: string[], index: number) => [
  ...options.slice(0, index + 1),
  "",
  ...options.slice(index + 1),
];

/** Backspace on an empty row: drop it. The last remaining option stays (a choice needs one). */
export const removeOption = (options: string[], index: number) =>
  options.length <= 1 ? options : options.filter((_, i) => i !== index);
