import { Button } from "@tally-clone/ui/components/button";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { EyeIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { FormHeader, type PublishState } from "@/components/form-header";
import { FormEditor } from "@/editor/form-editor";
import { SaveIndicator } from "@/editor/save-indicator";
import { useAutosave } from "@/editor/use-autosave";
import { useFreshForm } from "@/lib/use-fresh-form";
import { pageTitle } from "@/lib/page-title";

export const meta = () => pageTitle("Editor");

export default function FormEditorRoute() {
	const { id = "" } = useParams();
	// Content is read once into the editor; never refetch it over the user's edits.
	const { form, isFresh } = useFreshForm(id);

	if (!isFresh || form.isPending) {
		return (
			<div className="mx-auto w-full max-w-3xl px-4 py-10">
				<Skeleton className="h-12 w-2/3" />
				<Skeleton className="mt-6 h-40 w-full" />
			</div>
		);
	}
	if (form.isError) {
		return (
			<div className="mx-auto w-full max-w-3xl px-4 py-10">
				<h1 className="text-2xl font-semibold">Form not found</h1>
				<Button variant="link" className="px-0" render={<Link to="/" />}>
					Back to your forms
				</Button>
			</div>
		);
	}
	return <EditorPage key={form.data.id} form={form.data} />;
}

function EditorPage({ form }: { form: { id: string; title: string; content: unknown } & PublishState }) {
	const navigate = useNavigate();
	const autosave = useAutosave(form.id);
	const [publishState, setPublishState] = useState<PublishState>({
		publishedAt: form.publishedAt,
		hasUnpublishedChanges: form.hasUnpublishedChanges
	});
	// Any save after publishing makes the Form differ from its snapshot.
	useEffect(() => {
		if (autosave.status === "saving") {
			setPublishState((s) =>
				s.publishedAt !== null && !s.hasUnpublishedChanges ? { ...s, hasUnpublishedChanges: true } : s
			);
		}
	}, [autosave.status]);
	const [title, setTitle] = useState(form.title);
	const [lastGoodTitle, setLastGoodTitle] = useState(form.title);

	const onTitleChange = (value: string) => {
		setTitle(value);
		const trimmed = value.trim();
		if (trimmed) {
			setLastGoodTitle(trimmed);
			autosave.update({ title: trimmed });
		}
	};

	return (
		<div className="overflow-y-auto">
			<FormHeader
				formId={form.id}
				tab="edit"
				publishState={publishState}
				onPublishStateChange={setPublishState}
				publishDisabled={autosave.status === "saving"}
				beforePublish={autosave.flush}
			>
				<SaveIndicator status={autosave.status} error={autosave.error} onRetry={autosave.retry} />
				<Button
					variant="outline"
					size="sm"
					render={
						<Link
							to={`/forms/${form.id}/preview`}
							onClick={(e) => {
								// The Preview reads the Form from the server: send pending edits first.
								e.preventDefault();
								void autosave.flush().then(() => navigate(`/forms/${form.id}/preview`));
							}}
						/>
					}
				>
					<EyeIcon /> Preview
				</Button>
			</FormHeader>
			<div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
				<input
					aria-label="Form title"
					value={title}
					onChange={(e) => onTitleChange(e.target.value)}
					onBlur={() => setTitle(lastGoodTitle)}
					maxLength={200}
					placeholder="Untitled form"
					className="mb-4 w-full bg-transparent px-[54px] text-4xl font-bold outline-none placeholder:text-muted-foreground"
				/>
				<FormEditor
					initialContent={Array.isArray(form.content) ? form.content : []}
					onChange={(content) => autosave.update({ content })}
				/>
			</div>
		</div>
	);
}
