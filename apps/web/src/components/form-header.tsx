import { Button } from "@tally-clone/ui/components/button";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeftIcon, LinkIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

import { trpc } from "@/utils/trpc";

export type PublishState = {
	/** Set while the Form is published (ADR-0004). */
	publishedAt: Date | string | null;
	/** Published, and edited since. */
	hasUnpublishedChanges: boolean;
};

type Props = {
	formId: string;
	/** Which tab is active. */
	tab: "edit" | "submissions";
	publishState: PublishState;
	onPublishStateChange: (state: PublishState) => void;
	/** Disables Publish, e.g. while an autosave is in flight. */
	publishDisabled?: boolean;
	/** Runs before publishing (e.g. flush a debounced autosave); publishing is skipped if it resolves false. */
	beforePublish?: () => Promise<boolean>;
	/** Extra controls on the right, before the publish controls (save indicator, Preview). */
	children?: ReactNode;
};

export const shareUrl = (origin: string, formId: string) => `${origin}/f/${formId.slice(0, 8)}`;

/** Header shared by the Editor and the Submissions page. */
export function FormHeader({
	formId,
	tab,
	publishState,
	onPublishStateChange,
	publishDisabled,
	beforePublish,
	children
}: Props) {
	const onSuccess = ({ publishedAt, hasUnpublishedChanges }: PublishState) =>
		onPublishStateChange({ publishedAt, hasUnpublishedChanges });
	const publish = useMutation(
		trpc.forms.publish.mutationOptions({
			onSuccess: (form) => {
				onSuccess(form);
				toast.success("Form published");
			},
			onError: (error) => toast.error(error.message)
		})
	);
	const unpublish = useMutation(
		trpc.forms.unpublish.mutationOptions({
			onSuccess: (form) => {
				onSuccess(form);
				toast.success("Form unpublished");
			},
			onError: (error) => toast.error(error.message)
		})
	);

	const onPublish = async () => {
		if (beforePublish && !(await beforePublish())) {
			toast.error("Your latest changes are not saved yet, so the Form was not published");
			return;
		}
		publish.mutate({ id: formId });
	};

	const isPublished = publishState.publishedAt !== null;
	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(shareUrl(window.location.origin, formId));
			toast.success("Link copied");
		} catch {
			toast.error("Could not copy the link");
		}
	};

	return (
		<div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
			<div className="flex items-center gap-2">
				<Button variant="ghost" size="sm" render={<Link to="/" />}>
					<ArrowLeftIcon /> Dashboard
				</Button>
				<nav aria-label="Form sections" className="flex items-center gap-1">
					<Button
						variant={tab === "edit" ? "secondary" : "ghost"}
						size="sm"
						aria-current={tab === "edit" ? "page" : undefined}
						render={<Link to={`/forms/${formId}`} />}
					>
						Edit
					</Button>
					<Button
						variant={tab === "submissions" ? "secondary" : "ghost"}
						size="sm"
						aria-current={tab === "submissions" ? "page" : undefined}
						render={<Link to={`/forms/${formId}/submissions`} />}
					>
						Submissions
					</Button>
				</nav>
			</div>
			<div className="flex items-center gap-3">
				{children}
				{isPublished ? (
					<Button variant="outline" size="sm" onClick={copyLink}>
						<LinkIcon /> Copy share link
					</Button>
				) : null}
				{publishState.hasUnpublishedChanges ? (
					<span className="text-sm whitespace-nowrap text-muted-foreground">
						Unpublished changes
					</span>
				) : null}
				{!isPublished || publishState.hasUnpublishedChanges ? (
					<Button
						size="sm"
						disabled={publish.isPending || publishDisabled}
						onClick={() => void onPublish()}
					>
						Publish
					</Button>
				) : null}
				{isPublished ? (
					<Button
						variant="outline"
						size="sm"
						disabled={unpublish.isPending}
						onClick={() => unpublish.mutate({ id: formId })}
					>
						Unpublish
					</Button>
				) : null}
			</div>
		</div>
	);
}
