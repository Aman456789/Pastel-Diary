import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { ESLint } from "eslint";
import assert from "node:assert/strict";

function command(bin, argv, input, expected = 0) {
  const run = spawnSync(bin, argv, {
    input,
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (run.error || run.status !== expected)
    throw Error(
      bin +
        " " +
        argv[0] +
        " unexpected exit " +
        run.status +
        " (expected " +
        expected +
        ")",
    );
  return run.stdout;
}
function scan(args, input, expected = 0) {
  command(
    "gitleaks",
    [
      ...args,
      "--redact=100",
      "--no-banner",
      "--exit-code=11",
      "--ignore-gitleaks-allow",
    ],
    input,
    expected,
  );
}
const linter = new ESLint();
const controls = [
  "element.innerHTML = text",
  "eval(input)",
  "new Function(value)",
  'setTimeout("hello",100)',
  "const x=<p dangerouslySetInnerHTML={raw}/>",
];
for (const code of controls) {
  const [report] = await linter.lintText(code, {
    filePath: "frontend/src/fixture.jsx",
  });
  assert(
    report.messages.some((m) =>
      [
        "no-restricted-properties",
        "no-eval",
        "no-new-func",
        "no-implied-eval",
        "no-restricted-syntax",
      ].includes(m.ruleId),
    ),
    "Unsafe fixture escaped lint",
  );
}
console.log("SEC-T-15: rejected five unsafe source fixtures");
const synthetic = 'api_key = "' + randomBytes(24).toString("hex") + '"';
scan(["stdin"], synthetic, 11);
console.log(
  "SEC-T-29: Gitleaks rejected a generated synthetic marker with exit 11",
);
scan(["git", "."]);
const list = command("git", [
  "--no-optional-locks",
  "ls-files",
  "-z",
  "--cached",
  "--others",
  "--exclude-standard",
])
  .split("\0")
  .filter(Boolean);
let source = "";
for (const file of list) {
  if (lstatSync(file).isSymbolicLink())
    throw Error("Review symlink before scanning");
  const content = readFileSync(file);
  if (!content.includes(0)) source += content.toString("utf8") + "\n";
}
scan(["stdin"], source);
const bundle = "frontend/dist";
scan(["dir", bundle]);
let jsCount = 0;
for (const file of readdirSync(bundle, { recursive: true })) {
  if (!/\.(js|html|css)$/.test(file)) continue;
  const data = readFileSync(join(bundle, file), "utf8");
  if (file.endsWith(".js")) jsCount++;
  for (const key of [
    "MONGODB_URI",
    "SESSION_SECRET",
    "PHRASE_HASH_SECRET",
    "SMTP_PASS",
    "SMTP_USER",
  ]) {
    assert(
      !data.includes(key) &&
        (!process.env[key] || !data.includes(process.env[key])),
      "Server setting in bundle",
    );
  }
  assert(
    !/\beval\s*\(|\bnew Function\s*\(/.test(data),
    "Dynamic code in bundle",
  );
  if (file.endsWith(".html"))
    assert(
      !/<script(?![^>]*\bsrc=)|<style|\son\w+=/i.test(data),
      "Inline browser code",
    );
}
assert(jsCount > 0);
console.log(
  "Redacted secret checks passed on Git history, current text files and production output",
);
