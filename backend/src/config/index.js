import { z } from "zod";
import { isIP } from "node:net";
import mongoose from "mongoose";
const loopback = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const integer = (min, max = Number.MAX_SAFE_INTEGER) =>
  z
    .string()
    .regex(/^(0|[1-9]\d*)$/)
    .transform(Number)
    .pipe(z.int().min(min).max(max));
const port = integer(1, 65535);
const positive = integer(1);
const host = z
  .string()
  .refine((s) => z.hostname().safeParse(s).success || isIP(s) !== 0);
const hexKey = /^(?:[a-f0-9]{2}){32,}$/i;
const placeholder = /replace-with|placeholder|changeme/i;
const keyBytes = (value) =>
  Buffer.from(value, hexKey.test(value) ? "hex" : "base64url");
const key = z.string().refine((value) => {
  if (placeholder.test(value)) return false;
  const hex = hexKey.test(value);
  if (!hex && !/^[A-Za-z0-9_-]{43,}$/.test(value)) return false;
  const decoded = keyBytes(value);
  return (
    decoded.length >= 32 &&
    new Set(decoded).size >= 16 &&
    (hex || decoded.toString("base64url") === value)
  );
});
const schema = z.object({
  NODE_ENV: z
    .enum(["test", "development", "production"])
    .default("development"),
  PORT: port.default(3000),
  APP_ORIGIN: z.url(),
  APP_DOMAIN: z.hostname().optional(),
  MONGODB_URI: z.string().min(1),
  SESSION_SECRET: key,
  PHRASE_HASH_SECRET: key,
  SMTP_HOST: host,
  SMTP_PORT: port,
  SMTP_SECURE: z.enum(["true", "false"]).transform((s) => s === "true"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  MAIL_FROM: z.email(),
  MEDIA_MEMORY_BUDGET_MB: integer(
    11,
    Math.floor(Number.MAX_SAFE_INTEGER / 1048576),
  ).default(256),
  TRUST_PROXY: integer(0).default(0),
  LOGIN_ACCOUNT_FAILURES: positive.default(10),
  LOGIN_ACCOUNT_WINDOW_SECONDS: positive.default(900),
  LOGIN_DELAY_INITIAL_SECONDS: positive.default(1),
  LOGIN_DELAY_MAX_SECONDS: positive.default(30),
  HANDSHAKES_PER_IP_MINUTE: positive.default(30),
  ROOM_ACTIONS_PER_USER_MINUTE: positive.default(30),
  ACKS_PER_USER_MINUTE: positive.default(1000),
  BCRYPT_CONCURRENCY: positive.default(4),
  BCRYPT_QUEUE_LIMIT: positive.default(20),
});
export function config(env = process.env) {
  const result = schema.safeParse(env);
  const fail = (name) => {
    throw new Error("Invalid configuration: " + name);
  };
  if (!result.success) return fail(String(result.error.issues[0].path[0]));
  const c = result.data;
  const prod = c.NODE_ENV === "production";
  const url = new URL(c.APP_ORIGIN);
  if (
    c.APP_ORIGIN !== url.origin ||
    !(
      url.protocol === "https:" ||
      (!prod && url.protocol === "http:" && loopback.has(url.hostname))
    )
  )
    fail("APP_ORIGIN");
  if (c.APP_DOMAIN && c.APP_DOMAIN !== url.hostname) fail("APP_DOMAIN");
  if (keyBytes(c.SESSION_SECRET).equals(keyBytes(c.PHRASE_HASH_SECRET)))
    fail("PHRASE_HASH_SECRET");
  if (c.LOGIN_DELAY_MAX_SECONDS < c.LOGIN_DELAY_INITIAL_SECONDS)
    fail("LOGIN_DELAY_MAX_SECONDS");
  if (!prod && (c.TRUST_PROXY || !loopback.has(c.SMTP_HOST)))
    fail(c.TRUST_PROXY ? "TRUST_PROXY" : "SMTP_HOST");
  if (loopback.has(c.SMTP_HOST)) {
    if (c.SMTP_USER || c.SMTP_PASS || c.SMTP_SECURE) fail("SMTP_HOST");
  } else {
    if (!c.SMTP_USER.trim() || placeholder.test(c.SMTP_USER)) fail("SMTP_USER");
    if (!c.SMTP_PASS.trim() || placeholder.test(c.SMTP_PASS)) fail("SMTP_PASS");
  }
  try {
    const db = new URL(c.MONGODB_URI);
    if (
      !["mongodb:", "mongodb+srv:"].includes(db.protocol) ||
      !db.username ||
      !db.password ||
      placeholder.test(decodeURIComponent(db.password)) ||
      !/^\/[A-Za-z0-9_-]+$/.test(db.pathname) ||
      (!prod && (!loopback.has(db.hostname) || db.protocol !== "mongodb:")) ||
      (prod &&
        db.protocol === "mongodb:" &&
        db.searchParams.get("tls") !== "true")
    )
      fail("MONGODB_URI");
    for (const [k, v] of db.searchParams) {
      if (
        !["authSource", "tls", "retryWrites", "w", "directConnection"].includes(
          k,
        ) ||
        (k === "tls" && v !== "true")
      )
        fail("MONGODB_URI");
    }
    new mongoose.mongo.MongoClient(c.MONGODB_URI);
  } catch {
    fail("MONGODB_URI");
  }
  const smtpTransport = Object.freeze({
    secure: c.SMTP_SECURE,
    requireTLS: !loopback.has(c.SMTP_HOST) && !c.SMTP_SECURE,
  });
  return Object.freeze({ ...c, smtpTransport });
}
