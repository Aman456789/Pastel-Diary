import { test, expect } from "vitest";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
  copyFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { gate } from "../../scripts/gate.mjs";

function checkStop(label, file, args, options, expected) {
  const steps = [];
  expect(() => {
    gate(label, file, args, options, (step) => steps.push(step));
    steps.push({ name: "unreachable" });
  }).toThrow("Local verification stopped at " + label);
  expect(steps).toEqual([{ name: label, status: expected }]);
}

test("V-131 SEC-T-29 isolated below-floor lock stops the CI runner", () => {
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(resolve(".cache", "below-floor-"));
  const file = join(dir, "package-lock.json");
  const pin = join(dir, ".nvmrc");
  try {
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    lock.packages["node_modules/engine.io"].version = "6.6.12";
    writeFileSync(file, JSON.stringify(lock));
    copyFileSync(".nvmrc", pin);
    checkStop(
      "dependency policy",
      process.execPath,
      [resolve("scripts/check-deps.mjs")],
      { cwd: dir },
      1,
    );
  } finally {
    unlinkSync(file);
    unlinkSync(pin);
    rmdirSync(dir);
  }
});
test("V-131 SEC-T-29 synthetic marker stops the same CI runner before the next step", () => {
  const input = 'api_key = "' + randomBytes(24).toString("hex") + '"';
  checkStop(
    "secret check",
    "gitleaks",
    [
      "stdin",
      "--redact=100",
      "--no-banner",
      "--exit-code=11",
      "--ignore-gitleaks-allow",
    ],
    { input },
    11,
  );
});
