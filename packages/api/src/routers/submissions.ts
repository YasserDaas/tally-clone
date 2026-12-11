import { forms } from "@tally-clone/db/schema/forms";
import { submissions } from "@tally-clone/db/schema/submissions";
import {
	collectFields,
	MAX_CHECKBOX_ITEMS,
	MAX_TEXT_LENGTH,
	validateAnswers,
	type ValidatableBlock
} from "@tally-clone/forms/validation";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { BlockErrors } from "../block-errors";
import { findFormByShortId } from "../form-lookup";
import { protectedProcedure, publicProcedure, router } from "../index";

const answerSchema = z.union([
	z.string().max(MAX_TEXT_LENGTH),
	z.array(z.string().max(MAX_TEXT_LENGTH)).max(MAX_CHECKBOX_ITEMS)
]);

type LabelledBlock = ValidatableBlock & { content?: unknown };

/** A Field block's label is its inline text content. */
function labelOf(block: LabelledBlock): string {
	if (!Array.isArray(block.content)) return "";
	return block.content
		.map((part: { text?: unknown }) => (typeof part?.text === "string" ? part.text : ""))
		.join("");
}

export const submissionsRouter = router({
	/** The owner's view: columns from the published snapshot, Submissions newest first (ADR-0004). */
	list: protectedProcedure.input(z.object({ formId: z.uuid() })).query(async ({ ctx, input }) => {
		const [form] = await ctx.db
			.select({ id: forms.id, publishedContent: forms.publishedContent })
			.from(forms)
			.where(and(eq(forms.id, input.formId), eq(forms.ownerId, ctx.session.user.id)));
		if (!form) throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });

		const snapshot = Array.isArray(form.publishedContent)
			? (form.publishedContent as LabelledBlock[])
			: [];
		const fields = (collectFields(snapshot) as LabelledBlock[]).map((block) => ({
			id: block.id,
			label: labelOf(block),
			type: block.type
		}));
		const rows = await ctx.db
			.select({
				id: submissions.id,
				createdAt: submissions.createdAt,
				answers: submissions.answers
			})
			.from(submissions)
			.where(eq(submissions.formId, form.id))
			.orderBy(desc(submissions.createdAt), desc(submissions.id));
		return { fields, submissions: rows };
	}),

	/** The owner removes one Submission of their Form. */
	delete: protectedProcedure.input(z.object({ id: z.uuid() })).mutation(async ({ ctx, input }) => {
		const owned = ctx.db
			.select({ id: forms.id })
			.from(forms)
			.where(eq(forms.ownerId, ctx.session.user.id));
		const [deleted] = await ctx.db
			.delete(submissions)
			.where(and(eq(submissions.id, input.id), inArray(submissions.formId, owned)))
			.returning({ id: submissions.id });
		if (!deleted) throw new TRPCError({ code: "NOT_FOUND", message: "Submission not found" });
		return deleted;
	}),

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
