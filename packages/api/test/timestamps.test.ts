import { createDb } from "@tally-clone/db";
import { describe, expect, it } from "vitest";

import { appRouter } from "../src/routers/index";
import { TEST_DATABASE_URL } from "./config";
import { auth, signUpUser } from "./helpers";

// Regression: `timestamp` (without time zone) columns made "last edited" times depend on the
// Postgres session time zone, which differs between environments (and from the Node process TZ).
// Timestamps must be correct whatever the session time zone is.
describe.each(["UTC", "Pacific/Auckland", "America/Los_Angeles"])(
  "timestamps with Postgres session time zone %s",
  (zone) => {
    const url = `${TEST_DATABASE_URL}?options=${encodeURIComponent(`-c timezone=${zone}`)}`;

    it("stores createdAt and updatedAt as real instants", async () => {
      const { headers } = await signUpUser();
      const session = await auth.api.getSession({ headers });
      const caller = appRouter.createCaller({ db: createDb({ DATABASE_URL: url }), session });

      const before = Date.now();
      const created = await caller.forms.create({ title: "A" });
      const updated = await caller.forms.update({ id: created.id, title: "A2" });
      const after = Date.now();

      for (const ts of [created.createdAt, created.updatedAt, updated.updatedAt]) {
        expect(ts.getTime()).toBeGreaterThan(before - 5_000);
        expect(ts.getTime()).toBeLessThan(after + 5_000);
      }
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.updatedAt.getTime());
    });
  },
);
