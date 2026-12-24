import { expect, test } from "vitest";
import { startLocal } from "../scripts/dev.mjs";
import { randomBytes } from "node:crypto";
import { chromium } from "@playwright/test";

test("V-131 SEC-T-35 dev listeners, browser through real proxy, no session from health", async () => {
  const random = () => randomBytes(32).toString("hex");
  const env = {
    NODE_ENV: "development",
    APP_ORIGIN: "http://localhost:5173",
    PORT: "3100",
    MONGODB_URI:
      "mongodb://test:" + random() + "@127.0.0.1:27018/pastel_diary_test",
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: "1026",
    SMTP_SECURE: "false",
    MAIL_FROM: "dev@example.test",
    SESSION_SECRET: random(),
    PHRASE_HASH_SECRET: random(),
  };
  const { server, vite, close } = await startLocal(env);
  let browser;
  try {
    expect(server.address().address).toBe("127.0.0.1");
    expect(vite.httpServer.address().address).toBe("127.0.0.1");
    browser = await chromium.launch({
      channel: process.env.CI ? undefined : "chrome",
    });
    const page = await browser.newPage();
    const ready = page.waitForResponse(env.APP_ORIGIN + "/api/health/ready");
    await page.goto(env.APP_ORIGIN);
    expect((await ready).status()).toBe(503);
    await page.getByRole("button", { name: "Retry" }).waitFor();
    const live = await page.request.get(env.APP_ORIGIN + "/api/health");
    expect(live.status()).toBe(200);
    expect(await live.json()).toEqual({ status: "ok" });
    expect(await page.context().cookies()).toEqual([]);
  } finally {
    await browser?.close();
    await close();
  }
  expect(server.listening).toBe(false);
}, 60000);
