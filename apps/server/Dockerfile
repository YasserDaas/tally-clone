FROM oven/bun:1 AS builder
WORKDIR /app

COPY . .
RUN --mount=type=secret,id=web_env,target=/app/apps/web/.env.local --mount=type=secret,id=server_env,target=/app/apps/server/.env.local --mount=type=cache,target=/root/.bun/install/cache bun install

ENV NODE_ENV=production
RUN --mount=type=secret,id=web_env,target=/app/apps/web/.env.local --mount=type=secret,id=server_env,target=/app/apps/server/.env.local bun run build

FROM oven/bun:1 AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app /app

EXPOSE 3000

WORKDIR /app/apps/server
# Run as the image's unprivileged user
USER bun
# Apply pending Drizzle migrations (packages/db/src/migrations), then start the API + SPA server.
# Migrating is idempotent; with one replica there is no race. The server reads $PORT (Railway sets it).
CMD ["sh", "-c", "bun run --cwd ../../packages/db db:migrate:deploy && exec bun dist/index.mjs"]
