import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useParams } from "react-router";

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
	const form = useQuery({
		...trpc.public.getForm.queryOptions({ shortId: id }),
		staleTime: Infinity,
		gcTime: 0,
		refetchOnWindowFocus: false,
		retry: false,
		// A missing Form is a page state, not a toast.
		meta: { silent: true }
	});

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
	return <PublicForm key={id} title={form.data.title} content={form.data.content} />;
}

function PublicForm({ title, content: raw }: { title: string; content: unknown }) {
	const content = useMemo(() => (Array.isArray(raw) ? raw : []), [raw]);
	// Answers and errors live here. Ticket 13 adds Submit below FormView and calls submissions.create.
	const { state } = usePreviewState(content);

	return (
		<Shell>
			<FormView title={title} content={content} state={state} />
		</Shell>
	);
}
