import { appRouter } from "@tally-clone/api/routers/index";
import { trpcServer } from "@hono/trpc-server";
import { initLogger } from "evlog";
import { createAuthMiddleware, type BetterAuthInstance } from "evlog/better-auth";
import { createFsDrain } from "evlog/fs";
import { evlog, type EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import { resolve } from "node:path";

import { createContext } from "./context";
import { auth } from "./services";
import { spa } from "./spa";

initLogger({
  env: { service: "tally-clone-server" },
});

const identifyUser = createAuthMiddleware(auth as BetterAuthInstance, {
  exclude: ["/api/auth/**"],
  maskEmail: true,
});

const app = new Hono<EvlogVariables>();

app.use(evlog({ drain: process.env.NODE_ENV === "production" ? undefined : createFsDrain() }));
app.use("*", async (c, next) => {
  await identifyUser(c.get("log"), c.req.raw.headers, c.req.path);
  await next();
});

app.on(["POST", "GET"], "/api/auth/*", async (c) => auth.handler(c.req.raw));

app.use(
  "/trpc/*",
  trpcServer({
    endpoint: "/trpc",
    router: appRouter,
    createContext: (_opts, context) => {
      return createContext({ context });
    },
  }),
);

app.get("/healthz", (c) => c.text("OK"));

// Same-origin SPA (ADR-0001): built by apps/web into build/client; mounted after the API routes.
// From src/ or dist/ the web build is two levels up and across.
app.use("*", spa(process.env.WEB_DIST ?? resolve(import.meta.dir, "../../web/build/client")));

export default app;
