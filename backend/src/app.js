import express from "express";
import { createServer } from "node:http";
import { requestLog } from "./utils/logger.js";
import { secure, originRule, errors, refuse } from "./middleware/http.js";

import { health } from "./controllers/health.js";

export function createApp(
  settings,
  { destination = process.stdout, readiness = undefined } = {},
) {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.enable("strict routing");
  app.enable("case sensitive routing");
  app.set("query parser", "simple");
  app.set("trust proxy", settings.TRUST_PROXY);
  app.use(requestLog(destination), secure, originRule(settings));
  // Express otherwise treats HEAD as GET and generates an automatic OPTIONS response.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "POST")
      return refuse(res, "NOT_FOUND");
    next();
  });
  health(app, readiness);
  app.use((_req, res) => refuse(res, "NOT_FOUND"));
  app.use(errors);
  return app;
}

export function httpServer(app) {
  return createServer(
    {
      requestTimeout: 30000,
      headersTimeout: 10000,
      keepAliveTimeout: 5000,
      connectionsCheckingInterval: 1000,
      maxHeaderSize: 16384,
    },
    app,
  );
}
