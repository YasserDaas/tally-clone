/** A Submissions table cell: text as-is, checkbox answers joined by ", ", empty for no answer. */
export function formatAnswer(answer: string | string[] | undefined): string {
	if (answer === undefined) return "";
	return Array.isArray(answer) ? answer.join(", ") : answer;
}
