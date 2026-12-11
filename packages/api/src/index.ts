import { initTRPC, TRPCError } from "@trpc/server";

import { BlockErrors } from "./block-errors";
import type { Context } from "./context";

export const t = initTRPC.context<Context>().create({
	errorFormatter({ shape, error }) {
		const blockErrors = error.cause instanceof BlockErrors ? error.cause.errors : undefined;
		return { ...shape, data: { ...shape.data, blockErrors } };
	}
});

export const router = t.router;

export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
	if (!ctx.session) {
		throw new TRPCError({
			code: "UNAUTHORIZED",
			message: "Authentication required",
			cause: "No session"
		});
	}
	return next({
		ctx: {
			...ctx,
			session: ctx.session
		}
	});
});
