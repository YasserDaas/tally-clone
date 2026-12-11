import { spawnSync } from "node:child_process";

import pg from "pg";

import { TEST_DATABASE_URL } from "./config";

// Creates the test database (if missing) on the docker compose Postgres and pushes the schema.
export default async function setup() {
  const admin = new pg.Client({
    connectionString: TEST_DATABASE_URL.replace(/\/[^/]+$/, "/postgres"),
  });
  await admin.connect();
  const dbName = new URL(TEST_DATABASE_URL).pathname.slice(1);
  const exists = await admin.query("select 1 from pg_database where datname = $1", [dbName]);
  if (exists.rowCount === 0) await admin.query(`create database "${dbName}"`);
  await admin.end();

  const push = spawnSync("bun", ["x", "drizzle-kit", "push", "--force"], {
    cwd: new URL("../../db", import.meta.url),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    encoding: "utf8",
  });
  if (push.status !== 0)
    throw new Error(`drizzle-kit push failed:\n${push.stdout}\n${push.stderr}`);
}
