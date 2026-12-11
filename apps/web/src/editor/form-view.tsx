import { PreviewContext, type PreviewState } from "./preview-context";
import { FormEditor } from "./form-editor";

/**
 * A Form as a respondent sees it: the title above a read-only editor with working inputs
 * (ADR-0003). Shared by Preview and the Public link. The caller owns the answer `state`
 * (see `usePreviewState`) and whatever sits below the Form, such as the Submit button.
 */
export function FormView({
	title,
	content,
	state
}: {
	title: string;
	content: unknown[];
	state: PreviewState;
}) {
	return (
		<>
			<h1 className="mb-4 px-[54px] text-4xl font-bold" data-preview-title>
				{title}
			</h1>
			<PreviewContext.Provider value={state}>
				<FormEditor initialContent={content} editable={false} />
			</PreviewContext.Provider>
		</>
	);
}
