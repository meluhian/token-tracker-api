import express, { type Express } from "express";
import swaggerUi from "swagger-ui-express";
import { countSnapshots, ensureSeeded } from "./db";
import { openApiSpec } from "./docs/openapi";
import { protocolsRouter, rankingHandler } from "./routes/protocols";

export function createApp(): Express {
  ensureSeeded();
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", snapshots: countSnapshots() });
  });

  // Registered before the router so "ranking" isn't read as a slug.
  app.get("/protocols/ranking", rankingHandler);
  app.use("/protocols", protocolsRouter);

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec as object));
  app.get("/openapi.json", (_req, res) => res.json(openApiSpec));

  app.use((_req, res) => res.status(404).json({ error: "Not found." }));
  return app;
}
