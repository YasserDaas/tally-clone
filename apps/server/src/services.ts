import { createAuth } from "@tally-clone/auth";
import { createDb } from "@tally-clone/db";

import { ENV } from "./env.server";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db);
