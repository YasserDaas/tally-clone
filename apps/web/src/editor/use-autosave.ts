import { useEffect, useRef, useState } from "react";

import { queryClient, trpc, trpcClient } from "@/utils/trpc";

import { createAutosaver, type Autosaver, type Patch, type SaveStatus } from "./autosave";

/** Debounced autosave of a Form's title/content through `forms.update`. */
export function useAutosave(formId: string) {
	const [state, setState] = useState<{ status: SaveStatus; error: string | null }>({
		status: "idle",
		error: null
	});
	const saverRef = useRef<Autosaver | null>(null);

	useEffect(() => {
		const saver = createAutosaver({
			save: (patch) => trpcClient.forms.update.mutate({ id: formId, ...patch }),
			onStatusChange: (status, error) => setState({ status, error })
		});
		saverRef.current = saver;

		const warn = (e: BeforeUnloadEvent) => {
			if (saver.status === "saving" || saver.status === "error" || saver.hasPending) {
				e.preventDefault();
			}
		};
		window.addEventListener("beforeunload", warn);
		return () => {
			window.removeEventListener("beforeunload", warn);
			// In-app navigation: save what is pending, then let pages that read the Form refetch it.
			const hadChanges = saver.hasPending || saver.status === "saving";
			void saver.flush().then(() => {
				if (hadChanges) void queryClient.invalidateQueries({ queryKey: trpc.forms.pathKey() });
			});
			saver.dispose();
			saverRef.current = null;
		};
	}, [formId]);

	return {
		...state,
		update: (patch: Patch) => saverRef.current?.update(patch),
		retry: () => void saverRef.current?.retry(),
		/** Sends pending changes now; resolves true once nothing is left unsaved. */
		flush: async () => {
			const saver = saverRef.current;
			if (!saver) return true;
			await saver.flush();
			return !saver.hasPending;
		}
	};
}
