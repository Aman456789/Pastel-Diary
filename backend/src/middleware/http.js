import helmet from "helmet";
import express from "express";
import { parseCookie } from "cookie";
import { limits } from "@pastel-diary/shared/limits.js";
import { catalogue, failure } from "@pastel-diary/shared/errors.js";

export function refuse(res, code, options = {}) {
  const payload = failure(code, options);
  if (payload.error.retryAfter)
    res.set("Retry-After", String(payload.error.retryAfter));
  res.status(catalogue[payload.error.code][0] ?? 500).json(payload);
}

const self = ["'self'"];
const none = ["'none'"];
const headers = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: self,
      scriptSrc: self,
      styleSrc: self,
      connectSrc: self,
      fontSrc: self,
      imgSrc: [...self, "blob:"],
      mediaSrc: [...self, "blob:"],
      objectSrc: none,
      baseUri: none,
      frameAncestors: none,
      formAction: self,
    },
  },
  referrerPolicy: { policy: "no-referrer" },
  frameguard: { action: "deny" },
  crossOriginResourcePolicy: { policy: "same-origin" },
  strictTransportSecurity: false,
});
const tlsHeaders = helmet.hsts();
export function secure(req, res, next) {
  res.set("Cache-Control", "no-store");
  headers(req, res, () => (req.secure ? tlsHeaders(req, res, next) : next()));
}

export function originRule(settings) {
  return (req, res, next) => {
    const supplied = req.headers.origin;
    const exact = supplied === settings.APP_ORIGIN;
    if (!exact && (supplied !== undefined || req.method !== "GET"))
      return refuse(res, "ORIGIN_FORBIDDEN");
    if (settings.NODE_ENV === "production" && !req.secure)
      return refuse(res, "ORIGIN_FORBIDDEN");
    req.cookies = parseCookie(req.headers.cookie ?? "");
    next();
  };
}

export const parseJSON = express.json({
  strict: true,
  inflate: false,
  limit: limits.payload,
});
export function payload(route) {
  return async (req, res, next) => {
    if (
      req.headers["content-length"] &&
      Number(req.headers["content-length"]) > limits.payload
    )
      return refuse(res, "PAYLOAD_TOO_LARGE");
    if (
      route.method === "GET" &&
      (req.headers["transfer-encoding"] ||
        Number(req.headers["content-length"]) > 0)
    )
      return refuse(res, "VALIDATION_ERROR");
    const params = route.params.safeParse(req.params);
    const query = route.query.safeParse(req.query);
    const body = await route.body.safeParseAsync(req.body);
    for (const parsed of [params, query, body]) {
      if (!parsed.success)
        return refuse(res, "VALIDATION_ERROR", { issues: parsed.error.issues });
    }
    req.body = body.data;
    next();
  };
}

export function errors(err, _req, res, _next) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  const code = new Map([
    ["entity.too.large", "PAYLOAD_TOO_LARGE"],
    ["entity.parse.failed", "VALIDATION_ERROR"],
    ["encoding.unsupported", "UNSUPPORTED_MEDIA_TYPE"],
    ["charset.unsupported", "UNSUPPORTED_MEDIA_TYPE"],
    ["request.size.invalid", "VALIDATION_ERROR"],
    ["request.aborted", "VALIDATION_ERROR"],
  ]).get(err?.type);
  refuse(res, code ?? "INTERNAL_ERROR");
}
