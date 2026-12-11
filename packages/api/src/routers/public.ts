import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { findFormByShortId } from "../form-lookup";
import { publicProcedure, router } from "../index";

export const publicRouter = router({
	/**
	 * The Form behind a Public link. Serves only the published snapshot (ADR-0004), never the draft
	 * or the owner. "closed" means it was published once and has since been unpublished.
	 */
	getForm: publicProcedure.input(z.object({ shortId: z.string() })).query(async ({ ctx, input }) => {
		const form = await findFormByShortId(ctx.db, input.shortId);
		if (!form || form.publishedTitle === null || form.publishedContent === null) {
			throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
		}
		if (form.publishedAt === null) return { status: "closed" as const };
		return {
			status: "open" as const,
			title: form.publishedTitle,
			content: form.publishedContent
		};
	})
});
