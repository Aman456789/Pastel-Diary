# Testing the local foundation

Use the project root. See [SETUP_GUIDE.md](SETUP_GUIDE.md) for the service setup. Commands below use PowerShell. Keep development servers stopped while the test runner owns ports 3100, 5173, 5193, 27018, 1026 and 8026. Run one suite at a time. The tests need no real .env file or real accounts.

## Reproduce V-131

Use the pinned Node and npm, a local Chrome installation, MongoDB Community 9.0.9, Mailpit 1.35.1 and Gitleaks 8.30.1. The reviewed Windows archive locations and hashes are in scripts/ci-tools.ps1. That script is for a clean CI runner only. The following sets process variables for the existing local portable tools.

```powershell
$root = (Get-Location).Path
$env:Path = "$root\.cache\runtime\node-v24.24.0-win-x64;$root\.cache\mailpit;$root\.cache\gitleaks;" + $env:Path
$env:MONGOD_BIN = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
$env:npm_config_cache = "$root\.cache\npm"
$env:PLAYWRIGHT_BROWSERS_PATH = "$root\.cache\browsers"
node.exe scripts/check-deps.mjs
if ($LASTEXITCODE) { throw 'Review the pinned runtime and lock' }
npm.cmd ci --ignore-scripts --engine-strict --no-audit --prefer-offline
if ($LASTEXITCODE) { throw 'Restore the locked installation' }
npm.cmd run ci
if ($LASTEXITCODE) { throw 'Hold the gate and inspect the stopped step' }
```

Use an authorized clean checkout for acceptance. Installation replaces generated node_modules. The advisory and signature checks require the npm registry. Local Playwright uses Chrome. The PR workflow installs the locked Playwright Chromium build on its own runner. Do not activate a workflow or publish a branch without owner permission.

## Inspect results

The runner prints its UTC evidence directory under evidence/. Inspect V-131/results.json for base commit, runtime, lock digest and step exit codes. Only a finished report with all checks passing counts. Review tests.json, coverage-summary.json, day.png and midnight.png there. V8 measures the backend and shared modules. Browser checks are separate. Record outstanding checks and fixes in the existing progress record. Never attach real credentials, personal content or raw requests.

| Focus | Command after installation | Required observation |
| --- | --- | --- |
| V-111, SEC-T-21 | `npm.cmd run check:deps -- --installed --self-test` | Reviewed lock, runtime and compiler pass. Out-of-policy versions and an extra package fail. |
| V-112, SEC-T-28/35 | `npm.cmd run test:services` and `npm.cmd run test:unit` | Temporary authenticated MongoDB and isolated Mailpit start on loopback. Credentials cannot list the development database. Invalid settings fail by field name. |
| V-121/122, SEC-T-16/23/30 | `npm.cmd run test:integration` | Chrome and Node accept the same fixtures. Liveness returns 200. Readiness returns 503 without verified indexes. Inspect synthetic header, Origin, log, temporary-file and size checks. |
| V-123, SEC-T-15 | `npm.cmd run build` then `npm.cmd run test:e2e` | Check both 320 px themes, focus, keyboard, text rendering and CSP. Real startup must stay content-free. |
| V-131, SEC-T-29 | `npm.cmd run check:security` after build and `node.exe node_modules/vitest/vitest.mjs run --pool=threads backend/test/gate.test.js` | Unsafe fixtures fail lint. The temporary lock and synthetic marker stop the same gate used by CI. The working source, Git history and bundle scans must pass. |

Run the entire suite after repairs. Do not bypass a failure or take over an occupied port. The harness closes its own services and removes its uniquely allocated test directory. Keep test mail on loopback with fictional recipients and no relay. The Socket.IO fixture tests transport only. Repeat authorization, strict event validation and retention tests as those handlers land.

## Independent G1 evidence

Security §21 requires each listed test on available surfaces and no open Critical or High finding. Keep G1 open until the implementation lock is committed with approval, a fresh approved checkout reproduces the result and the following checks are recorded.

- SEC-T-29 requires separate failing runs on an approved throwaway branch for a known below-floor dependency and a synthetic secret. Verify each stops the pipeline, record redacted run IDs, then verify a clean run. Do not install the rejected package. No deployment credentials belong in CI.
- SEC-T-35 requires a second physical device on a trusted network. Confirm ordinary development services are loopback-only on the host and unavailable from the second device. Record device, date, installed Vite and outcome. Keep Vite, MongoDB and Mailpit private. Never expose services to perform this check.

Physical platform coverage, integrated flows and LT-A/LT-B require their own later evidence. No load test is meaningful before the room and message services exist.
