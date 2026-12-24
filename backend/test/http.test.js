import express from "express";
import { randomUUID } from "node:crypto";
import { Writable } from "node:stream";
import { expect, test, vi } from "vitest";
import { mkdirSync, mkdtempSync, readdirSync, rmdirSync } from "node:fs";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import request from "supertest";
import { createApp, httpServer } from "../src/app.js";
import { fixedWindow } from "../src/middleware/limits.js";
import { secure, parseJSON, payload, errors } from "../src/middleware/http.js";
import { routes } from "@pastel-diary/shared/schemas/rest.js";
import { requestLog } from "../src/utils/logger.js";

const settings = {
  TRUST_PROXY: 0,
  APP_ORIGIN: "http://localhost:5173",
  NODE_ENV: "test",
};
const health = "/api/health";
const path = health + "/ready";
function capture() {
  const records = [];
  const destination = new Writable({
    write(chunk, _, done) {
      records.push(JSON.parse(String(chunk)));
      done();
    },
  });
  return { records, destination };
}
function client(readiness = undefined) {
  const { destination, records } = capture();
  const app = createApp(settings, { destination, readiness });
  return { http: request(app), records };
}
function headers(response) {
  const h = response.headers;
  expect(h["x-powered-by"]).toBeUndefined();
  expect(h["access-control-allow-origin"]).toBeUndefined();
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["cross-origin-resource-policy"]).toBe("same-origin");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["cache-control"]).toBe("no-store");
  expect(h["x-frame-options"]).toBe("DENY");
  const csp = h["content-security-policy"];
  for (const key of ["script", "style", "font", "connect", "default"])
    expect(csp).toContain(key + "-src 'self'");
  for (const key of ["object-src", "base-uri", "frame-ancestors"])
    expect(csp).toContain(key + " 'none'");
  for (const key of ["img", "media"])
    expect(csp).toContain(key + "-src 'self' blob:");
  expect(csp).not.toMatch(/unsafe|data:/);
}
test("V-122 liveness and readiness separate, no sensitive reason", async () => {
  const probe = { indexesVerified: false, ping: async () => true };
  const { http } = client(probe);
  headers(await http.get(health).expect(200, { status: "ok" }));
  headers(await http.get(path).expect(503, { status: "unavailable" }));
  probe.indexesVerified = true;
  await http.get(path).expect(200, { status: "ok" });
  probe.ping = async () => {
    throw Error("private");
  };
  await http.get(path).expect(503, { status: "unavailable" });
  probe.ping = async () => {
    probe.indexesVerified = false;
    return true;
  };
  await http.get(path).expect(503, { status: "unavailable" });
  await http.get(health).expect(200, { status: "ok" });
});
test("BT-06 SEC-T-30 exact origin on mutations, no CORS, reject unknown methods and paths", async () => {
  const { http } = client();
  await http.get(health).set("Origin", settings.APP_ORIGIN).expect(200);
  for (const origin of [
    "null",
    "https://example.test",
    settings.APP_ORIGIN + "/",
  ]) {
    const denied = await http.get(health).set("Origin", origin).expect(403);
    headers(denied);
    expect(denied.body.error.code).toBe("ORIGIN_FORBIDDEN");
  }
  await http.post(health).expect(403);
  await http.post(health).set("Origin", settings.APP_ORIGIN).expect(404);
  await http.head(health).set("Origin", settings.APP_ORIGIN).expect(404);
  await http.options(health).set("Origin", settings.APP_ORIGIN).expect(404);
  for (const suffix of ["/", "-missing", "/READY"])
    headers(await http.get(health + suffix).expect(404));
  await http.get(health + "?unexpected=1").expect(400);
});
test("SEC-T-38 per-IP limits ignore spoofed forwarding headers and are independent", async () => {
  const { http } = client();
  for (let i = 0; i < 60; i++)
    await http
      .get(health)
      .set("X-Forwarded-For", "192.0.2." + (i + 1))
      .expect(200);
  const response = await http.get(health).expect(429);
  expect(response.body.error.code).toBe("RATE_LIMITED");
  expect(response.body.error.retryAfter).toBe(
    Number(response.headers["retry-after"]),
  );
  await http.get(path).expect(503);
  let now = 0;
  const take = fixedWindow(1, 60000, () => now, 1);
  expect(take("a")).toBe(0);
  now = 59999;
  expect(take("b")).toBe(1);
  expect(take("a")).toBe(1);
  now++;
  expect(take("a")).toBe(0);
});
test("BT-18/19 SEC-T-16/23 markers, parser boundaries and failures", async () => {
  const { records, destination } = capture();
  const marker = randomUUID();
  const app = express();
  app.use(requestLog(destination), secure);
  let calls = 0;
  app.post(
    routes["API-02"].path,
    parseJSON,
    payload(routes["API-02"]),
    (_req, _res) => {
      calls++;
      throw new Error(marker);
    },
  );
  app.use(errors);
  const http = request(app);
  const send = (body) =>
    http
      .post(routes["API-02"].path)
      .set("Content-Type", "application/json")
      .set("Cookie", "probe=" + marker)
      .send(body);
  const json = JSON.stringify({ email: "test@example.test", password: marker });
  for (const [body, status, code] of [
    [json.padEnd(16384), 500, "INTERNAL_ERROR"],
    [json.padEnd(16385), 413, "PAYLOAD_TOO_LARGE"],
    [json.padEnd(17408), 413, "PAYLOAD_TOO_LARGE"],
    ['{"email":', 400, "VALIDATION_ERROR"],
    [
      JSON.stringify({ email: { $ne: marker }, password: marker }),
      400,
      "VALIDATION_ERROR",
    ],
  ]) {
    const response = await send(body).expect(status);
    headers(response);
    expect(response.body.error.code).toBe(code);
    expect(response.text).not.toContain(marker);
  }
  expect(calls).toBe(1);
  const raw = client();
  await raw.http.get(health + "?" + marker + "=" + marker).expect(400);
  expect(JSON.stringify([...records, ...raw.records])).not.toContain(marker);
  expect(records).toHaveLength(5);
  for (const record of records)
    expect(Object.keys(record).sort()).toEqual([
      "code",
      "event",
      "level",
      "ms",
      "requestId",
      "time",
    ]);
});
test("bounded deadlines and correct proxy scope", async () => {
  const { destination } = capture();
  const app = createApp(
    { ...settings, TRUST_PROXY: 1, NODE_ENV: "production" },
    { destination },
  );
  await request(app).get(health).expect(403);
  const r = await request(app)
    .get(health)
    .set("X-Forwarded-Proto", "https")
    .expect(200);
  expect(r.headers["strict-transport-security"]).toContain("max-age=");
  const server = httpServer(app);
  expect([
    server.requestTimeout,
    server.headersTimeout,
    server.keepAliveTimeout,
  ]).toEqual([30000, 10000, 5000]);
});
test("SEC-T-23 success and rejection leave no files or diagnostic markers", async () => {
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(resolve(".cache", "audit-"));
  try {
    for (const key of ["TEMP", "TMP", "TMPDIR"]) vi.stubEnv(key, dir);
    expect(tmpdir()).toBe(dir);
    const marker = randomUUID();
    const { http, records } = client();
    await http.get(health).set("User-Agent", marker).expect(200);
    await http
      .get(path)
      .set("Cookie", "test=" + marker)
      .expect(503);
    await http.get(health + "?q=" + marker).expect(400);
    expect(records.map((log) => log.code)).toEqual([200, 503, 400]);
    expect(JSON.stringify(records).includes(marker)).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  } finally {
    vi.unstubAllEnvs();
    rmdirSync(dir);
  }
});
