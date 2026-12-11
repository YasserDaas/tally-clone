import { forms } from "@tally-clone/db/schema/forms";
import { user } from "@tally-clone/db/schema/auth";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { fieldBlockSchemas, formContentSchema } from "../src/form-content";
import { sampleForms } from "../src/seed/forms";
import { seedDemo } from "../src/seed/index";
import { auth, db } from "./helpers";

const credentials = () => ({
  email: `demo-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
  password: "demo-password-1234",
  name: "Demo",
});

describe("seedDemo", () => {
  it("creates the Demo account and sample Forms that pass the content schema and use every Field block type", async () => {
    const creds = credentials();
    const result = await seedDemo({ db, auth, ...creds });

    expect(result.forms.length).toBeGreaterThanOrEqual(2);
    const rows = await db.select().from(forms).where(eq(forms.ownerId, result.userId));
    expect(rows).toHaveLength(result.forms.length);

    const types = new Set<string>();
    for (const row of rows) {
      const content = formContentSchema.parse(row.content);
      for (const block of content) types.add(block.type);
    }
    for (const schema of fieldBlockSchemas) expect(types).toContain(schema.shape.type.value);
  });

  it("can sign in with the seeded credentials", async () => {
    const creds = credentials();
    await seedDemo({ db, auth, ...creds });
    const res = await auth.api.signInEmail({
      body: { email: creds.email, password: creds.password },
    });
    expect(res.user.email).toBe(creds.email);
  });

  it("is idempotent: running twice creates no duplicate account or Forms", async () => {
    const creds = credentials();
    const first = await seedDemo({ db, auth, ...creds });
    const second = await seedDemo({ db, auth, ...creds });

    expect(second.userId).toBe(first.userId);
    expect(second.forms.every((f) => !f.created)).toBe(true);
    expect(await db.select().from(user).where(eq(user.email, creds.email))).toHaveLength(1);
    expect(await db.select().from(forms).where(eq(forms.ownerId, first.userId))).toHaveLength(
      first.forms.length,
    );
  });
});

describe("sampleForms", () => {
  it("every sample Form parses with the content schema", () => {
    for (const form of sampleForms) {
      expect(formContentSchema.safeParse(form.content).success, form.title).toBe(true);
    }
  });
});
