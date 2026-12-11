import { formsRouter } from "./forms";
import { publicRouter } from "./public";
import { protectedProcedure, publicProcedure, router } from "../index";

export const appRouter = router({
	forms: formsRouter,
	public: publicRouter,
	healthCheck: publicProcedure.query(() => {
		return "OK";
	}),
	privateData: protectedProcedure.query(({ ctx }) => {
		return {
			message: "This is private",
			user: ctx.session.user
		};
	})
});
export type AppRouter = typeof appRouter;
