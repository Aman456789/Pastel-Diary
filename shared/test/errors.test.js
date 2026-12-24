import { test, expect } from "vitest";
import { catalogue, failure, restFailure, socketFailure } from "../errors.js";
import { routes } from "../schemas/rest.js";
import { readFileSync } from "node:fs";

test("BT-19 catalogue matches all 27 source codes and HTTP statuses", () => {
  const plan = readFileSync(
    "documentation/Pastel_Diary_Complete_Implementation_Plan.md",
    "utf8",
  );
  const rows = Array.from(
    plan.matchAll(/^\| ([A-Z_]+)<br>(\d{3}|socket).*?\|.*?\|.*?\|.*?\|/gm),
  );
  expect(rows).toHaveLength(27);
  for (const [, name, status] of rows) {
    expect(catalogue[name][0]).toBe(Number(status) || null);
    expect(failure(name).error.code).toBe(name);
  }
  expect(Object.keys(catalogue)).toHaveLength(27);
});
test("SEC-T-16 malformed inputs stay private", async () => {
  const marker = "untrusted-private-marker";
  const parsed = await routes["API-01"].body.safeParseAsync({
    email: { $gt: marker },
    password: marker.slice(0, 5),
    [marker]: marker,
  });
  expect(parsed.success).toBe(false);
  const report = failure("VALIDATION_ERROR", { issues: parsed.error.issues });
  expect(JSON.stringify(report)).not.toContain(marker);
  expect(report.error.fields).toContainEqual({
    path: "password",
    rule: "minimum",
  });
  expect(report.error.fields).toContainEqual({ path: "body", rule: "unknown" });
  expect(failure(marker)).toEqual(failure("INTERNAL_ERROR"));
  expect(failure("constructor")).toEqual(failure("INTERNAL_ERROR"));
  expect(
    restFailure.safeParse({ error: { ...report.error, stack: marker } })
      .success,
  ).toBe(false);
  expect(
    socketFailure.safeParse({ ok: false, error: report.error }).success,
  ).toBe(false);
  expect(
    failure("RATE_LIMITED", { socket: true, retryAfter: 7 }),
  ).toMatchObject({ ok: false, error: { retryAfter: 7 } });
});
