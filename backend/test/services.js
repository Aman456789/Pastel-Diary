import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createConnection } from "node:net";
import { mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { once } from "node:events";
import { config } from "../src/config/index.js";

const fresh = () => randomBytes(32).toString("base64url");
const host = "127.0.0.1";
const mongoPort = 27018,
  smtpPort = 1026,
  webPort = 8026;
function probe(port) {
  return new Promise((done) => {
    const socket = createConnection({ host, port });
    const finish = (up) => {
      socket.destroy();
      done(up);
    };
    socket.once("error", () => finish(false));
    socket.once("connect", () => finish(true));
    socket.setTimeout(500, () => finish(false));
  });
}

// Start dedicated processes with no inherited mail relay settings or app secrets.
export async function isolatedServices() {
  const base = resolve(".cache", "mongo-data");
  await mkdir(base, { recursive: true });
  if ((await realpath(base)) !== base)
    throw Error("Unexpected database parent");
  if (
    (await Promise.all([mongoPort, smtpPort, webPort].map(probe))).some(Boolean)
  )
    throw Error("Test service port occupied");
  const data = await mkdtemp(join(base, "test-"));
  const children = [];
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) =>
      /^(PATH|SystemRoot|WINDIR|ComSpec|PATHEXT|HOME|USERPROFILE)$/i.test(k),
    ),
  );
  function launch(bin, args) {
    const child = spawn(bin, args, {
      windowsHide: true,
      env: { ...env, TMP: data, TEMP: data, TMPDIR: data },
      stdio: "ignore",
    });
    child.on("error", () => {
      child.failed = true;
    });
    children.push(child);
    return child;
  }
  async function close() {
    for (const child of children.reverse()) {
      if (!child.pid || child.exitCode !== null || child.signalCode) continue;
      const end = once(child, "exit");
      child.kill("SIGTERM");
      await end;
    }
    if (
      dirname(data) === base &&
      (await realpath(data)) === data &&
      data.startsWith(join(base, "test-"))
    ) {
      await rm(data, { recursive: true, maxRetries: 5, retryDelay: 300 });
    }
  }
  try {
    const mongo = launch(process.env.MONGOD_BIN || "mongod", [
      "--bind_ip",
      host,
      "--port",
      String(mongoPort),
      "--dbpath",
      data,
      "--auth",
      "--wiredTigerCacheSizeGB",
      "0.25",
      "--quiet",
    ]);
    const mail = launch("mailpit", [
      "--listen",
      host + ":" + webPort,
      "--smtp",
      host + ":" + smtpPort,
      "--disable-version-check",
      "--smtp-disable-rdns",
      "--smtp-allowed-recipients",
      "@example[.]test$",
    ]);
    for (let i = 0; ; i++) {
      if (
        [mongo, mail].some((p) => p.failed || p.exitCode !== null) ||
        i >= 150
      )
        throw Error(
          "Test services failed to start. Check mongod and mailpit paths and ports.",
        );
      if (
        (await Promise.all([mongoPort, smtpPort, webPort].map(probe))).every(
          Boolean,
        )
      )
        break;
      await sleep(200);
    }
    const db = "pastel_diary_test";
    const password = fresh();
    const bootstrap = new mongoose.mongo.MongoClient(
      "mongodb://" + host + ":" + mongoPort + "/admin",
      { serverSelectionTimeoutMS: 4000 },
    );
    const initial = fresh();
    try {
      await bootstrap.connect();
      await bootstrap.db().command({
        createUser: "setup",
        pwd: initial,
        roles: ["userAdminAnyDatabase"],
      });
    } finally {
      await bootstrap.close();
    }
    // Only the setup connection to this disposable process can create users.
    const setup = new mongoose.mongo.MongoClient(
      "mongodb://" + host + ":" + mongoPort + "/admin",
      {
        auth: { username: "setup", password: initial },
        serverSelectionTimeoutMS: 4000,
      },
    );
    try {
      await setup.connect();
      await setup.db().command({
        createUser: "pastel_test",
        pwd: password,
        roles: [{ role: "readWrite", db }],
      });
    } finally {
      await setup.close();
    }
    const settings = config({
      NODE_ENV: "test",
      PORT: "3100",
      APP_ORIGIN: "http://localhost:5173",
      MONGODB_URI:
        "mongodb://pastel_test:" +
        password +
        "@" +
        host +
        ":" +
        mongoPort +
        "/" +
        db +
        "?authSource=admin",
      SESSION_SECRET: fresh(),
      PHRASE_HASH_SECRET: fresh(),
      SMTP_HOST: host,
      SMTP_PORT: String(smtpPort),
      SMTP_SECURE: "false",
      MAIL_FROM: "no-reply@example.test",
    });
    return { settings, mailURL: "http://" + host + ":" + webPort, close };
  } catch (error) {
    await close();
    throw new Error(
      "Local test setup failed (" +
        (error.codeName || error.code || error.name) +
        ")",
    );
  }
}
