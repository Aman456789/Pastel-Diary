import { randomUUID } from "node:crypto";
import pino from "pino";

// No request objects, routes, headers, client identifiers or exception messages.
export function requestLog(destination = process.stdout) {
  const logger = pino({ base: null }, destination);
  return (_req, res, next) => {
    const requestId = randomUUID();
    const start = performance.now();
    res.setHeader("X-Request-ID", requestId);
    res.once("finish", () =>
      logger.info({
        event: "http",
        requestId,
        code: res.statusCode,
        ms: Math.round(performance.now() - start),
      }),
    );
    next();
  };
}
