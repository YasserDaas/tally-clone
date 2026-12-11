// Postgres from docker-compose (`POSTGRES_PORT=... bun db:start`); a dedicated database keeps dev data safe.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  `postgresql://postgres:${process.env.POSTGRES_PASSWORD ?? "password"}@localhost:${process.env.POSTGRES_PORT ?? "5432"}/tally-clone-test`;
