import { Button } from "@tally-clone/ui/components/button";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import { FormView } from "@/editor/form-view";
import { usePreviewState } from "@/editor/preview-context";
import { trpc } from "@/utils/trpc";

// Public link: no session, no app header or user menu.
export const handle = { standalone: true };

const Shell = ({ children }: { children: React.ReactNode }) => (
	<div className="h-full overflow-y-auto">
		<div className="mx-auto max-w-3xl px-4 pb-24 pt-10">{children}</div>
	</div>
);

const Message = ({ title, children }: { title: string; children?: React.ReactNode }) => (
	<Shell>
		<h1 className="px-[54px] text-2xl font-semibold">{title}</h1>
		{children && <p className="mt-2 px-[54px] text-muted-foreground">{children}</p>}
	</Shell>
);

export default function PublicFormRoute() {
	const { id = "" } = useParams();
	const form = usePublicForm(id);
	// Respondents see the Form's own title; a generic one until it loads or when it can't be shown.
	const title = form.data?.status === "open" && form.data.title.trim() ? form.data.title : "Form";
	return (
		<>
			<title>{title}</title>
			<PublicFormBody id={id} form={form} />
		</>
	);
}

function usePublicForm(id: string) {
	return useQuery({
		...trpc.public.getForm.queryOptions({ shortId: id }),
		staleTime: Infinity,
		gcTime: 0,
		refetchOnWindowFocus: false,
		retry: false,
		// A missing Form is a page state, not a toast.
		meta: { silent: true }
	});
}

function PublicFormBody({ id, form }: { id: string; form: ReturnType<typeof usePublicForm> }) {
	if (form.isPending) {
		return (
			<Shell>
				<Skeleton className="h-12 w-2/3" />
				<Skeleton className="mt-6 h-40 w-full" />
			</Shell>
		);
	}
	if (form.isError) return <Message title="Form not found" />;
	if (form.data.status === "closed") {
		return <Message title="This form is not accepting responses" />;
	}
	return <PublicForm key={id} shortId={id} title={form.data.title} content={form.data.content} />;
}

function PublicForm({ shortId, title, content: raw }: { shortId: string; title: string; content: unknown }) {
	const content = useMemo(() => (Array.isArray(raw) ? raw : []), [raw]);
	const { state, validate, setServerErrors, hasErrors } = usePreviewState(content);
	const [done, setDone] = useState(false);

	const submit = useMutation(
		trpc.submissions.create.mutationOptions({
			onSuccess: () => setDone(true),
			onError: (error) => {
				// Per-block errors show inline; anything else (network, unpublished) is a toast.
				const blockErrors = error.data?.blockErrors;
				if (blockErrors) setServerErrors(blockErrors);
				else toast.error(error.message);
			}
		})
	);

	if (done) {
		return <Message title="Thanks! Your response was submitted." />;
	}

	return (
		<Shell>
			<FormView title={title} content={content} state={state} />
			<div className="mt-6 px-[54px]">
				<Button
					type="button"
					disabled={submit.isPending}
					onClick={() => {
						if (validate()) submit.mutate({ shortId, answers: state.answers });
					}}
					data-public-submit
				>
					Submit
				</Button>
				{hasErrors && (
					<p role="alert" className="mt-2 text-sm text-red-500">
						Please fix the highlighted fields.
					</p>
				)}
			</div>
		</Shell>
	);
}
