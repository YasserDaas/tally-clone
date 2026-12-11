import { createAuth } from "@tally-clone/auth";
import { createDb } from "@tally-clone/db";

import { appRouter } from "../src/routers/index";
import { TEST_DATABASE_URL } from "./config";

export const db = createDb({ DATABASE_URL: TEST_DATABASE_URL });
export const auth = createAuth(
	{
		BETTER_AUTH_URL: "http://localhost:5173",
		BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
		CORS_ORIGIN: "http://localhost:5173"
	},
	db
);

let counter = 0;

/** Signs up a fresh user and returns request headers carrying their session cookie. */
export async function signUpUser() {
	const email = `user-${Date.now()}-${counter++}@example.com`;
	const res = await auth.api.signUpEmail({
		body: { name: "Test User", email, password: "password1234" },
		asResponse: true
	});
	const cookie = res.headers
		.getSetCookie()
		.map((c) => c.split(";")[0])
		.join("; ");
	return { email, headers: new Headers({ cookie }) };
}

/** tRPC caller whose context mirrors the server's createContext for the given request headers. */
export async function callerFor(headers?: Headers, generateId?: () => string) {
	const session = headers ? await auth.api.getSession({ headers }) : null;
	return appRouter.createCaller({ db, session, generateId });
}
