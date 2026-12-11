import { submissions } from "@tally-clone/db/schema/submissions";
import {
	MAX_CHECKBOX_ITEMS,
	MAX_TEXT_LENGTH,
	validateAnswers,
	type ValidatableBlock
} from "@tally-clone/forms/validation";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { BlockErrors } from "../block-errors";
import { findFormByShortId } from "../form-lookup";
import { publicProcedure, router } from "../index";

const answerSchema = z.union([
	z.string().max(MAX_TEXT_LENGTH),
	z.array(z.string().max(MAX_TEXT_LENGTH)).max(MAX_CHECKBOX_ITEMS)
]);

export const submissionsRouter = router({
	/**
	 * Stores a Submission for a Published form (ADR-0004). Validated against the published snapshot.
	 * No dedupe and no respondent tracking.
	 */
	create: publicProcedure
		.input(
			z.object({
				shortId: z.string(),
				answers: z
					.record(z.string(), answerSchema)
					.refine((a) => Object.keys(a).length <= 1000, "Too many answers")
			})
		)
		.mutation(async ({ ctx, input }) => {
			const form = await findFormByShortId(ctx.db, input.shortId);
			if (!form || form.publishedAt === null || form.publishedContent === null) {
				throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
			}
			// The snapshot was validated by formContentSchema when the Form was saved.
			const errors = validateAnswers(form.publishedContent as ValidatableBlock[], input.answers);
			if (Object.keys(errors).length > 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Some answers are invalid",
					cause: new BlockErrors(errors)
				});
			}
			await ctx.db.insert(submissions).values({ formId: form.id, answers: input.answers });
			return { ok: true as const };
		})
});
