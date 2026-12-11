import { createAuth } from "@tally-clone/auth";
import { createDb } from "@tally-clone/db";

import { seedDemo } from "./index";

// Usage: DATABASE_URL=... bun db:seed   (DEMO_EMAIL / DEMO_PASSWORD / DEMO_NAME optional)
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const email = process.env.DEMO_EMAIL ?? "demo@example.com";
const password = process.env.DEMO_PASSWORD ?? "demo-password-1234";
const name = process.env.DEMO_NAME ?? "Demo";

const db = createDb({ DATABASE_URL });
// Sign-up hashes the password independently of the auth secret/URL, so placeholders are fine here.
const auth = createAuth(
  {
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "seed-script-secret-not-used-for-hashing",
    CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  },
  db,
);

const result = await seedDemo({ db, auth, email, password, name });
console.log(`Demo account: ${email}`);
for (const f of result.forms) console.log(`${f.created ? "created" : "exists "}  ${f.title}`);
process.exit(0);
