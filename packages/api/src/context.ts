import type { Session } from "@tally-clone/auth";
import type { Database } from "@tally-clone/db";

export type Context = {
  session: Session | null;
  db: Database;
};
