import { Button } from "@tally-clone/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@tally-clone/ui/components/empty";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { FormHeader, shareUrl, type PublishState } from "@/components/form-header";
import { formatAnswer } from "@/lib/format-answer";
import { formatSubmittedAt } from "@/lib/format-submitted-at";
import { trpc } from "@/utils/trpc";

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
									<a
										className="underline"
										href={shareUrl(window.location.origin, formId)}
										target="_blank"
										rel="noreferrer"
									>
										{shareUrl(window.location.origin, formId)}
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
								</tr>
							</thead>
							<tbody>
								{submissions.map((s) => (
									<tr key={s.id} className="border-t" data-submission-row>
										<td className="px-3 py-2 whitespace-nowrap">
											{formatSubmittedAt(s.createdAt)}
										</td>
										{fields.map((f) => (
											<td key={f.id} className="px-3 py-2">
												{formatAnswer(s.answers[f.id])}
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}
