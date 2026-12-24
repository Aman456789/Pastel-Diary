import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";

// Review the entire dependency tree before accepting a new digest.
const reviewed =
  "89aa5d06637825aac98f7de2efed5ae25400044ab642480f46321e5b985e93fd";
const floors = new Map(
  Object.entries({
    "engine.io": "6.6.13",
    "socket.io-parser": "4.2.7",
    ws: "8.23.0",
    multer: "2.5.0",
    mongoose: "9.12.2",
    zod: "4.6.6",
    nodemailer: "10.1.4",
    "file-type": "21.3.2",
    jspdf: "4.2.1",
    "react-router": "8.5.1",
    vite: "8.3.7",
  }),
);
function minimum(name, version) {
  if (!floors.has(name)) return;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const [major, minor, patch] = version.split(".").map(Number);
  const [m, n, p] = floors.get(name).split(".").map(Number);
  assert(
    major > m || (major === m && (minor > n || (minor === n && patch >= p))),
    "Below security floor: " + name,
  );
}

function verify(content) {
  const { packages, lockfileVersion } = JSON.parse(content);
  assert.equal(lockfileVersion, 3);
  const workspaces = ["backend", "frontend", "shared"];
  for (const [path, entry] of Object.entries(packages)) {
    if (!path || workspaces.includes(path)) continue;
    const name = path.split("node_modules/").at(-1);
    if (entry.link) {
      assert(
        workspaces.includes(entry.resolved) &&
          path === "node_modules/@pastel-diary/" + entry.resolved,
      );
      continue;
    }
    minimum(name, entry.version);
    assert(
      entry.resolved?.startsWith("https://registry.npmjs.org/" + name + "/-/"),
      "Unexpected origin for " + name,
    );
    assert.match(entry.integrity, /^sha512-/);
    if (entry.hasInstallScript)
      assert(
        name === "fsevents" && entry.os?.includes("darwin") && entry.optional,
      );
    assert(!entry.deprecated);
  }
  assert(
    createHash("sha256").update(content).digest("hex") === reviewed,
    "Unreviewed lockfile",
  );
}

const raw = readFileSync("package-lock.json", "utf8").replaceAll("\r\n", "\n");
assert.equal(process.versions.node, "24.24.0");
assert.equal(readFileSync(".nvmrc", "utf8").trim(), process.versions.node);
verify(raw);
if (process.argv.includes("--installed")) {
  // Some package managers silently omit a required platform binary on download failure.
  const compiler = execFileSync(
    process.execPath,
    ["node_modules/typescript/lib/tsc.js", "--version"],
    { encoding: "utf8" },
  ).trim();
  assert.equal(
    compiler,
    "Version " + JSON.parse(raw).packages["node_modules/typescript"].version,
  );
  await import("vite");
  console.log("TypeScript and Vite platform packages available");
}
const lock = JSON.parse(raw);
for (const workspace of ["", "backend/", "frontend/", "shared/"]) {
  const local = JSON.parse(readFileSync(workspace + "package.json", "utf8"));
  const pinned = lock.packages[workspace.replace(/\/$/, "")];
  for (const field of [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
    "overrides",
    "engines",
    "workspaces",
  ]) {
    assert.deepEqual(
      local[field],
      pinned[field],
      workspace + field + " changed",
    );
  }
}
if (process.argv.includes("--self-test")) {
  const bad = structuredClone(lock);
  bad.packages["node_modules/engine.io"].version = "6.6.12";
  assert.throws(() => verify(JSON.stringify(bad)), /Below security floor/);
  minimum("engine.io", "6.6.13");
  const unexpected = structuredClone(lock);
  unexpected.packages["node_modules/unreviewed-fixture"] = {
    version: "1.0.0",
    resolved:
      "https://registry.npmjs.org/unreviewed-fixture/-/unreviewed-fixture-1.0.0.tgz",
    integrity: "sha512-fixture",
  };
  assert.throws(
    () => verify(JSON.stringify(unexpected)),
    /Unreviewed lockfile/,
  );
  console.log("V-111 boundary and rejection fixtures passed");
}
console.log(
  "Runtime, manifests, registry origins, floors and reviewed lock digest verified",
);
