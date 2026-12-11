import type { Session } from "@tally-clone/auth";
import type { Database } from "@tally-clone/db";

export type Context = {
	session: Session | null;
	db: Database;
	/** Generates new Form ids. Defaults to `crypto.randomUUID`; tests inject one to force prefix collisions. */
	generateId?: () => string;
};
