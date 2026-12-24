import { test, expect, beforeAll, afterAll } from "vitest";
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { build } from "vite";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import express from "express";
import { secure } from "../../backend/src/middleware/http.js";

const evidence =
  process.env.PASTEL_EVIDENCE?.match(/^evidence\/[\dTZ.-]+\/V-131$/)?.[0] ||
  "evidence/local/V-123";
let server, browser, base;
const violations = [];
beforeAll(async () => {
  await mkdir(evidence, { recursive: true });
  const outDir = resolve(".cache/fixture-dist");
  await build({
    configFile: false,
    root: "frontend/test",
    base: "/fixture/",
    logLevel: "error",
    build: { outDir, emptyOutDir: false },
  });
  const app = express();
  app.use(secure);
  app.use("/fixture", express.static(outDir));
  app.use(express.static("frontend/dist"));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    channel: process.env.CI ? undefined : "chrome",
  });
}, 60000);
afterAll(async () => {
  await browser?.close();
  server?.close();
});

async function setup() {
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => violations.push(err.name));
  page.on("console", (msg) => {
    if (
      /violat.*content security|refused to (load|apply|execute)/i.test(
        msg.text(),
      )
    )
      violations.push("CSP");
  });
  return page;
}

test("V-123 production shell, strict CSP, both themes, 320 px and keyboard", async () => {
  const page = await setup();
  let requests = 0;
  await page.route("**/api/health/ready", (route) => {
    requests++;
    return route.fulfill({ status: 503, json: { status: "unavailable" } });
  });
  const response = await page.goto(base);
  expect(response.headers()["content-security-policy"]).toContain(
    "script-src 'self'",
  );
  const retry = page.getByRole("button", { name: "Retry" });
  await retry.waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(
      () => getComputedStyle(document.activeElement).outlineWidth,
    ),
  ).toBe("3px");
  for (const theme of ["day", "midnight"]) {
    expect(await page.locator("html").getAttribute("data-theme")).toBe(theme);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    expect(
      await page
        .locator("button")
        .evaluateAll((buttons) =>
          buttons.every(
            (btn) => btn.offsetWidth >= 44 && btn.offsetHeight >= 44,
          ),
        ),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.fonts.check("600 28px Newsreader")),
    ).toBe(true);
    const { violations: issues } = await new AxeBuilder({ page }).analyze();
    expect(
      issues
        .filter((v) => ["critical", "serious"].includes(v.impact))
        .map((v) => v.id),
    ).toEqual([]);
    await page.screenshot({ path: evidence + "/" + theme + ".png" });
    await page.keyboard.press("Enter");
  }
  await retry.click();
  await retry.waitFor();
  expect(requests).toBe(2);
  expect(violations).toEqual([]);
  await page.context().close();
}, 60000);
test("V-123 loading and offline have no protected content", async () => {
  const page = await setup();
  for (const screen of ["loading", "offline"]) {
    await page.goto(base + "/fixture/?" + screen);
    await page.getByRole("heading").waitFor();
    expect(await page.locator("body").innerText()).not.toContain(
      "Protected marker",
    );
  }
  await page.context().close();
}, 30000);
test("SEC-T-15 text, dialog focus, visible Close, IME and capture", async () => {
  const page = await setup();
  await page.route("**/assets/*", (route) => route.continue());
  await page.goto(base + "/fixture/");
  const open = page.getByRole("button", { name: "Open", exact: true });
  await open.waitFor({ timeout: 5000 });
  expect(await page.getByRole("alert").textContent()).toContain("<img");
  expect(await page.locator("img").count()).toBe(0);
  expect(await page.getByText("Protected marker").count()).toBe(0);
  await open.click();
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(
    true,
  );
  expect(await dialog.evaluate((d) => getComputedStyle(d).animationName)).toBe(
    "none",
  );
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement.tagName)).toBe(
    "INPUT",
  );
  await page.getByRole("button", { name: "Show confirm password" }).click();
  expect(
    await page
      .locator('input[autocomplete="new-password"]')
      .getAttribute("type"),
  ).toBe("text");
  await page.getByRole("button", { name: "Close" }).click();
  expect(await open.evaluate((e) => e === document.activeElement)).toBe(true);
  await open.click();
  await dialog.evaluate((d) =>
    d.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        isComposing: true,
      }),
    ),
  );
  expect(await dialog.isVisible()).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByText("Exit received").waitFor({ timeout: 4000 });
  expect(await dialog.count()).toBe(0);
  expect(violations).toEqual([]);
  await page.context().close();
}, 30000);
