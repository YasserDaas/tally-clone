import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle
} from "@tally-clone/ui/components/alert-dialog";
import { Button } from "@tally-clone/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@tally-clone/ui/components/empty";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

import { FormHeader, shareUrl, type PublishState } from "@/components/form-header";
import { formatAnswer } from "@/lib/format-answer";
import { formatSubmittedAt } from "@/lib/format-submitted-at";
import { trpc } from "@/utils/trpc";
import { pageTitle } from "@/lib/page-title";

export const meta = () => pageTitle("Submissions");

export default function SubmissionsRoute() {
	const { id = "" } = useParams();
	const form = useQuery({ ...trpc.forms.get.queryOptions({ id }), retry: false });
	const data = useQuery({ ...trpc.submissions.list.queryOptions({ formId: id }), retry: false });

	if (form.isPending || data.isPending) {
		return (
			<div className="mx-auto w-full max-w-3xl px-4 py-10">
				<Skeleton className="h-12 w-2/3" />
				<Skeleton className="mt-6 h-40 w-full" />
			</div>
		);
	}
	if (form.isError || data.isError) {
		return (
			<div className="mx-auto w-full max-w-3xl px-4 py-10">
				<h1 className="text-2xl font-semibold">Form not found</h1>
				<Button variant="link" className="px-0" render={<Link to="/" />}>
					Back to your forms
				</Button>
			</div>
		);
	}
	return (
		<SubmissionsPage
			formId={form.data.id}
			initialState={{
				publishedAt: form.data.publishedAt,
				hasUnpublishedChanges: form.data.hasUnpublishedChanges
			}}
			fields={data.data.fields}
			submissions={data.data.submissions}
		/>
	);
}

type Props = {
	formId: string;
	initialState: PublishState;
	fields: { id: string; label: string; type: string }[];
	submissions: { id: string; createdAt: Date | string; answers: Record<string, string | string[]> }[];
};

function SubmissionsPage({ formId, initialState, fields, submissions }: Props) {
	const [publishState, setPublishState] = useState(initialState);
	useEffect(
		() => setPublishState(initialState),
		[initialState.publishedAt, initialState.hasUnpublishedChanges]
	);
	const count = submissions.length;
	const queryClient = useQueryClient();
	const [toDelete, setToDelete] = useState<string | null>(null);
	const remove = useMutation(
		trpc.submissions.delete.mutationOptions({
			onSuccess: () => {
				setToDelete(null);
				toast.success("Submission deleted");
				return Promise.all([
					queryClient.invalidateQueries({ queryKey: trpc.submissions.list.queryKey({ formId }) }),
					queryClient.invalidateQueries({ queryKey: trpc.forms.list.queryKey() })
				]);
			},
			onError: (error) => toast.error(error.message)
		})
	);

	const link = shareUrl(window.location.origin, formId);
	return (
		<div className="overflow-y-auto">
			<FormHeader
				formId={formId}
				tab="submissions"
				publishState={publishState}
				onPublishStateChange={setPublishState}
			/>
			<div className="mx-auto max-w-5xl px-4 pb-24 pt-6">
				<h1 className="mb-4 text-2xl font-semibold" data-submissions-heading>
					{count} {count === 1 ? "submission" : "submissions"}
				</h1>
				{count === 0 ? (
					<Empty className="border">
						<EmptyHeader>
							<EmptyTitle>No submissions yet</EmptyTitle>
							{publishState.publishedAt !== null ? (
								<EmptyDescription>
									Share this link to collect responses:{" "}
									<a className="underline" href={link} target="_blank" rel="noreferrer">
										{link}
									</a>
								</EmptyDescription>
							) : null}
						</EmptyHeader>
					</Empty>
				) : (
					<div className="overflow-x-auto rounded-md border">
						<table className="w-full text-left text-sm" data-submissions-table>
							<thead className="bg-muted/40">
								<tr>
									<th className="px-3 py-2 font-medium whitespace-nowrap">Submitted at</th>
									{fields.map((f) => (
										<th key={f.id} className="px-3 py-2 font-medium">
											{f.label}
										</th>
									))}
									<th className="w-0 px-1 py-2">
										<span className="sr-only">Actions</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{submissions.map((s) => (
									<tr key={s.id} className="group border-t" data-submission-row>
										<td className="px-3 py-2 whitespace-nowrap">
											{formatSubmittedAt(s.createdAt)}
										</td>
										{fields.map((f) => (
											<td key={f.id} className="px-3 py-2">
												{formatAnswer(s.answers[f.id])}
											</td>
										))}
										<td className="px-1 py-1 text-right">
											<Button
												variant="ghost"
												size="icon-sm"
												aria-label="Delete submission"
												className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-destructive"
												onClick={() => setToDelete(s.id)}
											>
												<Trash2Icon />
											</Button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			<AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
				<AlertDialogContent>
					<AlertDialogTitle>Delete this submission?</AlertDialogTitle>
					<AlertDialogDescription>
						The submission will be permanently deleted. This cannot be undone.
					</AlertDialogDescription>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<Button
							variant="destructive"
							disabled={remove.isPending}
							onClick={() => toDelete && remove.mutate({ id: toDelete })}
						>
							Delete
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
