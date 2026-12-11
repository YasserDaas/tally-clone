import { forms } from "@tally-clone/db/schema/forms";
import { submissions } from "@tally-clone/db/schema/submissions";
import type { Database } from "@tally-clone/db";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { formContentSchema } from "../form-content";
import { protectedProcedure, router } from "../index";

const formId = z.object({ id: z.uuid() });
const titleSchema = z.string().trim().min(1).max(200);

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Form not found" });

/** Adds `hasUnpublishedChanges`: published, and edited since (ADR-0004). */
const withPublishState = <T extends { publishedAt: Date | null; updatedAt: Date }>(form: T) => ({
	...form,
	hasUnpublishedChanges: form.publishedAt !== null && form.updatedAt > form.publishedAt
});

/**
 * Inserts a Form under a fresh uuid. The public id is the uuid's first 8 hex characters (ADR-0004),
 * kept unique by the `forms_id_prefix_idx` index. A taken prefix makes the insert a no-op, and a new
 * uuid is drawn; the index decides atomically, so concurrent inserts cannot share a prefix.
 */
async function insertForm(
	ctx: { db: Database; generateId?: () => string },
	values: Omit<typeof forms.$inferInsert, "id">
) {
	const generate = ctx.generateId ?? (() => crypto.randomUUID());
	for (let attempt = 0; attempt < 20; attempt++) {
		const [form] = await ctx.db
			.insert(forms)
			.values({ ...values, id: generate() })
			.onConflictDoNothing()
			.returning();
		if (form) return form;
	}
	throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not allocate a Form id" });
}

export const formsRouter = router({
	list: protectedProcedure.query(async ({ ctx }) => {
		const rows = await ctx.db
			.select({
				id: forms.id,
				title: forms.title,
				createdAt: forms.createdAt,
				updatedAt: forms.updatedAt,
				publishedAt: forms.publishedAt,
				submissionCount: count(submissions.id)
			})
			.from(forms)
			.leftJoin(submissions, eq(submissions.formId, forms.id))
			.where(eq(forms.ownerId, ctx.session.user.id))
			.groupBy(forms.id)
			.orderBy(desc(forms.updatedAt));
		return rows.map(withPublishState);
	}),

	get: protectedProcedure.input(formId).query(async ({ ctx, input }) => {
		const [form] = await ctx.db
			.select()
			.from(forms)
			.where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)));
		if (!form) throw notFound();
		return withPublishState(form);
	}),

	create: protectedProcedure
		.input(z.object({ title: titleSchema.optional() }))
		.mutation(async ({ ctx, input }) => {
			const form = await insertForm(ctx, {
				ownerId: ctx.session.user.id,
				title: input.title ?? "Untitled form"
			});
			return withPublishState(form);
		}),

	update: protectedProcedure
		.input(
			formId
				.extend({ title: titleSchema.optional(), content: formContentSchema.optional() })
				.refine((v) => v.title !== undefined || v.content !== undefined, {
					message: "Provide a title and/or content"
				})
		)
		.mutation(async ({ ctx, input }) => {
			const { id, ...changes } = input;
			const [form] = await ctx.db
				.update(forms)
				.set({ ...changes, updatedAt: sql`now()` })
				.where(and(eq(forms.id, id), eq(forms.ownerId, ctx.session.user.id)))
				.returning();
			if (!form) throw notFound();
			return withPublishState(form);
		}),

	publish: protectedProcedure.input(formId).mutation(async ({ ctx, input }) => {
		const [form] = await ctx.db
			.update(forms)
			.set({
				publishedTitle: forms.title,
				publishedContent: forms.content,
				publishedAt: sql`now()`
			})
			.where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)))
			.returning();
		if (!form) throw notFound();
		return withPublishState(form);
	}),

	unpublish: protectedProcedure.input(formId).mutation(async ({ ctx, input }) => {
		const [form] = await ctx.db
			.update(forms)
			.set({ publishedAt: null })
			.where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)))
			.returning();
		if (!form) throw notFound();
		return withPublishState(form);
	}),

	delete: protectedProcedure.input(formId).mutation(async ({ ctx, input }) => {
		const [deleted] = await ctx.db
			.delete(forms)
			.where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)))
			.returning({ id: forms.id });
		if (!deleted) throw notFound();
		return deleted;
	}),

	duplicate: protectedProcedure.input(formId).mutation(async ({ ctx, input }) => {
		const [source] = await ctx.db
			.select()
			.from(forms)
			.where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)));
		if (!source) throw notFound();
		const copy = await insertForm(ctx, {
			ownerId: ctx.session.user.id,
			title: `Copy of ${source.title}`.slice(0, 200),
			content: source.content
		});
		return withPublishState(copy);
	})
});
