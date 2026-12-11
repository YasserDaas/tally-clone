import type { createAuth } from "@tally-clone/auth";
import type { Database } from "@tally-clone/db";
import { user } from "@tally-clone/db/schema/auth";
import { forms } from "@tally-clone/db/schema/forms";
import { and, eq } from "drizzle-orm";

import { formContentSchema } from "../form-content";
import { sampleForms } from "./forms";

export type SeedOptions = {
  db: Database;
  auth: ReturnType<typeof createAuth>;
  email: string;
  password: string;
  name: string;
};

export type SeedResult = {
  userId: string;
  forms: { id: string; title: string; created: boolean }[];
};

/**
 * Creates the Demo account (through Better Auth's sign-up API) and the sample Forms.
 * Idempotent: an existing account is reused and a Form is matched by (owner, title), never overwritten.
 */
export async function seedDemo({ db, auth, email, password, name }: SeedOptions): Promise<SeedResult> {
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  const userId =
    existing?.id ?? (await auth.api.signUpEmail({ body: { name, email, password } })).user.id;

  const result: SeedResult = { userId, forms: [] };
  for (const sample of sampleForms) {
    const content = formContentSchema.parse(sample.content);
    const [found] = await db
      .select({ id: forms.id })
      .from(forms)
      .where(and(eq(forms.ownerId, userId), eq(forms.title, sample.title)));
    if (found) {
      result.forms.push({ id: found.id, title: sample.title, created: false });
      continue;
    }
    const [row] = await db
      .insert(forms)
      .values({ ownerId: userId, title: sample.title, content })
      .returning({ id: forms.id });
    result.forms.push({ id: row!.id, title: sample.title, created: true });
  }
  return result;
}
