import { Button } from "@tally-clone/ui/components/button";
import { Card, CardContent } from "@tally-clone/ui/components/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from "@tally-clone/ui/components/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@tally-clone/ui/components/empty";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle
} from "@tally-clone/ui/components/alert-dialog";
import { Skeleton } from "@tally-clone/ui/components/skeleton";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, MoreHorizontalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

import { relativeTime } from "@/lib/relative-time";
import { trpc } from "@/utils/trpc";
import { pageTitle } from "@/lib/page-title";

export const meta = () => pageTitle("Dashboard");

export default function Dashboard() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const forms = useQuery(trpc.forms.list.queryOptions());
	const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null);

	const refresh = () => queryClient.invalidateQueries({ queryKey: trpc.forms.list.queryKey() });

	const create = useMutation(
		trpc.forms.create.mutationOptions({
			onSuccess: (form) => navigate(`/forms/${form.id}`),
			onError: (error) => toast.error(error.message)
		})
	);
	const duplicate = useMutation(
		trpc.forms.duplicate.mutationOptions({
			onSuccess: () => {
				toast.success("Form duplicated");
				return refresh();
			},
			onError: (error) => toast.error(error.message)
		})
	);
	const remove = useMutation(
		trpc.forms.delete.mutationOptions({
			onSuccess: () => {
				setToDelete(null);
				toast.success("Form deleted");
				return refresh();
			},
			onError: (error) => toast.error(error.message)
		})
	);

	const createButton = (
		<Button onClick={() => create.mutate({})} disabled={create.isPending}>
			<PlusIcon /> Create form
		</Button>
	);

	return (
		<div className="container mx-auto max-w-3xl px-4 py-6">
			<div className="mb-6 flex items-center justify-between">
				<h1 className="text-2xl font-semibold">Your forms</h1>
				{forms.data && forms.data.length > 0 ? createButton : null}
			</div>

			{forms.isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
				</div>
			) : forms.isError ? (
				<p className="text-destructive text-sm">Could not load your forms.</p>
			) : forms.data.length === 0 ? (
				<Empty className="border">
					<EmptyHeader>
						<EmptyTitle>No forms yet</EmptyTitle>
						<EmptyDescription>Create your first form to get started.</EmptyDescription>
					</EmptyHeader>
					{createButton}
				</Empty>
			) : (
				<ul className="space-y-2">
					{forms.data.map((form) => (
						<li key={form.id}>
							<Card size="sm">
								<CardContent className="flex items-center justify-between gap-4">
									<Link to={`/forms/${form.id}`} className="min-w-0 flex-1">
										<div className="flex items-center gap-2">
											<span className="truncate font-medium">{form.title}</span>
											<span
												className={
													form.publishedAt
														? "rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary"
														: "rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
												}
											>
												{form.publishedAt ? "Published" : "Draft"}
											</span>
										</div>
										<div
											className="text-muted-foreground text-xs"
											title={new Date(form.updatedAt).toLocaleString()}
										>
											Edited {relativeTime(form.updatedAt)} ·{" "}
											<span data-submission-count>
												{form.submissionCount}{" "}
												{form.submissionCount === 1 ? "submission" : "submissions"}
											</span>
										</div>
									</Link>
									<Button
										variant="outline"
										size="sm"
										render={<Link to={`/forms/${form.id}`} />}
									>
										Open
									</Button>
									<DropdownMenu>
										<DropdownMenuTrigger
											render={
												<Button
													variant="ghost"
													size="icon"
													aria-label={`Actions for ${form.title}`}
												/>
											}
										>
											<MoreHorizontalIcon />
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end">
											<DropdownMenuItem
												onClick={() => duplicate.mutate({ id: form.id })}
											>
												<CopyIcon /> Duplicate
											</DropdownMenuItem>
											<DropdownMenuItem
												variant="destructive"
												onClick={() =>
													setToDelete({ id: form.id, title: form.title })
												}
											>
												<Trash2Icon /> Delete
											</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>
								</CardContent>
							</Card>
						</li>
					))}
				</ul>
			)}

			<AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
				<AlertDialogContent>
					<AlertDialogTitle>Delete this form?</AlertDialogTitle>
					<AlertDialogDescription>
						“{toDelete?.title}” will be permanently deleted. This cannot be undone.
					</AlertDialogDescription>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<Button
							variant="destructive"
							disabled={remove.isPending}
							onClick={() => toDelete && remove.mutate({ id: toDelete.id })}
						>
							Delete
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
