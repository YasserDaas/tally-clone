import { useQuery } from "@tanstack/react-query";

import { trpc } from "@/utils/trpc";

/**
 * A Form as the server has it now, for pages that read it once (Editor, Preview).
 * The Editor and Preview share one cache entry, so without this a page would show the copy the
 * previous page cached. It always refetches on mount; wait for `isFresh` before reading `data`.
 * It is never refetched in the background, so it cannot overwrite the user's edits.
 */
export function useFreshForm(id: string) {
	const form = useQuery({
		...trpc.forms.get.queryOptions({ id }),
		staleTime: Infinity,
		refetchOnMount: "always",
		refetchOnWindowFocus: false,
		retry: false
	});
	return { form, isFresh: form.isFetchedAfterMount && !form.isPending };
}
