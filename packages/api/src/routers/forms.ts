import { forms } from "@tally-clone/db/schema/forms";
import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { formContentSchema } from "../form-content";
import { protectedProcedure, router } from "../index";

const formId = z.object({ id: z.uuid() });
const titleSchema = z.string().trim().min(1).max(200);

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "Form not found" });

export const formsRouter = router({
  list: protectedProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: forms.id,
        title: forms.title,
        createdAt: forms.createdAt,
        updatedAt: forms.updatedAt,
      })
      .from(forms)
      .where(eq(forms.ownerId, ctx.session.user.id))
      .orderBy(desc(forms.updatedAt)),
  ),

  get: protectedProcedure.input(formId).query(async ({ ctx, input }) => {
    const [form] = await ctx.db
      .select()
      .from(forms)
      .where(and(eq(forms.id, input.id), eq(forms.ownerId, ctx.session.user.id)));
    if (!form) throw notFound();
    return form;
  }),

  create: protectedProcedure
    .input(z.object({ title: titleSchema.optional() }))
    .mutation(async ({ ctx, input }) => {
      const [form] = await ctx.db
        .insert(forms)
        .values({ ownerId: ctx.session.user.id, title: input.title ?? "Untitled form" })
        .returning();
      return form!;
    }),

  update: protectedProcedure
    .input(
      formId
        .extend({ title: titleSchema.optional(), content: formContentSchema.optional() })
        .refine((v) => v.title !== undefined || v.content !== undefined, {
          message: "Provide a title and/or content",
        }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...changes } = input;
      const [form] = await ctx.db
        .update(forms)
        .set({ ...changes, updatedAt: new Date() })
        .where(and(eq(forms.id, id), eq(forms.ownerId, ctx.session.user.id)))
        .returning();
      if (!form) throw notFound();
      return form;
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
    const [copy] = await ctx.db
      .insert(forms)
      .values({
        ownerId: ctx.session.user.id,
        title: `Copy of ${source.title}`.slice(0, 200),
        content: source.content,
      })
      .returning();
    return copy!;
  }),
});
