import { test, expect } from "vitest";
import { randomBytes } from "node:crypto";
import { config } from "../src/config/index.js";
const fresh = () => randomBytes(32).toString("base64url");
const env = {
  APP_ORIGIN: "http://localhost:5173",
  SESSION_SECRET: fresh(),
  PHRASE_HASH_SECRET: fresh(),
  MONGODB_URI: "mongodb://tester:" + fresh() + "@127.0.0.1:27018/pastel_test",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
  SMTP_SECURE: "false",
  MAIL_FROM: "test@example.test",
};
test("V-112 accepts defaults and explicit boundary", () => {
  expect(config(env)).toMatchObject({
    PORT: 3000,
    MEDIA_MEMORY_BUDGET_MB: 256,
    TRUST_PROXY: 0,
    BCRYPT_QUEUE_LIMIT: 20,
    SMTP_SECURE: false,
  });
  expect(
    config({ ...env, MEDIA_MEMORY_BUDGET_MB: "11", PORT: "65535" }).PORT,
  ).toBe(65535);
});
test.each(Object.keys(env))("missing %s fails closed", (name) => {
  expect(() => config({ ...env, [name]: undefined })).toThrow(
    "Invalid configuration: " + name,
  );
});
test.each([
  ["SESSION_SECRET", fresh().slice(1)],
  ["SESSION_SECRET", "replace-with-random-32-bytes-or-more"],
  ["PHRASE_HASH_SECRET", env.SESSION_SECRET],
  ["SMTP_PORT", "0"],
  ["SMTP_HOST", "example.com"],
  ["TRUST_PROXY", "true"],
  ["TRUST_PROXY", "-1"],
  ["TRUST_PROXY", "1"],
  ["MEDIA_MEMORY_BUDGET_MB", "10"],
  ["APP_ORIGIN", "http://example.test"],
  ["APP_ORIGIN", "http://localhost/"],
  ["APP_ORIGIN", "http://localhost:5173/abc"],
  ["BCRYPT_QUEUE_LIMIT", "0"],
  ["HANDSHAKES_PER_IP_MINUTE", "1e2"],
  ["PORT", "65536"],
  ["LOGIN_DELAY_MAX_SECONDS", "0"],
  ["MONGODB_URI", "mongodb://127.0.0.1/test"],
  ["MONGODB_URI", "replace-with-local-authenticated-uri"],
])("reject invalid %s without echoing secrets", (name, value) => {
  expect(() => config({ ...env, [name]: value })).toThrow(
    new Error("Invalid configuration: " + name),
  );
});
test("requires TLS in production and ordered delays", () => {
  expect(() => config({ ...env, NODE_ENV: "production" })).toThrow(
    "APP_ORIGIN",
  );
  expect(() => config({ ...env, LOGIN_DELAY_INITIAL_SECONDS: "31" })).toThrow(
    "LOGIN_DELAY_MAX_SECONDS",
  );
});
test("SEC-T-28 equivalent key bytes cannot serve both purposes", () => {
  const bytes = randomBytes(32);
  expect(() =>
    config({
      ...env,
      SESSION_SECRET: bytes.toString("hex"),
      PHRASE_HASH_SECRET: bytes.toString("base64url"),
    }),
  ).toThrow("PHRASE_HASH_SECRET");
});
test("SEC-T-28 nonlocal SMTP must negotiate TLS and cannot take placeholders", () => {
  const prod = {
    ...env,
    NODE_ENV: "production",
    APP_ORIGIN: "https://diary.example.test",
    MONGODB_URI: env.MONGODB_URI + "?tls=true",
    SMTP_HOST: "mail.example.test",
    SMTP_USER: "test",
    SMTP_PASS: fresh(),
  };
  expect(config(prod).smtpTransport).toEqual({
    secure: false,
    requireTLS: true,
  });
  expect(config({ ...prod, SMTP_SECURE: "true" }).smtpTransport).toEqual({
    secure: true,
    requireTLS: false,
  });
  expect(config(env).smtpTransport).toEqual({
    secure: false,
    requireTLS: false,
  });
  expect(() => config({ ...prod, SMTP_PASS: "replace-with-password" })).toThrow(
    "SMTP_PASS",
  );
  expect(() => config({ ...prod, MONGODB_URI: env.MONGODB_URI })).toThrow(
    "MONGODB_URI",
  );
  expect(() => config({ ...prod, APP_DOMAIN: "elsewhere.test" })).toThrow(
    "APP_DOMAIN",
  );
});
