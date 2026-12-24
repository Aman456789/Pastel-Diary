import { gate } from "./gate.mjs";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const dir =
  "evidence/" + new Date().toISOString().replaceAll(":", "-") + "/V-131";
mkdirSync(dir, { recursive: true });
const manifest = {
  started: new Date().toISOString(),
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  baseCommit: execFileSync(
    "git",
    ["--no-optional-locks", "rev-parse", "HEAD"],
    { encoding: "utf8", windowsHide: true },
  ).trim(),
  run: process.env.GITHUB_RUN_ID ?? "local",
  npm: process.env.npm_config_user_agent?.split(" ")[0],
  lockSHA256: createHash("sha256")
    .update(readFileSync("package-lock.json", "utf8").replaceAll("\r\n", "\n"))
    .digest("hex"),
  tools: JSON.parse(readFileSync("package.json", "utf8")).devDependencies,
  steps: [],
};
const report = () =>
  writeFileSync(dir + "/results.json", JSON.stringify(manifest, null, 2));
const env = { ...process.env, PASTEL_EVIDENCE: dir };
for (const name of [
  "SESSION_SECRET",
  "PHRASE_HASH_SECRET",
  "SMTP_PASS",
  "SMTP_USER",
  "MONGODB_URI",
]) {
  env[name] = randomBytes(32).toString("hex");
}
function run(name, ...args) {
  gate(
    name,
    process.execPath,
    [process.env.npm_execpath, ...args],
    { stdio: "inherit", env },
    (step) => {
      manifest.steps.push({ ...step, args });
      report();
    },
  );
}
console.log("V-131 run:", dir);
run(
  "SEC-T-21 dependency policy",
  "run",
  "check:deps",
  "--",
  "--installed",
  "--self-test",
);
run(
  "resolved security floors",
  "ls",
  "engine.io",
  "socket.io-parser",
  "ws",
  "mongoose",
  "zod",
  "vite",
);
run("advisories", "audit", "--audit-level=high");
run("package signatures", "audit", "signatures");
for (const step of [
  "lint",
  "format:check",
  "typecheck",
  "build",
  "check:security",
])
  run(step, "run", step);
run(
  "unit, integration and browser coverage",
  "test",
  "--",
  "--coverage",
  "--reporter=default",
  "--reporter=json",
  "--outputFile.json=" + dir + "/tests.json",
);
copyFileSync("coverage/coverage-summary.json", dir + "/coverage-summary.json");
const tests = JSON.parse(readFileSync(dir + "/tests.json", "utf8"));
manifest.tests = {
  passed: tests.numPassedTests,
  failed: tests.numFailedTests,
  skipped: tests.numPendingTests,
};
manifest.finished = new Date().toISOString();
report();
