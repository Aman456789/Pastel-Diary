import { test, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

test("SEC-T-28 startup refuses invalid configuration and never echoes the supplied value", () => {
  const marker = randomBytes(14).toString("hex");
  const result = spawnSync(process.execPath, ["scripts/dev.mjs"], {
    env: { ...process.env, NODE_ENV: "development", PORT: marker },
    encoding: "utf8",
    timeout: 10000,
    windowsHide: true,
  });
  expect(result.status).toBe(1);
  expect(result.stdout).toBe("");
  expect(result.stderr.trim()).toBe("Invalid configuration: PORT");
  expect(result.stderr.includes(marker)).toBe(false);
});
