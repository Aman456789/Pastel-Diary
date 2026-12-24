import { test, expect, vi } from "vitest";
import { newPassword } from "../schemas/fields.js";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { corpus } from "./corpus.js";
import { clientEvents, serverEvents } from "../events.js";
import { routes } from "../schemas/rest.js";
import { readFileSync } from "node:fs";

test("reject invalid password length before async blocklist work", async () => {
  const digest = vi.spyOn(crypto.subtle, "digest");
  try {
    for (const size of [14, 73, 16384]) {
      expect(
        (await newPassword.safeParseAsync("abc".repeat(5462).slice(0, size)))
          .success,
      ).toBe(false);
    }
    expect(digest.mock.calls.length).toBe(0);
  } finally {
    digest.mockRestore();
  }
});
test("V-121 roster matches approved plan", () => {
  const plan = readFileSync(
    "documentation/Pastel_Diary_Complete_Implementation_Plan.md",
    "utf8",
  );
  const names = (regex) => Array.from(plan.matchAll(regex), (m) => m[1]);
  expect(
    Object.entries(routes).map(([id, r]) => [id, r.method, r.path].join(" ")),
  ).toEqual(names(/^\| (API-\d+ (?:POST|GET) \/api\/[^<]+)<br>/gm));
  expect(Object.keys(clientEvents)).toEqual(
    names(/^\| C-\d+ ([a-z:-]+)<br>/gm),
  );
  expect(Object.keys(serverEvents)).toEqual(
    names(/^\| S-\d+ ([a-z:-]+)<br>/gm),
  );
});
test("BT-01 BT-16 SEC-T-34 Node schema boundaries", async () => {
  const cases = await corpus();
  expect(cases.length).toBeGreaterThan(150);
  cases.forEach(([want, actual], i) =>
    expect(actual, "case " + i).toEqual(want),
  );
});
test("V-121 Chrome and Node validators agree", async () => {
  const vite = await createServer({
    root: "shared",
    configFile: false,
    server: { host: "127.0.0.1", hmr: false, cors: false, port: 5193 },
    optimizeDeps: { include: ["zod"] },
  });
  let browser;
  try {
    await vite.listen();
    browser = await chromium.launch({
      channel: process.env.CI ? undefined : "chrome",
    });
    const page = await browser.newPage();
    await page.goto(vite.resolvedUrls.local[0] + "test/corpus.js");
    const results = await page.evaluate(
      "import('/test/corpus.js').then(module=>module.corpus())",
    );
    expect(results).toEqual(await corpus());
  } finally {
    await browser?.close();
    await vite.close();
  }
}, 45000);
