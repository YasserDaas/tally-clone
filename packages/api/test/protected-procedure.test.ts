import { describe, expect, it } from "vitest";

import { callerFor, signUpUser } from "./helpers";

describe("protectedProcedure", () => {
  it("rejects a call without a session with UNAUTHORIZED", async () => {
    const caller = await callerFor();
    await expect(caller.privateData()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("allows a call from a freshly signed-up user", async () => {
    const { email, headers } = await signUpUser();
    const caller = await callerFor(headers);
    const result = await caller.privateData();
    expect(result.user.email).toBe(email);
  });
});
