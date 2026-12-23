# Pastel Diary implementation plan

Version 1.0, 23 December 2026

Seven phases, 17 milestones and 44 tasks for Codex. All application tests are planned. External release is blocked pending separate approval.

## Contents

- [01  Scope and source decisions](#section-01)
- [02  Architecture and development sequence](#section-02)
- [03  Local setup and verification rules](#section-03)
- [P01  Foundation and local development](#section-p01)
- [P02  Accounts, sessions and security](#section-p02)
- [P03  Room lifecycle, messaging and recovery](#section-p03)
- [P04  Media, voice, export and effects](#section-p04)
- [P05  Approved interface and end-to-end integration](#section-p05)
- [P06  PWA, regression and performance](#section-p06)
- [P07  Release readiness and operational handoff](#section-p07)
- [04  Security gates and release evidence](#section-04)
- [05  Product and technical traceability](#section-05)
- [06  Storage, invariants and lifecycles](#section-06)
- [07  Transport, validation and failure contracts](#section-07)
- [08  Screens, states and interactions](#section-08)
- [09  Security controls, risks and defensive tests](#section-09)
- [10  Acceptance and regression cases](#section-10)
- [11  Operational handoff and first coding brief](#section-11)
- [12  Coverage audit](#section-12)

<a id="section-01"></a>

## 01  Scope and source decisions

Build the local MVP in seven phases. The first usable slice is a real registration, login, lock and reset journey against isolated MongoDB and Mailpit. Connect two approved users before adding attachments. Move to a release decision only after an integrated candidate has recorded evidence. This document authorizes no coding, installation, infrastructure changes or release.

The plan uses 44 tasks across 17 milestones. The first digit of each task group identifies the phase. Read the task with its source rows, planned tests and security gate. Task paths, proposed commands, V checks and evidence filenames describe future work. They are not an inventory of an existing application.

### Authority and boundaries

| Controlled input | Use in this plan |
| --- | --- |
| Pastel_Diary_PRD_v1.4.docx | Product scope, priorities, acceptance and limitations. Keep the complete PRD unchanged. |
| Pastel_Diary_TRD_v1.4.docx | Architecture, typed decisions, ceilings, failure recovery and CI. |
| Pastel_Diary_Application_Flow_v1.3.docx | Screen behavior, transitions, edge cases and FT acceptance paths. |
| Pastel_Diary_Backend_Schema_v1.1.docx | Data fields, indexes, ordering, transport schemas, errors and retry rules. |
| Pastel_Diary_Security_Specification_v1.1.docx | Binding controls, risks, negative tests and capability gates. The attachment matches the revised copy. |
| Pastel_Diary_UIUX_Handoff_v1.1.docx | Approved components, visual behavior, responsive layouts and public contacts. |
| Pastel_Diary_Security_States_v1.1.html | Reference for visual states only. Never ship simulated actions or embedded data. |
| Pastel_Diary_Change_Register.md | Synchronization history for decisions and corrections. It does not expand product scope. |

Use the most specific approved contract in its domain. If a new discrepancy changes authorization, storage, scope or observable behavior, pause that task and record both source locations and the decision needed. No such decision prevents the local plan. Older briefs and slides confer no additional requirements.

### Release boundaries

| Scope | Disposition and evidence |
| --- | --- |
| MVP | Accounts, private phrase rooms, approval, owner tools, bounded chat, recovery, media and voice, local search, export, themes, effects, privacy actions and PWA. Track both Must and Should. Report any Should gap. PRD §15.4 requires all Must criteria, no open Critical or High findings, supported-browser evidence and usable documentation. |
| Deferred, review only | MSG-13 and MSG-14 with TR-16 are Release 1.1 typing and replies. Reactions, read receipts and discreet notifications are 1.2. V-111 reviews scope exclusion only. No current implementation or execution claim. |
| Future or excluded | No end-to-end encryption, voice changer, steganography or multiple servers in the MVP. Exclude persistent conversations, room discovery, invite links, captions, administrator UI, calls, offline sending and native apps. |
| Conditional, blocked | A free demo can sleep, restart, constrain egress, traffic, memory and SMTP. Check the actual plan at selection. The single process loses every room on restart. An always-on environment, a purchased domain and real mail are unnecessary for local work. |

### Reconciled readings

| Source locations | Execution rule |
| --- | --- |
| PRD AUTH-13, Flow §4.2, Schema §§10.8–9 | The three-per-email hourly figure is for requesting a reset. Apply 10/hour/IP there too. Token submission has its own five-per-IP limit per 15 minutes. |
| Schema §§4.2, 9.1, Security §8, TRD §3.D | Hide the client at 120 s. The explicit server guard uses elapsed time greater than 120 s since the last accepted report or an existing lock. Test immediately before, at and beyond the boundary. The 5 s sweep never grants access after the guard denies it. |
| TRD §7 vs Schema §§7, 11.4, 16 | Use the detailed room-level notice list. Replay only eligible retained notices, deduplicate by noticeId and exclude pre-join history. Treat the condensed member sketch as a view, not an extra persistent store. |
| TRD §§8–9, Schema §§9.4, 10–11, 18 | The error catalogue supplies optional fields and the complete per-route rules. Use status-only health responses and no body on 204. NONE and resume state none are successful results. Screen S1 differs from server event S-01. |
| PRD §12, Security §12, Schema §11 | The ban on queued sends concerns chat. For an offline leave clear immediately and finish the leave on reconnect in the same open client. Do not invent a durable leave queue. Logout has its own allowed pending flag. Test interruption before reconnect as a residual risk. |
| Flow §6.3, TRD §9.3, Schema §§11–13 | Resume a valid seat first. Only when no current seat exists should the client consult the pending result. A result cannot authorize access. A waiting lock retains the deadline, while Quick Exit cancels the request. |
| Security §§18, 21–22 | Run the exact gate lists plus all applicable control-linked checks. A shared test covers the available surface at its first gate and repeats on integration. Missing required evidence holds that gate. G7 reruns the entire release suite. |

### Confirmed and open decisions

| Answer | Confirmed instruction | Task and check |
| --- | --- | --- |
| Q1 / D-01 | After 10 failures per email across IPs in 15 min, delay 1, 2, 4… s up to 30 s. No permanent lockout. | P02-M02-T02<br>SEC-T-01 |
| Q2 / D-02 | New passwords use a local blocklist, ≥15 code points and ≤72 UTF-8 bytes with spaces intact. | P02-M01-T02, P02-M03-T01<br>SEC-T-36 |
| Q3 / D-03 | Configurable defaults per minute are 30 handshakes/IP, 30 room actions/user and 1,000 combined acknowledgements/user. Four bcrypt workers, 20 waiting. Tune by measurement. | P02-M01-T02, P02-M03-T02<br>BT-17 |
| Q4 / D-04 | Reject unsafe controls and invisible or override characters. Preserve valid Indic and emoji joiners and emoji tags. Look-alikes remain possible. | P01-M02-T01, P03-M01-T01<br>SEC-T-32 |
| Q5 / D-05 | Keep secure polling fallback with method-specific Origin rules. | P02-M03-T02<br>SEC-T-06 |
| Q6 / Touch | Lobby and Settings join Waiting, Chat and Locked as visible Quick Exit locations. | P02-M02-T04, P05-M01-T01<br>FT-20 |
| Q7 / Timers | Give non-blocking warnings with 20 s to lock and 30 s to request expiry. Do not extend. Document timing exceptions. | P02-M02-T03, P03-M01-T03<br>FT-19 FT-08 |
| Q8 / Waiting | Manual Lock on S7 retains pending status and expiry. | P03-M01-T03<br>AT-23 |
| Q9 / Baseline | Design approval for PRD 1.3, TRD 1.3 and Flow 1.2 subject to incorporated corrections. No build or testing approval. | P01-M01-T01<br>V-111 |

| Schema §1.7 | Confirmed option A | Task and check |
| --- | --- | --- |
| SD-01 | Names for errors where sources give only a status — ORIGIN_FORBIDDEN, CSRF_INVALID, LENGTH_REQUIRED, PAYLOAD_TOO_LARGE, UNSUPPORTED_MEDIA_TYPE, SERVICE_UNAVAILABLE, INTERNAL_ERROR. | P01-M02-T01<br>V-121 |
| SD-02 | Alias uniqueness comparison — NFKC, trimmed, case-insensitive. | P03-M01-T01<br>V-311 |
| SD-03 | Logout from one session while the user is seated through another — remove the seat and pending request (AUTH-05). | P03-M02-T02<br>V-322 |
| SD-04 | Several login sessions for one account — allowed, one active socket. | P02-M03-T02<br>V-232 |
| SD-05 | Reply to a removed (banned) user who tries again — generic JOIN_FAILED. | P03-M01-T02<br>V-312 |
| SD-06 | What counts as a phrase attempt — every schema-valid join request except a repeat of the user’s own pending one. | P03-M01-T02<br>V-312 |
| SD-07 | Values the sources do not list: close reason “left”, media state “expired”, join-result reason codes — add them (sections 11 and 12). | P01-M02-T01<br>V-121 |
| SD-08 | Live sockets while MongoDB is down — refuse protected actions with SERVICE_UNAVAILABLE. | P02-M02-T01<br>V-221 |
| SD-09 | Smallest allowed MEDIA_MEMORY_BUDGET_MB — 11 (one maximum file plus margin). | P04-M01-T01<br>V-411 |
| SD-10 | How the 15-character new password minimum is counted — Unicode code points, no trimming or truncation. | P01-M02-T01<br>V-121 |

| Finding | Documentation resolution | Task and test |
| --- | --- | --- |
| DR-01 | Preserved phrase and text expressions. Added alias surrogate exclusion and contextual filters. SEC-T-34 and BT-01/16 planned. | P01-M02-T01<br>SEC-T-34 |
| DR-02 | Retained fallback. Exact Origin on upgrade and polling POST. Missing on polling GET only with Sec-Fetch-Site: same-origin. Reject mismatches. SEC-T-06. | P02-M03-T02<br>SEC-T-06 |
| DR-03 | Keep both. After login inserts a session or unlock updates it, re-read passwordHash. If it differs from the hash checked, delete the session and return 401 without setting a cookie. SEC-T-04. | P02-M03-T01<br>SEC-T-04 |
| DR-04 | D-02 confirmed. At least 15 Unicode code points and at most 72 UTF-8 bytes. Never trim or truncate. Reject common passwords via a local blocklist on registration and reset. Retain bcrypt cost 12. SEC-T-36. | P02-M01-T02<br>SEC-T-36 |
| DR-05 | Schema §4.3 uses expiresAt: mongoose.trusted({ $gt: now }). No client operators. SEC-T-13, BT-05. | P02-M03-T01<br>SEC-T-13 |
| DR-06 | Confirmed configurable D-03 defaults in §14. Tune by measurement. SEC-T-20, SEC-T-33 and BT-17. | P02-M03-T02<br>BT-17 |
| DR-07 | Same-origin GET may omit Origin. Reject any supplied mismatch and require exact Origin on mutations. See DR-02 for sockets. AT-21, BT-06. | P01-M02-T02<br>BT-06 |

| PRD §16.3 | Decision deferred | Resolution point |
| --- | --- | --- |
| OD-01 Hosting | Provider and plan for a demo or production. Recommendation: stay local until the MVP passes its tests. | Before qualifying a target under V-721. Verify host terms and networking. |
| OD-02 Real email | Provider, sender and domain, a free host may block SMTP. Options: local test mail only, a host or SMTP port that permits sending, a paid plan, or an email HTTPS API (changes the SMTP decision). Recommendation: local test mail until a demo needs real reset. | Before a real reset email is needed. Verify sender, reachability and DNS. A change of transport needs approval. |
| OD-03 Budget and deadline | Not set. Recommendation: confirm before choosing any paid service. | Before any commitment or schedule. No timeline is assumed. |

<a id="section-02"></a>

## 02  Architecture and development sequence

Serve the React and Vite PWA, Express API and Socket.IO through one browser origin. REST carries credentials, session actions, health and file bytes. The socket carries small validated events and descriptors. Only one Node process may own room state. Multiple instances or worker-owned room mutations break the synchronous invariants.

```mermaid
flowchart TD
  A["React PWA and static shell"] --> B["One origin / TLS outside localhost"]
  B --> C["Express API / HTTP guards"]
  B --> D["Socket.IO / per-event gate"]
  C --> E["Account and session services"]
  C --> F["One Node process / rooms and media in RAM"]
  D --> F
  D --> E
  E --> G["MongoDB / auth only"]
  E --> H["SMTP / local test mail"]
  F --> I["Authorized recipients only"]
```

*Figure 1. Trust boundaries and permitted storage*

Transport handlers validate and call services. A service returns data and intended events, never calls the controller or sends through a socket. Compute recipients from server state and check the session gate again per emit. A revoked or replaced connection receives no protected payload. Authorize pre-membership actions against their own guards.

| Proposed path under C:\Pastel Diary\ | Boundary and deliverable |
| --- | --- |
| package.json, package-lock.json, .nvmrc, .env.example, .gitignore | Private npm workspace root, reproducible commands, approved runtime pin and placeholders. Keep all private values out of the browser and repository. Run local commands from this root. Reuse the existing frontend/, backend/ and documentation/ directories. |
| shared/ | Schemas, clocks expressed as limits, event names, codes, safe types and client/server validation fixtures. No service, storage or secret dependency. |
| frontend/src/app, pages, state, hooks | Router, providers, error boundary, controlled forms, reducers and lifecycle hooks. Hooks report real activity, recording, connectivity and motion preference. |
| frontend/src/components, styles, services | Common, security, chat, room and media groups. API, socket, recovery, exit, media and export adapters. CSS Modules and tokens. No direct database access. |
| frontend/public, frontend/index.html, frontend/vite.config.js | Local icons, static resources, install shell, development forwarding and static-only worker policy. |
| backend/src/index.js, app.js, config, routes, controllers, middleware, sockets | Bootstrap, validation, transport adapters, guards, error translation, connection checks and shutdown. No separate mutation paths for REST and sockets. |
| backend/src/models, services, realtime, data, utils | Mongoose repositories, account and mail services, room manager, message service, media store, lifecycle and sweeper. Inject time and randomness. Keep attributed phrase list server-side. |
| frontend/test, backend/test, shared/test, e2e, load | Separate unit, integration, browser and test-only load entry points. No fixture bypass in a deployment. |
| .github/workflows/ci.yml, documentation/, README.md | Proposed review pipeline and guides. A manual deployment workflow, Dockerfile or deploy/ resources remain conditional future artifacts. |

### Module boundaries and integration checks

Keep the responsibilities in TRD §3.B separate even when two modules share a task. Verify each through its public input and state changes. The adapters may change without changing the approved contracts.

| Browser module | Expected responsibility | First check |
| --- | --- | --- |
| AuthProvider | Session state, CSRF token, login, unlock, logout | P02-M02-T01<br>V-221 |
| useActivityTracker | Reports genuine activity and locks the screen at 120 seconds | P02-M02-T03<br>V-223 |
| SocketProvider | One connection, status, reconnect, acknowledgement timeouts | P02-M03-T02<br>V-232 |
| RoomProvider and chatReducer | Members, requests, messages, statuses | P03-M03-T01<br>V-331 |
| recoveryStore | All sessionStorage reads, writes and clearing, including the pending-join marker | P03-M03-T03<br>V-333 |
| mediaService | Re-encode, upload, download, object URL release | P04-M01-T02<br>V-412 |
| useRecorder | Recording lifecycle and microphone release | P04-M02-T01<br>V-421 |
| exitService | Leave, logout and Quick Exit cleanup in one place | P02-M02-T04<br>V-224 |
| exportService | Export view and PDF generation | P04-M02-T02<br>V-422 |

| Server module | Expected responsibility | First check |
| --- | --- | --- |
| Routes and controllers | Parse requests, call services, format responses | P01-M02-T02<br>V-122 |
| requireSession, requireUnlocked, csrfGuard, rateLimit, validate | Middleware checks, in a fixed order | P01-M02-T02<br>V-122 |
| authService, sessionService | Credentials, sessions, idle lock, revocation | P02-M02-T01<br>V-221 |
| resetService, mailService | Reset tokens and SMTP sending | P02-M03-T01<br>V-231 |
| roomManager | Rooms, phrases, requests, join status and results, members, capacity, ownership | P03-M01-T01<br>V-311 |
| messageService | Sequence, duplicate checks, queues, statuses, expiry | P03-M03-T01<br>V-331 |
| mediaStore | Memory budget, signature checks, recipients, expiry | P04-M01-T01<br>V-411 |
| sweeper | One timer for locks, seats, requests, messages and media | P03-M02-T02<br>V-322 |

### Critical path and parallel work

```mermaid
flowchart TD
  A["P01 / Foundation / G1"] --> B["P02 / Identity / G2"]
  B --> C["P03 / Rooms / G3"]
  C --> D["P03 / Delivery / G4"]
  D --> E["P04 / Transfer and media"]
  E --> F["Voice"]
  E --> G["PDF"]
  F --> H["Effects and cleanup / G5"]
  G --> H
  H --> I["P05 / Interface parity"]
  I --> J["P06 / Installed client / G6"]
  J --> K["Defensive regression"]
  J --> L["Load A and B"]
  K --> M["Freeze local candidate"]
  L --> M
  M --> N["P07 / Local handoff"]
  N --> O["Approved target only / G7"]
  O --> P["Separate manual release approval"]
```

*Figure 2. Capability gates and the conditional release boundary*

The longest dependency chain runs through the shared contract, session authority, room admission, delivery, byte transfer, interface integration and installed-client checks. Parallel work rejoins only after each prerequisite produces compatible evidence. No estimated dates or team size are assumed.

| Concurrent tasks | Interface and join condition |
| --- | --- |
| P01-M01-T02, P01-M02-T01 | Configuration and strict schemas share workspace names. Integrate in the HTTP boundary. |
| P01-M02-T02, P01-M02-T03 | Server middleware and client primitives share envelope and field names. Combine in CI. |
| P02-M01-T02, P02-M02-T01 | Password handling and the session service use the same user projection. Join at login. |
| P02-M03-T01, P02-M03-T02 | Reset and socket tracks use the same revocation gate. Exercise simultaneous reset and emit before G2. |
| P04-M02-T01, P04-M02-T02 | Voice and PDF consume the descriptor and eligibility contract. Rejoin at G5. |
| P05-M01-T01, P05-M01-T02 | Route-state wiring and theme/layout checks converge on keyboard and device review. |
| P06-M02-T01, P06-M02-T02 | Use distinct processes, ports, databases and runners. If resources overlap, run serially to avoid skewing latency. |
| P07-M01-T01, P07-M01-T02 | Run clean reproduction and recovery rehearsal in independent sandboxes using the same candidate digest. |

<a id="section-03"></a>

## 03  Local setup and verification rules

Proposed first run follows TRD §17 and Schema §20. Use a clean branch, a patched approved Node 24 build and npm. Review package provenance before creating the first lock. Thereafter use npm ci. Copy placeholders to an ignored local environment and generate independent secrets outside source control. Never reuse example values.

Start a loopback development MongoDB and native Mailpit on SMTP port 1025. Use separate test data and a fictional sender. Serve the browser on http://localhost:5173, proxy API and socket traffic to port 3000, and set APP_ORIGIN to the browser origin. For a phone, use isolated local HTTPS with a trusted certificate and a narrowly limited listener. Keep the root key private. Docker is optional.

| Variable or group | Type and default | Constraint at startup |
| --- | --- | --- |
| NODE_ENV | enum, development | development, test, production |
| PORT | integer, 3000 | 1 to 65535 |
| APP_ORIGIN | URL, required | Exact origin, https unless localhost or local test |
| APP_DOMAIN | hostname, only with own proxy | Proxy config |
| MONGODB_URI | URI, required | Least-privilege user. Secret. Server only. |
| SESSION_SECRET | string, required | At least 32 random bytes. Secret. Server only. |
| PHRASE_HASH_SECRET | string, required | At least 32 bytes, different from session secret. Secret. Server only. |
| SMTP_HOST / SMTP_PORT | string / integer, required | localhost / 1025 for local test mail |
| SMTP_SECURE | boolean, required | true implicit TLS, false requires STARTTLS on non-local hosts |
| SMTP_USER / SMTP_PASS | string, real mail only | Empty locally. Secret. Server only. |
| MAIL_FROM | email, required | Verified sender for real mail |
| MEDIA_MEMORY_BUDGET_MB | integer, 256 | At least 11 (SD-09) |
| TRUST_PROXY | integer, 0 | Exact proxy hops |

Security §15 also restricts mail configuration to the server. Use placeholders such as replace-with-random-32-bytes-or-more in the example and reject them at startup. TRUST_PROXY is the exact hop count. Reject blanket trust. Keep D-03 knobs separate from browser input. PRD §15.2 leaves their names to this plan. The following server-only names are proposed here for the existing values. Validate positive integers and require the delay ceiling to cover its initial value. Changes need measurements.

| Proposed binding | Default and unit | Case |
| --- | --- | --- |
| LOGIN_ACCOUNT_FAILURES / LOGIN_ACCOUNT_WINDOW_SECONDS | 10 failures per email across IPs in 900 s | V-222 |
| LOGIN_DELAY_INITIAL_SECONDS / LOGIN_DELAY_MAX_SECONDS | 1 s, doubling to 30 s maximum | V-222 |
| HANDSHAKES_PER_IP_MINUTE | 30 handshakes per IP per minute | V-232 |
| ROOM_ACTIONS_PER_USER_MINUTE | 30 room actions per user per minute | BT-17 |
| ACKS_PER_USER_MINUTE | 1,000 combined receipt and download confirmations per user per minute | BT-17 |
| BCRYPT_CONCURRENCY / BCRYPT_QUEUE_LIMIT | 4 active and 20 waiting | SEC-T-33 |

### Dependency review and quality gates

The following are documented floors from Security §16, not a live version or advisory assessment. At actual installation and again at release, verify supported branches, registry identity, advisories, licences, maintainers, install scripts and transitive resolution against official sources. Pin and record the chosen compatible patches. If a floor is unavailable or unsafe, stop that dependency and record the conflict. Do not silently lower it.

| Component | Documented floor only | Review focus |
| --- | --- | --- |
| Node.js | 24.24.0 or later on 24, 26.15.1 or later on 26 | December 2026 security releases, 26.x JSON.parse flaw |
| engine.io | 6.6.13 | Denial of service |
| socket.io-parser | 4.2.7 | Memory exhaustion |
| ws (8.x) | 8.23.0 | Memory exhaustion |
| multer | 2.5.0 | Denial of service |
| mongoose | 9.12.2, or 8.24.10 | Projection and sanitizeFilter bypasses |
| zod (4.x) | 4.6.6 | Memory exhaustion |
| nodemailer | 10.1.4 | Address parsing and denial of service |
| file-type | 21.3.2 | Parser denial of service |
| jspdf | 4.2.1 | Injection flaws |
| react-router | 7.18.5, or 8.5.1 | Denial of service, prototype pollution, redirect flaws |
| vite | 8.3.7, or patched 8.2.5 / 8.1.7 line | Dev-server code execution |

Review the historical Workbox build-chain findings and html2canvas maintenance concern against the actual lock. Record unresolved lower-severity advisories with owner and date. Check the selected libraries below for compatibility. The UI handoff records candidates, not installation evidence.

| Need | UI/UX library reference | Acceptance concern |
| --- | --- | --- |
| Accessible components | react-aria-components 1.23.0 (Apache-2.0) | Larger bundle, verify Quick Exit still receives Esc inside overlays |
| Styling | CSS variables + CSS Modules | More hand-written CSS |
| Icons | lucide-react 1.96.0 (ISC) | Fewer weight styles |
| Motion | CSS, plus motion 15.0.3 (MIT) for exit transitions only | A second technique to maintain |
| Forms | react-hook-form 7.94.0 + zod 4.6.7 (MIT) | Two dependencies |
| Fonts | Fontsource packages 5.3.x (OFL-1.1) | Font files add to first load |
| Skeletons, toasts | Small custom components | Toast live region must be tested |

Production browser content uses the strict policy in SEC-API-02. Verify both transports, the self-hosted fonts, Blob media and the lazy export view under it. Resolve tooling or browser incompatibilities without weakening production headers. Use the approved server libraries in TRD §2 for authentication, validation, upload parsing, mail, limits and structured logging.

| Proposed command or review | Required evidence before promotion |
| --- | --- |
| node --version, npm --version, npm ci, npm ls --all | Pinned runtime, clean reproducibility, reviewed dependency tree. No lock drift. |
| npm run dev, npm run test:services | Document scripts for local watch mode and readiness checks. Start external local services first. No service purchase or automatic external setup. |
| npm run lint, npm run format:check, npm run typecheck | ESLint import and unsafe-sink rules, formatter check and static checks on JavaScript with JSDoc. Scripts are proposed. No language migration. |
| npm run test:unit, npm run test:integration, npm run coverage | Vitest with controlled time, Supertest, real isolated MongoDB and Mailpit, socket clients and lifecycle checks. Require 80% line coverage in auth and realtime services independently. |
| npm run build, npm run test:e2e | Reproducible production bundle. Playwright and axe against that build, with no unexpected console or CSP errors. Use physical tests separately. |
| npm audit, gitleaks, dependency review | Review before merge on every pull request with pinned actions and least privilege. A secret or Critical/High blocks. Rotate a leaked value before cleanup. Keep scans free of private output. |
| npm run load:a, npm run load:b | Use isolated approved test runners for LT-A and LT-B. Neither runs by default on shared CI. Record the production build digest and test-only configuration delta. |

### How to execute every task

All tasks and checks are Planned unless explicitly blocked or deferred. A task enters when each listed predecessor has met its local acceptance checks, the prior capability gate is closed, and its services or fixtures are isolated. Independent siblings may proceed only under the concurrency rules. A task delivering a gate may run to produce its evidence before that gate closes.

Each task has three ordered subtasks A, B and C. Append the letter to its task ID for a work item. V-xyz is this plan’s local check for task P0x-M0y-T0z. Apply the named source tests to available surfaces, then repeat against the integrated build. V checks supplement the approved IDs. Source matrices below are part of each task’s acceptance criteria.

| Test code | Method and minimum evidence |
| --- | --- |
| U  Unit | Vitest assertions, fixed clock or randomized fixture seed and boundary outcomes. |
| I  Integration | HTTP, socket, database or mail outcomes with timestamps, safe codes and postconditions. |
| B  Browser | Playwright, visual and accessibility traces with fictional data and redacted screenshots. |
| D  Device | Physical device, OS, browser version, orientation, permission state and observed result. |
| L  Load | Hardware and environment, runner settings, histograms, per-run counts and memory timeline. |
| R  Review | Dated inspection, checklist or decision with evidence location, owner and unresolved limitations. |

Use five subcases per V check. Append .P for the positive path, .N for the specified rejection or fault, .B for both sides of a boundary, .S for the security invariant and .R for a regression rerun. For example, V-313.B resolves a pending request immediately before and at expiry. Only the first can succeed. V-313.S repeats the decision as a non-owner and must leave membership unchanged. A non-applicable category needs a reason. Do not invent a pass for a missing environment. At each milestone review any changed controls and their linked tests.

Record the actual command or manual steps, UTC date, commit, tool versions, environment, expected and observed output, redacted artifact path, result, reviewer and issue or rerun ID. Use a proposed evidence/<commit>/<task>/<case> location in protected test storage. Never commit private traces. A task closes only when its output is reviewed, required checks meet the stated outcomes and evidence is attached. A milestone closes when every task and applicable gate closes.

Commit small reversible changes with task, requirement and test IDs. Tag a reviewed milestone only after its gate evidence exists. On failure stop dependent work, preserve sanitized evidence, return to the last compatible checkpoint using a reviewable revert, correct the cause, add a failing regression and rerun the affected cases and gates. Never overwrite unrelated work or weaken a safeguard.

<a id="section-p01"></a>

## P01  Foundation and local development

G1 closes before durable account work. Deliver a clean local workspace and a content-free browser shell.

### P01-M01  Reproducible workspaces and services

#### P01-M01-T01  Record the build baseline

Planned   /   Entry on owner-authorized coding handoff  
TRD §§2, 4, 17.1, TD-03, TD-10, NFR-09, SEC-DEP-01–04  
Proposed work in package.json, package-lock.json, .nvmrc, frontend/, backend/, shared/.

**A.** Check the owner-designated repository, dirty files and branch before any write. Compare this plan to the eight inputs. Record version and licence decisions, resolve the §16 floors and pin an eligible patched Node 24 release.

**B.** Define npm workspaces and a single lockfile. Review direct and transitive provenance and lifecycle scripts before first resolution. Generate the initial lock deliberately, then reproduce with npm ci in a clean checkout.

**C.** Keep the build local. If the registry or floor cannot be confirmed, stop resolution and retain the reviewed manifest. Never switch to an unreviewed version.

**V-111  R I   /   AT-24 FT-31 SEC-T-21 SEC-T-29**  
Two clean installs select identical versions. A below-floor fixture or unapproved package fails review. Archive the dependency tree and lock digest.

**Recovery**  
Revert manifest and lock together. Repeat clean install and advisory review.

#### P01-M01-T02  Validate local configuration and isolate services

Planned   /   After P01-M01-T01  
Schema §20, TRD §17.1, SEC-CFG-01–05, SEC-DB-02  
Proposed work in backend/src/config/, .env.example, .gitignore, documentation/SETUP_GUIDE.md.

**A.** Implement the configuration table. Ignore real environments except the example, keys and local certificates. Validate before listening and report only faulty names.

**B.** Run loopback MongoDB Community and Mailpit with distinct local/test databases and synthetic accounts. Proxy /api and /socket.io through Vite including upgrades and polling. Start with zero trusted hops.

**C.** Check the browser Origin through the proxy. Reject placeholders, invalid hops and a budget below 11 MB. Skip Docker in the clean-room path.

**V-112  I R   /   AT-24 FT-31 SEC-T-28 SEC-T-35**  
Valid loopback setup reaches the test services. Bad config never listens or prints a value. Capture redacted startup and bind reports.

**Recovery**  
Stop listeners, isolate affected settings and rotate any exposed secret before retry.

### P01-M02  Shared boundaries and client shell

#### P01-M02-T01  Define both ends of the wire

Planned   /   After P01-M01-T01  
Schema §§9–11, 18, SD-01–02, SD-07, SD-10, SEC-VAL-01–03  
Proposed work in shared/schemas/, events.js, errors.js, limits.js, shared/test/.

**A.** Create a name and strict shape for each API body, path, event and result in the contract tables. Use server-derived IDs and times. Reject unknown keys, unknown query parameters and type coercion.

**B.** Create a parity corpus for normalization, IDs, alias contexts, commands, password bytes and message code points. Keep secrets and server logic outside shared. Document the local common-password source and version.

**C.** Use one typed failure catalogue. Preserve optional retryAfter in seconds and validation path/rule pairs. Reject raw database objects and avoid echoing values.

**V-121  U I   /   BT-01 BT-16 BT-19 SEC-T-16 SEC-T-34**  
Browser and Node agree on every fixture. Malformed or additional fields fail without a reflected value. Archive schema roster, fixtures and parity diff.

**Recovery**  
Revert both consumers together if the shared definition changes incompatibly.

#### P01-M02-T02  Enforce HTTP boundaries and safe diagnostics

Planned   /   After P01-M01-T02, P01-M02-T01  
TRD §§3.D, 6.2, Schema §9.1, SEC-API-01–09, SEC-OPS-04  
Proposed work in backend/src/app.js, middleware/, utils/logger.js, controllers/health.js.

**A.** Compose the documented guard order. Register only the 13 method/path pairs as their handlers land. Set exact Origin, no cross-origin CORS, Helmet, no-store, 16 KB limits, bounded timeouts and the last error handler.

**B.** Implement API-12 and API-13 with status only. Report unavailable until database and indexes are ready. Inject a fake readiness probe in isolation. Redact structured logs at their source.

**C.** Test safe headers on successes and errors. Refuse an oversized request before business logic and return the catalogue response. Do not log paths with private values.

**V-122  I R   /   BT-06 BT-18 BT-19 SEC-T-16 SEC-T-23 SEC-T-30 SEC-T-38**  
Only liveness answers ok during a database failure. A supplied wrong Origin is denied. No body, stack or unique fixture marker reaches logs. Keep header and marker reports.

**Recovery**  
Restore the deny-by-default middleware chain and keep readiness unavailable until retested.

#### P01-M02-T03  Build the notebook shell and accessible primitives

Planned   /   After P01-M01-T01, P01-M02-T01  
TRD §5, UI/UX Design system and components, UI-01, UI-05–08, SEC-FE-01–03  
Proposed work in frontend/src/app/, styles/, components/common/, pages/, frontend/public/.

**A.** Load approved fonts locally. Build semantic tokens, buttons, fields, focus rings, sheets, banners and a protected route boundary. Match the supplied theme and icon references.

**B.** Default to a content-free shell while authentication is unknown. Render untrusted content as text. Supply visible Close, focus containment and return, an IME-aware Esc hook and reduced motion.

**C.** Use fictional component fixtures for first loading, empty, error and narrow screens. Keep protected routes inaccessible until their real guards exist.

**V-123  B R   /   FT-23 AT-17 AT-22 SEC-T-15**  
At 320 px both themes fit and focus stays visible. Literal text stays inert. A forbidden sink or bundled secret fails CI. Save paired images and lint results.

**Recovery**  
Revert affected primitive and repeat every dependent snapshot.

### P01-M03  Automated verification

#### P01-M03-T01  Deliver a repeatable CI and test harness

Planned   /   After P01-M02-T02, P01-M02-T03  
TRD §§17.4, 18, TD-06–07, Security §§16, 19, 21 G1  
Proposed work in .github/workflows/ci.yml, backend/test/, frontend/test/, e2e/, load/, documentation/TESTING.md.

**A.** Provide fake clock and randomness boundaries, separate test MongoDB and Mailpit, Vitest, Supertest, Socket.IO clients, Playwright and axe. Run lint, format, JS type checks, tests, build, audit and secret scan on PRs.

**B.** Use least privilege, pinned actions and no deploy credentials. Collect coverage and synthetic test summaries. Keep negative fixtures in isolated test scaffolding only.

**C.** Prove a controlled failing fixture stops CI. Check the production bundle for secrets and dangerous rendering sinks. Exercise all available G1 surfaces before opening P02.

**V-131  R I B   /   AT-24 SEC-T-15 SEC-T-16 SEC-T-21 SEC-T-23 SEC-T-28 SEC-T-29 SEC-T-30 SEC-T-35**  
The clean local path and CI agree. A failed scan blocks merge. Preserve run identifiers, tool versions, failure demonstration and G1 evidence.

**Recovery**  
Hold G1, repair the harness or protection and repeat from a clean checkout.

<a id="section-p02"></a>

## P02  Accounts, sessions and security

G2 closes only with the local reset race, denial, mail and database evidence. No conversation content yet.

### P02-M01  Data and password policy

#### P02-M01-T01  Provision exactly three durable models

Planned   /   After P01-M03-T01  
Schema §§3–6, 16, 19, Security §6, SEC-DB-01–07  
Proposed work in backend/src/models/{User,Session,PasswordResetToken}.js, config/database.js.

**A.** Implement the persistent field and index ledger with strict throw and individually assigned fields. Restrict the database user. Enable strictQuery and sanitizeFilter. Apply explicit projections.

**B.** Verify index creation before readiness. Bind relations to existing users. Never rely on asynchronous TTL cleanup for validity. Map a duplicate normalized email to EMAIL_IN_USE.

**C.** Test uniqueness under concurrent insertion, stale rows before TTL and a failed index startup. Inspect the database for unexpected persistence.

**V-211  U I R   /   BT-02 BT-03 BT-05 SEC-T-13 SEC-T-14 SEC-T-39**  
One account per normalized email, only the approved stores and the listed index properties. Record schema/index output and role review with no document values.

**Recovery**  
Stop writes and fix the model or migration in isolation. Never drop existing owner data as rollback.

#### P02-M01-T02  Register accounts and bound password work

Planned   /   After P02-M01-T01  
AUTH-01–02, AUTH-13, D-01–03, Schema §§9, 10.1, 17  
Proposed work in services/authService.js, middleware/limits.js, frontend/src/pages/Register.

**A.** Validate S2 confirmation and privacy copy. Trim and lower-case email only. Check code points, bytes and local blocklist before hashing. Preserve spaces. Apply 5 registrations/hour/IP.

**B.** Use async bcrypt cost 12 with four running and 20 waiting by default. Reject excess safely. Return 201 without a session and send S2 to S1. Clear failed passwords, retain safe fields.

**C.** Handle a duplicate insert through the unique index. Build independent limiter keys from server data. Bound and expire counters. Disable repeated submit in flight.

**V-212  U I B   /   AT-01 FT-02 BT-01 BT-02 BT-17 SEC-T-33 SEC-T-36**  
Exercise 14/15 points, 72/73 bytes, padded and common values. Exactly one registration succeeds in a case-variant race. Capture outcomes and worker counts.

**Recovery**  
Restore the previous validation boundary and stop accepting registrations on uncertain writes.

### P02-M02  Session and identity boundary

#### P02-M02-T01  Establish cookies, CSRF and locked route guards

Planned   /   After P02-M01-T01, P01-M02-T02  
AUTH-03–04, Schema §§10.3–7, 12.1, SEC-SES-01–05, SEC-SES-08  
Proposed work in services/sessionService.js, middleware/requireSession.js, frontend/src/services/api.js.

**A.** Generate a fresh random 32-byte session ID per login. Store SHA-256 only. Enforce the cookie and HMAC rules in the security ledger. Implement API-04 with no activity effect.

**B.** Gate every protected operation, including a second check after awaited work. A locked session may use only me, lock, unlock and logout. Distinguish wrong credentials from revoked identity and refuse protected work on database loss.

**C.** Exercise same-origin GET exceptions and every protected mutation. Refresh a stale CSRF token once via me. Never blindly replay a non-idempotent action.

**V-221  I B   /   AT-04 AT-21 BT-03 BT-06 SEC-T-05 SEC-T-06 SEC-T-31**  
Cookie flags match mode, a missing or wrong required token fails, and a 12-hour-old session never resumes. Capture redacted method and access matrix.

**Recovery**  
Invalidate test sessions, restore fail-closed guards and replay every locked route.

#### P02-M02-T02  Integrate login and account delay

Planned   /   After P02-M01-T02, P02-M02-T01  
AUTH-01, AUTH-03, AUTH-13, DR-03, D-01, Schema §10.2  
Proposed work in services/authService.js, controllers/auth.js, pages/Login, app/AuthProvider.

**A.** Validate S1 login passwords as 1–72 UTF-8 bytes. Reserve failure capacity before comparison and refund only on success. Use a dummy compare for unknown email with the same generic response.

**B.** Apply independent pair, IP and account policies. On success insert a new session then re-read passwordHash. A mismatch deletes the attempt and returns 401 without a cookie. Only publish after the recheck.

**C.** Keep several login sessions possible. Recover through me then the current seat or join status once available. Throttle in flight, expose retry timing without disclosing account existence.

**V-222  I B   /   AT-01 AT-21 FT-01 FT-02 BT-17 SEC-T-01 SEC-T-02 SEC-T-04**  
Pair limit 5, IP limit 50 per 15 min. Ten account failures across IPs trigger 1, 2, 4… s up to 30 s with no permanent lockout. Capture timeline and cookie-presence flags only.

**Recovery**  
Revoke a suspect attempt and restore generic refusal. Recheck both known and unknown account paths.

#### P02-M02-T03  Enforce independent idle and absolute clocks

Planned   /   After P02-M02-T02  
AUTH-08–10, UI-07, TRD §3.D, Schema §§10.5–7, 12.1, SEC-SES-04–06  
Proposed work in services/sessionService.js, hooks/useActivity, components/security/LockScreen.

**A.** Implement manual Lock, password unlock and server activity. Report genuine input, recording or playback at most once per 10 s with a final report of latest input. Ignore pings, receipts, warnings and reconnects.

**B.** Warn without blocking at 100 s. Remove protected DOM at 120 s and check before foreground display. The server checks last accepted time on access and sweeps within 5 s. Mark RAM lock before database I/O.

**C.** Do not let a late report unlock. Limit unlock to five failures per session per 15 min. Recheck the hash after update as on login. Stay locked if offline. Absolute expiry clears content and holds the seat for 15 min.

**V-223  U I B   /   AT-10 AT-18 FT-19 BT-04 SEC-T-04 SEC-T-07**  
Fake-clock and suspended-tab traces show no warning extension. Client hides at 120 s. Server applies its own deadline with up to about 15 s batching and sweep lag. Capture a denied action and successful password resume.

**Recovery**  
Return to a locked, content-free view on uncertainty. Revoke any inconsistent gate and rerun both clocks.

#### P02-M02-T04  Implement logout and emergency exit

Planned   /   After P02-M02-T03  
AUTH-05, AUTH-11–12, SD-03, Schema §10.3, UI/UX Security UX rules  
Proposed work in services/exit.js, components/security/QuickExit, backend/src/services/sessionService.js.

**A.** Wire logout to revoke the session gate first, cancel pending joins, release seat, queue and media rights, transfer or destroy and disconnect. Supply a lifecycle interface for P03 and P04 cleanup.

**B.** Quick Exit immediately hides protected content, stops capture, clears local chat, marker and URLs, records logout pending, sends CSRF keepalive and replaces the page with the fixed Wikipedia URL without waiting.

**C.** On next open suppress protected rendering. Use me for CSRF if needed. Finish logout on 204 or already-invalid 401. Retain the barrier on network failure. Recheck all five touch points as each screen lands.

**V-224  B I D   /   AT-11 FT-20 FT-24 BT-04 SEC-T-26**  
Esc outside composition, touch and overlay actions leave no protected Back view. Composing Esc does nothing. Offline restart finishes logout before content. Save synthetic navigation traces.

**Recovery**  
Block protected bootstrap if cleanup is uncertain. Stop the gate for any residual private view.

### P02-M03  Reset lifecycle and transport

#### P02-M03-T01  Connect local mail and race-safe reset

Planned   /   After P02-M02-T02, P02-M02-T03, P02-M02-T04  
AUTH-06–07, DR-03, DR-05, Schema §§4.3, 10.8–9, 19, 22.2  
Proposed work in services/resetService.js, services/mailService.js, pages/Forgot, pages/Reset.

**A.** Return neutral 202 before writes and mail for valid permitted requests. Serialize replacement per account for the single process. Replace older tokens, retain only SHA-256 of 32 random bytes, deliver the link to Mailpit. Strip the URL fragment immediately on S4.

**B.** Validate the new password before single-use atomic consume. Apply the trusted server-only expiry predicate in the data ledger. Revoke gates, delete sessions, update the hash, delete sessions again and purge room rights. No automatic login.

**C.** Hold login and unlock after compare, resume each around the reset and verify the post-write recheck. An interrupted consumed reset needs a new link. SMTP failure keeps the neutral response and logs only a code.

**V-231  U I B   /   AT-02 AT-20 FT-03 FT-30 BT-05 SEC-T-03 SEC-T-04 SEC-T-13**  
Newer link invalidates earlier, simultaneous consumption yields one success, 30 min is expired. Both stale comparison paths leave no usable session. Preserve ordering and Mailpit counts without link values.

**Recovery**  
Revoke affected test sessions, invalidate outstanding tokens and repeat all interleavings after correction.

#### P02-M03-T02  Authenticate socket connections before joining

Planned   /   After P02-M02-T01, P02-M02-T03, P02-M02-T04  
AUTH-04, D-05, SD-04, SD-08, Schema §11.1, Security §§8–9  
Proposed work in backend/src/sockets/handshake.js, frontend/src/services/socket.js.

**A.** Apply the transport matrix on upgrade and every polling leg. Verify an unlocked session, the database health and current gate. Bind socket.data.userId to the session only.

**B.** Disable built-in recovery. Enforce 16 KB, connection and handshake limits. Build typed ten-second acknowledgements and scalar safe errors. Disable offline emits and handle absent acknowledgement callbacks safely.

**C.** Test expiry, replacement stubs and database loss between verification and dispatch. Only a content-free control notification may end a connection after access loss.

**V-232  I B   /   AT-04 AT-21 FT-10 BT-06 SEC-T-06 SEC-T-08 SEC-T-20**  
An unlocked session works on both transports. Wrong Origin, an invalid missing-Origin case or locked cookie cannot subscribe. Save a redacted transport matrix.

**Recovery**  
Disconnect uncertain sockets. Recheck polling and upgrade before reopening the transport.

#### P02-M03-T03  Close the authentication gate

Planned   /   After P02-M03-T01, P02-M03-T02  
TRD §§3, 12, Security §21 G2, Schema §§12.1, 12.8  
Proposed work in backend/test/integration/auth, e2e/auth, documentation/TESTING.md.

**A.** Exercise S1–S4 and S13 with real local mail, database, cookies and both socket transports. Replace only time, random inputs and fault injection in the test process.

**B.** Run every G2 case and the available portions of shared scenarios. Inspect role, index, projection, logs and storage evidence. Carry room-specific assertions into G3 and G4.

**C.** Retest G1 on the integrated forms and verify that reset, expiry and lock close the protected channel before the next emit.

**V-233  R I B   /   AT-01 AT-02 AT-18 BT-02 BT-05 SEC-T-34 SEC-T-36**  
G2 evidence includes both reset schedules, database index checks, the denial matrix and the complete gate test list. No unresolved Critical or High finding.

**Recovery**  
Block room work and return to the affected identity boundary. Rerun G2 plus earlier regressions.

<a id="section-p03"></a>

## P03  Room lifecycle, messaging and recovery

Close G3 before message delivery and G4 before file handling. Exercise each change through the real local UI.

### P03-M01  Room identity and admission

#### P03-M01-T01  Create the in-memory authority

Planned   /   After P02-M03-T03  
ROOM-01–04, ROOM-11, ROOM-16, TRD §10, Schema §§7–8, C-01, S-01, S-12  
Proposed work in backend/src/realtime/roomManager.js, sockets/registry.js, data/words, pages/Lobby, room/PhraseCard.

**A.** Initialize the maps and sweeper from the RAM ledger. One active socket per user wins. Notify and silence the older tab, ignore its stale disconnect and show S16 until intentional reload.

**B.** Validate normalized aliases on both sides. Use crypto.randomInt to select four words from the attributed EFF long list minus its four hyphenated entries. Check collisions and hold only HMAC-SHA-256 with PHRASE_HASH_SECRET.

**C.** Create one two-seat room atomically and reveal the phrase once on S6, with copy feedback and manual fallback. On lost acknowledgement resume before regeneration. Show a local quote and never expose account IDs to peers.

**V-311  U I B   /   FT-04 FT-24 BT-01 BT-12 SEC-T-10 SEC-T-32 SEC-T-40**  
List has 7,772 entries. A forced collision retries, S6 cannot fetch the phrase again and two tabs yield one active socket. Inspect map counts and a redacted snapshot.

**Recovery**  
Quiesce new creates, clear isolated test rooms and fix registry/index agreement before replay.

#### P03-M01-T02  Admit one pending request per user

Planned   /   After P03-M01-T01  
ROOM-04–07, AUTH-13, SD-05–06, Schema §13.2, C-02–03, S-02–03  
Proposed work in realtime/joinService.js, middleware/limits.js, room/WaitingStatus, room/JoinRequestCard.

**A.** Gate, validate, reject a seat and check own pending state first. Return original ID/deadline for the same room and REQUEST_PENDING otherwise. Apply independent phrase budgets to schema-valid attempts except the own repeat. Do not reveal a target on an early refusal.

**B.** Normalize four words, compare keyed lookup, hide bans behind JOIN_FAILED. Check five pending before capacity, then alias. Create matching request and status in one synchronous operation. Send only the owner the card.

**C.** Keep a two-minute absolute expiry. Disable a second submit or create. Permit connected unlocked cancel, manual Lock, Log out and Quick Exit. Distinguish REQUEST_LIMIT from RATE_LIMITED with retryAfter.

**V-312  U I B   /   AT-03 AT-21 FT-06 FT-28 FT-29 BT-07 SEC-T-10 SEC-T-11**  
The sixth pending request fails. The sixth user attempt and the 21st shared-IP attempt each fail independently. Same-room retry retains the deadline. Keep counter and event-order evidence.

**Recovery**  
Reject new requests if either index drifts. Repair atomic mutation and replay races without resetting live limits.

#### P03-M01-T03  Decide and recover joins under races

Planned   /   After P03-M01-T02  
ROOM-05–07, ROOM-17, AUTH-09, C-04–07, S-04, Flow §§6.2–3, Schema §§12–13  
Proposed work in realtime/joinService.js, services/recovery.js, state/room, pages/Chat.

**A.** Recheck owner, pending status, now before expiry, ban, capacity and alias without an await. A winner gets a new memberId and no earlier messages. Handle locked or disconnected acceptance with a held seat. Reject alias collision once.

**B.** Warn at 30 s remaining. Refresh, offline, lock and retries never extend expiry. After me and unlock, resume first. On no seat read status. Restore PENDING or explain terminal, missing or obsolete results and acknowledge only final records.

**C.** Keep at most 1,000 statuses. Purge oldest finals first and never evict a live wait to admit another. Exercise closure, restart, cancellation, conflicting decisions and the expiry instant. Remove stale local markers.

**V-313  U I B   /   AT-03 AT-05 AT-23 FT-05 FT-07 FT-08 BT-08 BT-09 SEC-T-11 SEC-T-12**  
Fifty concurrent attempts at capacities 2 and 10 never overfill. A duplicate decision cannot add a seat. The 30 s warning and original expiry survive refresh. Log synthetic transitions only.

**Recovery**  
Stop admission on an invariant breach. Return to the last consistent request mutation and replay last-seat and expiry schedules.

### P03-M02  Owner permissions and cleanup

#### P03-M02-T01  Apply owner-only commands and confirmations

Planned   /   After P03-M01-T03  
ROOM-03, ROOM-08–14, C-08–13, S-10, Flow §8  
Proposed work in sockets/rooms.js, realtime/roomManager.js, room/RoomPanel, room/ConfirmDialog.

**A.** Compare current ownerId on each management action. Intercept /party-mode and /private-mode as commands, never text. Count held seats. Refuse reducing to 2 above capacity and reject pending requests that no longer fit.

**B.** Confirm removal, phrase renewal, transfer, close and leave. Remove rights and ban through room life. Renewal invalidates the old phrase immediately and cancels pending joins. Preserve members.

**C.** Cancel pending requests on closure and destroy empty rooms. Recompute room:state for each allowed recipient. Refresh stale controls and handle duplicate responses per C-08–13.

**V-321  I B   /   AT-06 FT-09 FT-10 BT-06 BT-12 SEC-T-09**  
An ordinary member cannot mutate another seat. A removed account stays banned. Only the current owner sees requests and private-mode refusal leaves state unchanged. Save role matrix.

**Recovery**  
Block the affected mutation, restore server permission guards and repeat with swapped roles.

#### P03-M02-T02  Coordinate leave, transfer and the seat clock

Planned   /   After P03-M02-T01, P02-M02-T04  
ROOM-12–17, AUTH-05–12, SD-03, Schema §§8.2, 12, 19, 22.8  
Proposed work in realtime/lifecycle.js, realtime/sweeper.js, sessionService, services/recovery.

**A.** Centralize leave, logout, reset, Quick Exit, removal, closure and expiry. Logout removes the seat even from another session. Disconnect, lock or absolute expiry retains a seat for 15 minutes. Do not extend it with stale disconnects.

**B.** On an owner departure choose the longest-standing connected and unlocked active member, else longest-standing remaining. Forward pending cards, announce transfer and preserve explicit manual transfer. Keep a locked owner until actual departure.

**C.** Clear browser content immediately on offline leave. Reconcile that leave on the next connection before restoring that seat. Keep logout pending distinct. Test graceful server_restart and abrupt loss of RAM.

**V-322  U I B   /   AT-06 AT-15 FT-11 FT-21 FT-24 BT-12 BT-20 SEC-T-40**  
A return either side of 15 minutes has the documented result. A later callback cannot resurrect a seat. Exactly one owner remains until empty. Capture timeline and invariant results.

**Recovery**  
Freeze inconsistent operations, disconnect unsafe sessions and rerun cleanup through every departure trigger.

#### P03-M02-T03  Prove room isolation before adding content

Planned   /   After P03-M02-T02  
Security §21 G3, Schema §8.1, Flow §§5–8, F-01, F-03–07  
Proposed work in backend/test/integration/rooms, e2e/rooms.

**A.** Exercise two isolated rooms and role changes over WebSocket and fallback. Confirm current socket, session, ownership and recipient checks on incoming actions and every protected emit.

**B.** Run the G3 suite against request races, look-alike limitations, owner transfer, repeated actions, status recovery and resource ceilings. Verify a normal pair can reach chat within the PRD target.

**C.** Verify me, resume and terminal status cannot refresh idle time. Carry the authenticated paths into the delivery harness.

**V-323  I B R   /   AT-03 AT-04 AT-05 AT-06 AT-23 BT-06 SEC-T-08 SEC-T-40**  
Record room-isolation traces, post-mutation invariants, timed pair journey and all G3 checks. No outsider receives a role, alias set or stale result.

**Recovery**  
Block messaging. Fix the failing G3 control and rerun G2 dependencies plus all G3 cases.

### P03-M03  Delivery and recovery

#### P03-M03-T01  Sequence messages and aggregate receipts

Planned   /   After P03-M02-T03  
MSG-01–03, MSG-08, Schema §§12.5, 14, C-14–15, S-05–06  
Proposed work in realtime/messageService.js, sockets/messages.js, chat/Composer, chat/DeliveryStatus.

**A.** Validate 1–2,000 Unicode code points, reject blank, invalid surrogate and command bodies, enforce 5/s burst and 60/min. Generate UUID on client. Dedupe by room, sender and ID before side effects.

**B.** Assign sequence and server time once. Freeze all other current members as recipients including away seats. Queue until C-15, send only to eligible unlocked recipients. Only the listed recipient can confirm.

**C.** Keep Sent for no recipient or any pending. All received means Delivered, mixed final means Not delivered to all, all dropped means Not delivered. A leave drops only that pending copy. No read inference.

**V-331  U I B   /   AT-08 AT-25 FT-12 FT-32 BT-11 BT-16 SEC-T-22**  
One delivery and one sequence on retry. Hindi, English and composite emoji match at 2,000 and fail at 2,001 in browser and direct validation. Retain code-point and status tables.

**Recovery**  
Stop publishing on duplicate or cross-room delivery. Repair the atomic record and replay known IDs.

#### P03-M03-T02  Bound queues and replay only missing items

Planned   /   After P03-M03-T01  
MSG-04–09, TD-13, Schema §§14, 16, S-08, C-07  
Proposed work in realtime/sweeper.js, realtime/messageService.js, services/socket.js, ConnectionBanner.

**A.** Queue each copy even for a connected recipient. Drop the oldest on item 51 or expire at five minutes. Increment missedCount for missed items. Clear resolved text promptly and keep only dedupe metadata to ten minutes.

**B.** Handle ten-second acknowledgement loss with a manual retry using the same ID for up to five minutes. On network loss never buffer sends. Retry connection with backoff and recheck on foreground.

**C.** After verified resume replace room state, replay retained messages in sequence, latest statuses and one missed count. Deduplicate locally while re-acknowledging a retained duplicate. Never send pre-join text.

**V-332  U I B   /   AT-07 FT-12 FT-13 BT-10 BT-11 SEC-T-20 SEC-T-22**  
Compare 50/51, 1/6 minutes away, silent disconnect and mixed receipt. One gap notice then reset, no duplicated bubble. Capture queue ages and cardinalities.

**Recovery**  
Stop replay on authorization uncertainty. Restore queue accounting and rerun receipt and leave permutations.

#### P03-M03-T03  Restore only authorized text and integrate search

Planned   /   After P03-M03-T02  
MSG-09–12, UI-06, Security §12, TRD §11.4, Flow §§7, 13  
Proposed work in services/recovery.js, state/chat, chat/MessageList, chat/Search, chat/JumpToNew.

**A.** Schema-check scoped sessionStorage at restore, keep the latest 200 text items or about 1 MB, and a separate pending request ID. No stored media, draft, credential or phrase. Storage denial disables recovery with a warning.

**B.** Keep recovery text while locked but remove protected DOM. Before render verify session, lock, membership and room identity. Clear on every terminal event, replacement and room loss. Distinguish a warm offline view from a cold start.

**C.** Filter local messages only, preserve scroll when reading older items and expose New messages. Back closes a sheet without leaving. A refreshed downloaded item shows Not kept after refresh.

**V-333  B I   /   AT-09 AT-14 AT-22 FT-12 FT-14 FT-25 BT-18 SEC-T-15 SEC-T-24**  
An invalid snapshot stays hidden. Storage at the limits evicts oldest first. No search query leaves the browser. Retain storage key inventory and synthetic Back/refresh recording.

**Recovery**  
Disable restoration for invalid entries, purge scoped data and retest reload, tab replacement and lock.

#### P03-M03-T04  Close the messaging and cleanup gate

Planned   /   After P03-M03-T03  
Security §21 G4, TRD §§11–12, Flow §§15–17  
Proposed work in e2e/recovery, backend/test/integration/privacy, documentation/TESTING.md.

**A.** Exercise member departure during receipt, reconnect after loss and both signed-in exits with a running conversation. Mark fixtures uniquely without logging their content.

**B.** Run the available G4 cache, storage, XSS, dedupe, activity, logging and retention cases. Inspect database, caches, disk, logs, DOM and process counters. Compare actual retained items with the approved ledger.

**C.** Repeat at lock, expiry, restart and duplicate-tab boundaries. Revisit media and service-worker surfaces at G5 and G6.

**V-334  I B R   /   AT-07 AT-11 AT-14 FT-25 BT-18 SEC-T-22 SEC-T-23 SEC-T-24 SEC-T-26**  
G4 evidence shows only permitted recovery text in the allowed store and no unauthorized replay. Every listed test has an outcome or blocks the gate.

**Recovery**  
Block attachment work. Contain a disclosure, fix its cause and repeat marker scans and G4.

<a id="section-p04"></a>

## P04  Media, voice, export and effects

G5 requires media, export and cleanup evidence, including repeat runs.

### P04-M01  Authenticated byte transfer

#### P04-M01-T01  Reserve memory and validate one upload

Planned   /   After P03-M03-T04  
MED-01–03, MSG-06, NFR-05, SD-09, API-10, Schema §§9.2, 15  
Proposed work in controllers/media.js, realtime/mediaStore.js, middleware/upload.js.

**A.** Before reading verify membership, unlocked session, CSRF, Content-Length and two concurrent uploads. Enforce 10/min and the multipart envelope. Reserve against the global ledger before reading one file in memory.

**B.** Check actual bytes, declared kind and file signature. Ignore filenames. Replace reservation with actual held bytes and recheck the same room and gate after streaming. Issue a two-minute staged ID only on success.

**C.** On abort, parser failure, oversize, lock or late revocation release exactly once. Refuse full budget with MEDIA_BUSY without evicting another room. Keep text available.

**V-411  U I   /   AT-12 FT-15 BT-13 BT-14 SEC-T-17 SEC-T-18**  
Each boundary byte and one over it is tested. Missing length returns 411, unsupported kind 415, oversize 413. Concurrent aborts return ledger to baseline. Capture allocation trace.

**Recovery**  
Stop admission, release uncommitted reservations and reconcile counters before retry.

#### P04-M01-T02  Stage and send safe previews

Planned   /   After P04-M01-T01  
MED-01–05, TD-16, TRD §13, Flow §9, C-14  
Proposed work in media/AttachmentPreview, media/UploadProgress, services/media.js.

**A.** Show one image or video at a time. Apply orientation, re-encode via Canvas, fall back to JPEG or PNG where needed and recheck size. Warn that video metadata remains. Reject video over 30 s in the browser.

**B.** Use XMLHttpRequest progress and cancel. Preview cancellation sends nothing. On success send only the staged ID and kind through C-14. Bind uploader, room, unused state and deadline.

**C.** A failed upload creates no message. A new upload is a separate attempt. If only the send acknowledgement is lost retry the original message ID first. Release previews on lock and exit.

**V-412  B I D   /   AT-12 FT-15 BT-14 SEC-T-17 SEC-T-37**  
Check a GPS-tagged test image, 30 s and over, mismatched signature, expired stage and mid-upload lock. No duplicate or orphaned message. Record redacted media inspection.

**Recovery**  
Cancel active transfers, revoke URLs and repair the client or server boundary that admitted the invalid input.

#### P04-M01-T03  Deliver on request and account for each download

Planned   /   After P04-M01-T02  
MED-04, MED-08–09, MED-14, MSG-06, API-11, C-16, S-07  
Proposed work in realtime/mediaStore.js, services/media.js, media/MediaItem.

**A.** Attach the immutable recipient list at send. Hold available bytes up to five minutes. Apply 20 MB to each recipient separately by expiring their oldest available item first. Preserve other copies and delivery status.

**B.** Expose a descriptor first. Download or Play requests bytes only for a listed current unlocked recipient. Check expiry on access. Do not mark GET as downloaded. Confirm completion through C-16 and send S-07 to sender.

**C.** Support progress, cancel and retry until expiry. Start images and video blurred, toggle by touch, click or keyboard. No autoplay or loop. Revoke object URLs on cleanup. Release bytes once no recipient still needs them.

**V-413  I B D   /   AT-04 AT-19 FT-16 BT-14 SEC-T-19**  
Zero fetch before user action. Sender, outsider and unknown return 404, eligible expired item 410 and locked access 423. Aborted GET leaves availability intact. Capture status and byte counts.

**Recovery**  
Stop serving on authorization failure, invalidate stale permissions and repeat the full access matrix.

### P04-M02  Voice and journal export

#### P04-M02-T01  Record, stop and play voice safely

Planned   /   After P04-M01-T03  
MED-06–07, MED-09, MED-14, TD-05, Flow §10  
Proposed work in hooks/useRecorder, media/VoiceRecorder, media/VoicePlayer.

**A.** Request microphone only from Start. Probe MediaRecorder support for MP4/AAC then WebM/Opus. Handle permission denial, missing device and unsupported formats while text remains usable.

**B.** Stop at 120 s, enforce 5 MB, support stop, preview, cancel and send via the same stage. Stop tracks on stop, cancel, lock, removal, leave and exit. Discard late permission results after teardown.

**C.** Play on request and surface unsupported decoding without a server conversion. Count real recording and playback as activity. Do not claim server verification of duration or audio-only content.

**V-421  D B I   /   AT-12 FT-17 BT-14 SEC-T-37**  
Across real iOS and Android record, send, play and deny. No live track remains after any stop path. Capture codec/browser pairs and track-state counts.

**Recovery**  
Disable the unavailable action with its approved explanation. Fix leaks before G5 and repeat device pairs.

#### P04-M02-T02  Issue the room notice before creating a PDF

Planned   /   After P04-M01-T03  
MED-10–13, TD-09, TD-14, Flow §§3.12, 11, C-17, S-09  
Proposed work in realtime/noticeService.js, services/export.js, media/ExportDialog, media/ExportView.

**A.** Block empty or offline export without an event. Require confirmation after persistence and bypass warnings. Default hidden media off. Rate-limit distinct requests to one per 30 s and dedupe the requestId.

**B.** Store and emit a named export_started notice to other eligible members before acknowledgement. Keep ten notices for up to five minutes and dedupe on resume. Wait for acknowledgement. Recheck eligibility before rendering.

**C.** Render local content in a separate text-safe view with fonts ready. Use real placeholders except for eligible downloaded images. Always replace voice and video. Place html2canvas blocks in jsPDF, splitting only oversized blocks. Remove the view on every exit.

**V-422  I B D   /   AT-13 FT-18 BT-15 SEC-T-27**  
Journal_Memory.pdf preserves Hindi, emoji and page breaks. Cancel, absent ack or lost access creates no file. A generation or download error allows informed retry without a double notice. Capture event order and fictional output.

**Recovery**  
Cancel rendering on privacy transitions. Remove temporary nodes and revoke URLs. Hold export until CSP and content checks pass.

#### P04-M02-T03  Integrate effects and close the media gate

Planned   /   After P04-M02-T01, P04-M02-T02  
UI-03–04, Security §21 G5, UI/UX Motion specification  
Proposed work in chat/Effects, styles/motion, e2e/media, backend/test/integration/media.

**A.** Dispatch only an exact single listed emoji on a fresh message. Apply the motion table and user preference. Never replay on restore or animate privacy actions.

**B.** Exercise repeated transfer, download, unrevealed image export, voice interruption, refusal and room destruction. Compare global ledger, process peak and track/object URL cleanup separately.

**C.** Run all G5 cases including recipient isolation, parser limits and privacy. Recheck G4 for the new surfaces. Keep permanent-copy and modified-client limitations visible.

**V-423  I B D R   /   AT-12 AT-13 AT-19 AT-22 FT-23 SEC-T-17 SEC-T-18 SEC-T-19 SEC-T-27 SEC-T-37**  
Only approved effects run, under three seconds, with static reduced-motion equivalents. Record G5 reports and memory back at baseline after expiry.

**Recovery**  
Block frontend closeout. Remove defective effects or repair media cleanup in a review branch and retest G5 before integration.

<a id="section-p05"></a>

## P05  Approved interface and end-to-end integration

Integrate all screens and review earlier gates. G6 remains open until the installed client is exercised.

### P05-M01  Screen and component parity

#### P05-M01-T01  Reconcile the complete protected journey

Planned   /   After P04-M02-T03  
Flow §§3, 16–18, UI/UX Screen inventory and Navigation, UI-08, AUTH-11  
Proposed work in frontend/src/app/router, pages/, state/, components/common/.

**A.** Walk S1–S16 using the route, transition and prototype state ledgers. Connect each component to the live local API or socket state. Never infer authority from route, cached role or a prototype action.

**B.** Cover loading, processing, skeleton, empty and failure states with safe fallbacks. Distinguish credentials, revoked identity, forbidden, missing, lock, overload, unavailable and unknown errors. Reconcile stalled requests after re-entry.

**C.** Wire header exits on all five screens, visible Close, focus return and confirmations. Keep the exact public contact on the four auth forms and Settings only, including auth results.

**V-511  B I R   /   AT-11 AT-22 FT-20 FT-24 BT-19 SEC-T-26**  
Every navigation and state row has a reproducible fixture and an expected result. Protected content never flashes. Retain the completed screen checklist and fictional screenshots.

**Recovery**  
Route unresolved protected states to a safe shell. Fix state-to-error mapping and repeat affected flows.

#### P05-M01-T02  Match both themes and responsive layouts

Planned   /   After P04-M02-T03  
UI-01–06, UI/UX Typography, Responsive layout rules and Motion specification  
Proposed work in frontend/src/styles/, components/, frontend/test/visual.

**A.** Compare the complete interface with A Bound Notebook and the roomier bubbles. Reuse approved type, tokens and Lucide geometry. Inspect all component variants and quiet-screen rules. Preserve instant theme change.

**B.** Verify both breakpoints on each side, 320 px portrait through desktop, landscape and mobile keyboard. Check composer, safe areas, docked room panel, scrolling forms and long Hindi strings.

**C.** Check effects off, reduced motion, hover-independent actions, loading changes, storage denial and scroll position. Compare contrast numerically on both themes.

**V-512  B D R   /   AT-17 AT-22 FT-23 SEC-T-15**  
No sideways page scroll or hidden composer. All interactive targets reach 44 by 44 px and text and control contrast meet the design checks. Attach paired screenshots and measurements.

**Recovery**  
Restore approved tokens or component sizing. Rerun snapshots in both modes.

### P05-M02  Interaction and accessibility

#### P05-M02-T01  Verify keyboard, reading order and privacy interrupts

Planned   /   After P05-M01-T01, P05-M01-T02  
UI-05–08, AUTH-08–12, UI/UX Accessibility, Flow §§12, 14  
Proposed work in e2e/accessibility, components/common/Sheet, hooks/useActivity.

**A.** Run keyboard-only and assistive technology journeys through forms, chat, media, confirmations and lock. Trap and return dialog focus. Announce status and warnings without announcing every second or disclosing protected text.

**B.** Exercise visible Close, composing Esc, ordinary Esc, installed mode, enlarged text, screen rotation and full-screen video. Confirm non-blocking warnings and record the two security-timeout exceptions to WCAG 2.2.1.

**C.** Run axe plus manual checks. Probe screen reader output immediately after offline exit, lock, replacement and error. Repeat installed-mode portions after the PWA is built.

**V-521  B D R   /   AT-10 AT-11 AT-17 FT-19 FT-20 FT-23 SEC-T-07 SEC-T-26**  
No serious automated issue, lost keyboard route or stale protected announcement. Retain focus sequence, exception record and device notes. Installed-mode evidence closes at G6.

**Recovery**  
Hold the affected screen, restore focus and immediate hiding, then rerun keyboard and touch flows.

#### P05-M02-T02  Close interface integration before caching

Planned   /   After P05-M02-T01  
Flow §§16, 18–19, Security §§4, 12, 21, UI-08  
Proposed work in frontend/test/states, e2e/journeys, documentation/TESTING.md.

**A.** Combine two accounts, an owner transfer, a cold reload, a network interruption and a terminal room event. Repeat role and failure transitions in both themes. Use the 37 edge cases as a checklist.

**B.** Recheck G1–G5 controls touched by integration. Compare the 127 picker labels with the Word-only states, including 503 and unavailable paths. Record behavior discrepancies without redefining the design.

**C.** Confirm dialogs, search, settings and public links never expose room or credential details. Prepare a clean integrated build before adding the worker.

**V-522  I B R   /   AT-04 AT-14 AT-22 FT-10 FT-14 FT-25 BT-19**  
Reconciliation lists each state, test result, owner and evidence. App screens use server outcomes. PWA-only checks are explicitly linked to P06. No earlier gate regresses.

**Recovery**  
Remove the new integration from the candidate and repeat the failed path with both participants.

<a id="section-p06"></a>

## P06  PWA, regression and performance

Close G6 on the installed client, then finish regression and independent capacity checks before candidate freeze.

### P06-M01  Installable client and private recovery

#### P06-M01-T01  Constrain installation, updates and offline behavior

Planned   /   After P05-M02-T02  
UI-09–12, TRD §14, Security §12, NFR-01  
Proposed work in frontend/vite.config.js, public/icons/, app/UpdatePrompt, services/recovery.

**A.** Package My Journal as standalone with approved local icons and iOS Add to Home Screen help. Version static precache only. Exclude /api and /socket.io from navigation fallback. No runtime caching.

**B.** Offer a user-controlled refresh and document an urgent forced-refresh procedure. Never silently interrupt an active conversation in the normal update path. Reconcile old clients and retire obsolete static versions.

**C.** Show Retry for a cold offline start. Only an already open authorized chat stays visible with a banner until lock or loss of access. No send queue, export or offline unlock. Revalidate before restoring.

**V-611  B D I   /   AT-14 AT-17 AT-22 FT-22 SEC-T-24 SEC-T-25**  
Install, cold start, warm loss, lock, reconnect and update across two versions. Cache has only versioned static assets. Save cache manifest and update timeline.

**Recovery**  
Revert the worker and shell as a compatible pair. Clear unintended caches and repeat upgrade from the previous installed version.

#### P06-M01-T02  Close the integrated client gate on devices

Planned   /   After P06-M01-T01, P05-M02-T01  
NFR-07, UI-07, TD-05, Security §21 G6  
Proposed work in e2e/devices, e2e/pwa, documentation/TESTING.md.

**A.** Run the browser and device matrix against the local production build. Use a trusted local HTTPS certificate and constrained phone access. Repeat installed, landscape, keyboard and safe-area paths.

**B.** Exercise storage limits, cold start, quota failure, two tabs, lost network during expiry, microphone formats, Hindi/emoji, PDF output and IME Quick Exit. Revisit every P05 deferred check.

**C.** Record actual device, OS, browser, build and support gaps. Retest earlier frontend controls with the worker active and complete all G6 cases.

**V-612  D B R   /   AT-11 AT-17 AT-25 FT-17 FT-20 FT-22 FT-23 FT-32 SEC-T-15 SEC-T-24 SEC-T-25 SEC-T-35**  
Evidence spans supported browser versions, physical Android and iOS, cache and marker lists and a two-tab update. An untested required platform stays open.

**Recovery**  
Hold G6. Fix cache or device behavior, repeat affected combinations and preserve evidence of unsupported codecs.

### P06-M02  Regression and capacity

#### P06-M02-T01  Run the complete defensive regression

Planned   /   After P06-M01-T02  
PRD acceptance suite, TRD §§15–18, Schema §23, Security §§18–22  
Proposed work in e2e/, backend/test/, frontend/test/, documentation/TESTING.md.

**A.** Join AT, FT, BT and SEC-T IDs to the task ledger. Run the applicable checks on a reproducible candidate with fictional data. Include race schedules, dependency and secret checks, resource failure and retention inspections.

**B.** Exercise every documented refusal and recovery path. Inspect authorization boundaries, cache, database, service logs, memory counters, local storage and exports. Verify coverage of auth and realtime services separately.

**C.** Reproduce each finding only in an authorized fixture. Record severity, owner and a failing regression, fix and rerun the case and gate. Keep host-specific proof for G7.

**V-621  U I B D R   /   AT-14 AT-15 AT-21 FT-21 FT-25 BT-18 BT-20 SEC-T-23 SEC-T-31**  
Each applicable case has dated, build-specific evidence. Both service groups reach at least 80% line coverage. No Critical or High remains. Store a test manifest and redacted scan summary.

**Recovery**  
Block promotion on a failed control, inconclusive privacy result or missing required evidence. Rerun dependent tests after repair.

#### P06-M02-T02  Measure the two independent load profiles

Planned   /   After P06-M01-T02  
NFR-03–05, TD-08, TRD §15, Schema §23 LT-A and LT-B  
Proposed work in load/scenarios, load/metrics, test-only launcher.

**A.** Isolate fixtures and pre-stage 100 users. Verify limits at normal settings first. Inject only documented test overrides through a separate local runner inaccessible from a deployed process. Do not bypass authentication, roles, queue bounds or byte caps.

**B.** Run A and B in separate 30-minute windows with text, activity and requested transfers at the specified cadence. Reset the process and fixtures between profiles after measuring cleanup.

**C.** Record hardware, build, overrides, transport, latency distribution, unique delivery counts, memory and six-minute drain. Keep raw private payloads out of metrics. Retest the unmodified limit configuration after both runs.

**V-622  L I   /   AT-16 FT-26 FT-27 LT-A LT-B BT-13 BT-17 SEC-T-20 SEC-T-33**  
Each run independently meets the performance table. A missing receipt, duplicate, crash, p95 at or above 500 ms or retained attachment bytes at six minutes fails that run. Save both datasets.

**Recovery**  
Stop overload, preserve counters, fix the bottleneck and repeat affected profiles. Never extrapolate local results to a host.

#### P06-M02-T03  Freeze the local candidate and evidence

Planned   /   After P06-M02-T01, P06-M02-T02  
NFR-01–09, TRD §18, Security §§19–21  
Proposed work in documentation/TESTING.md, documentation/LIMITATIONS.md, release evidence manifest.

**A.** Tie each result to its commit and environment. Compare dependencies, artifact hashes, coverage, memory, accessibility, isolation and privacy reports. Remove raw private evidence.

**B.** Document honest limitations, unsupported device combinations and all unavailable host checks. Identify the exact changes that invalidate earlier test runs.

**C.** Recheck scope against all MVP requirements, sign off the local test record only when criteria are met and hand the unchanged artifact to release review.

**V-623  R   /   AT-16 AT-17 AT-24 BT-18 SEC-T-31**  
Every required local row has an observed outcome, both profiles have independent reports and no gate is waived. External checks remain distinctly blocked.

**Recovery**  
Reopen the responsible task for any unproven local result and invalidate stale candidate evidence.

<a id="section-p07"></a>

## P07  Release readiness and operational handoff

Local handoff may finish independently. G7 and publication remain conditional on a selected target, complete evidence and separate owner authority.

### P07-M01  Local release dossier

#### P07-M01-T01  Reproduce the build and hand off the repository

Planned   /   After P06-M02-T03  
PRD delivery and definition of done, TRD §17, TD-07, Security §§16–17  
Proposed work in README.md, documentation/{SETUP_GUIDE,API,TESTING,LIMITATIONS}.md, CI manifest.

**A.** Review a clean checkout on a second environment. Rebuild from the pinned lockfile. Check advisories, licences, install scripts, secret hygiene and CI permissions again. Keep Docker and external deployment optional.

**B.** Document beginner setup, database options and indexes, local mail, phone HTTPS, the 13/17/12 contract catalogue, test commands, operational failure paths and limitations. Record the immutable artifact identity and previous compatible revision.

**C.** Perform a no-Docker rehearsal using only the guide. Include troubleshooting without credentials. A fresh change requires rerunning affected suites and re-freezing the build.

**V-711  R I   /   AT-24 FT-31 SEC-T-21 SEC-T-28 SEC-T-29**  
Clean checkout, reproducible artifact inventory and working local reset mail documented by an independent rehearsal. No secrets or generated personal data tracked.

**Recovery**  
Revert inconsistent guide and build inputs together, then repeat from a new checkout.

#### P07-M01-T02  Rehearse recovery and incident response

Planned   /   After P06-M02-T03  
NFR-06, SD-08, Schema §19, Security §§6, 17, 20  
Proposed work in documentation/operations, test/restore, services/health, backend/src/index.js.

**A.** Exercise MongoDB loss, SMTP timeout, startup index failure, RAM loss and SIGTERM under synthetic traffic. Refuse new work, notify room closure where possible, close sockets and database within ten seconds.

**B.** Rehearse an access-restricted account-only backup in an isolated test database. Clear all sessions and reset tokens after restore. Verify no chat can return and a fresh login is required.

**C.** Walk containment, safe evidence capture, secret rotation, session invalidation, repair, regression and notification responsibilities. Distinguish graceful room closure from a crash recovered via resume.

**V-712  I R   /   AT-15 AT-20 FT-21 BT-20 SEC-T-31 SEC-T-38 SEC-T-39**  
Readiness fails safely on database loss, liveness stays minimal, restore excludes chat and stale credentials and shutdown meets the deadline. Save drill and recovery times.

**Recovery**  
Isolate failed restores, keep traffic closed and repeat with a clean test database.

### P07-M02  Conditional release controls

#### P07-M02-T01  Qualify the selected environment and close G7

Blocked by OD-01–03 and target authorization   /   After P07-M01-T01, P07-M01-T02  
OD-01–03, NFR-02–05, TD-07, Security §§15–17 and 21 G7  
Proposed work in Proposed host checklist, release manifest and owner decision record.

**A.** Only after environment selection and authorization, inspect the single-process host, TLS, fixed proxy hops, WSS and polling, no-cache and no-disk upload path, restricted MongoDB, mail reachability, least privilege and monitoring.

**B.** Recheck build and lockfile. Rerun all acceptance and security suites against the release build. Obtain authorized target-environment performance evidence before a target capacity claim. Record provider restrictions and residual risk acceptance.

**C.** Verify restore procedure, previous artifact and service compatibility. Collect G7 evidence and owner sign-off separately from permission to publish. Never treat local readiness as production clearance.

**V-721  R I B D L   /   AT-16 AT-20 AT-21 SEC-T-30 SEC-T-38 SEC-T-39 SEC-T-41**  
Every G7 control and all release-build results have evidence, host limitations are recorded, and no Critical or High remains. Without the target or approvals the gate stays open.

**Recovery**  
Hold release. Resolve the gap or qualify an approved alternative and rerun G7.

#### P07-M02-T02  Authorize a manual release and rehearse rollback

Blocked by G7 and explicit owner approval   /   After P07-M02-T01  
TD-07, TRD §17.4, SEC-DEP-05, SEC-OPS-01–05  
Proposed work in Conditional operator runbook, manual workflow and smoke-test log.

**A.** Require explicit owner approval for the exact candidate and destination. The owner’s manual start records that approval. No automatic promotion. Use a quiet window and communicate room loss on restart.

**B.** After a separately authorized release, smoke-test safe health, headers, login, approved pair chat, polling, transfer, media cleanup, lock, exit and reset using authorized fixtures. Repeat required core checks.

**C.** On a failed smoke check or disclosure, contain first, stop traffic and restore the reviewed compatible artifact and matching worker. Recheck health and privacy before reopening. Do not restore private conversations.

**V-722  R I B   /   AT-03 AT-04 AT-11 AT-14 AT-15 AT-20 SEC-T-23 SEC-T-30 SEC-T-41**  
Record approver, immutable version, time, environment, smoke outcomes, monitoring and rollback decision. No target change occurs during planning.

**Recovery**  
If no safe build exists keep service unavailable. Rotate exposed material, invalidate sessions and repeat the affected gate before a new approval.

<a id="section-04"></a>

## 04  Security gates and release evidence

Use the exact prerequisites and test lists from Security §21. Every gate is Planned. Require the listed controls, observed successful results with evidence and no open Critical or High issue before passing it. A shared test runs on the surface available at that gate and repeats as features land. Control-specific tests in §22 add coverage even where the shorter gate list omits one.

### G1  Foundation and environment setup

| Exit owner | P01-M03-T01 |
| --- | --- |
| Prerequisite controls | SEC-FE-02, SEC-FE-03, SEC-API-01, SEC-API-02, SEC-API-06, SEC-API-07, SEC-VAL-01, SEC-VAL-02, SEC-CFG-01, SEC-CFG-02, SEC-CFG-03, SEC-CFG-04, SEC-CFG-05, SEC-DEP-01, SEC-DEP-02, SEC-DEP-03, SEC-DEP-04 |
| Tests required | SEC-T-15, SEC-T-16, SEC-T-21, SEC-T-23, SEC-T-28, SEC-T-29, SEC-T-30, SEC-T-35 |
| Required evidence | CI run showing lint, audit and secret scan, startup validation and header tests, lockfile floors. |
| If a check fails | Restore deny-by-default headers and clean secrets or dependencies. Repeat the clean bootstrap. |

### G2  Database and authentication

| Exit owner | P02-M03-T03 |
| --- | --- |
| Prerequisite controls | SEC-FE-04, SEC-FE-07, SEC-API-04, SEC-API-08, SEC-API-09, SEC-DB-01, SEC-DB-02, SEC-DB-03, SEC-DB-04, SEC-DB-05, SEC-DB-06, SEC-DB-07, SEC-AUTH-01, SEC-AUTH-02, SEC-AUTH-03, SEC-AUTH-04, SEC-AUTH-05, SEC-AUTH-06, SEC-AUTH-07, SEC-AUTH-08, SEC-SES-01, SEC-SES-02, SEC-SES-03, SEC-SES-04, SEC-SES-05, SEC-SES-08, SEC-PWA-02, SEC-VAL-03, SEC-AVL-04 |
| Tests required | SEC-T-01, SEC-T-02, SEC-T-03, SEC-T-04, SEC-T-05, SEC-T-06, SEC-T-07, SEC-T-13, SEC-T-14, SEC-T-31, SEC-T-33, SEC-T-34, SEC-T-36 |
| Required evidence | Auth, reset, session, CSRF and injection test output, index listing, role review. |
| If a check fails | Block identity use. Correct indexes, comparisons, revocation or transport decisions. Replay concurrent schedules. |

### G3  Rooms and WebSocket connections

| Exit owner | P03-M02-T03 |
| --- | --- |
| Prerequisite controls | SEC-SES-07, SEC-RT-01, SEC-RT-02, SEC-RT-03, SEC-RT-04, SEC-RT-05, SEC-RT-06, SEC-ROOM-01, SEC-ROOM-02, SEC-ROOM-03, SEC-ROOM-04, SEC-ROOM-05, SEC-ROOM-06, SEC-ROOM-07, SEC-ROOM-08, SEC-ROOM-09, SEC-AVL-01 |
| Tests required | SEC-T-06, SEC-T-08, SEC-T-09, SEC-T-10, SEC-T-11, SEC-T-12, SEC-T-20, SEC-T-32, SEC-T-34, SEC-T-40 |
| Required evidence | Isolation, owner, join-limit, race and recovery test output. |
| If a check fails | Stop room work. Repair the session or membership guard and repeat isolation and race checks. |

### G4  Messaging and expiration

| Exit owner | P03-M03-T04 |
| --- | --- |
| Prerequisite controls | SEC-FE-01, SEC-FE-05, SEC-FE-06, SEC-SES-06, SEC-MSG-01, SEC-MSG-02, SEC-MSG-03, SEC-MSG-04, SEC-MSG-08, SEC-PWA-03, SEC-PWA-04, SEC-PWA-05, SEC-OPS-04 |
| Tests required | SEC-T-07, SEC-T-08, SEC-T-15, SEC-T-20, SEC-T-22, SEC-T-23, SEC-T-24, SEC-T-26 |
| Required evidence | Lock, retention, dedupe, Quick Exit and marker-scan output. |
| If a check fails | Stop replay or disclosure. Repair retention and clearance paths, repeat the marker scan. |

### G5  Media and PDF export

| Exit owner | P04-M02-T03 |
| --- | --- |
| Prerequisite controls | SEC-FE-08, SEC-MSG-05, SEC-MSG-06, SEC-MSG-07, SEC-MSG-09, SEC-MSG-10, SEC-AVL-02 |
| Tests required | SEC-T-08, SEC-T-17, SEC-T-18, SEC-T-19, SEC-T-27, SEC-T-37 |
| Required evidence | Boundary-file, parser, access and export test output, memory returns to baseline. |
| If a check fails | Suspend affected transfers or generation. Reconcile reservations and permissions, then repeat on target devices. |

### G6  PWA and frontend integration

| Exit owner | P06-M01-T02 |
| --- | --- |
| Prerequisite controls | SEC-PWA-01, SEC-PWA-06 |
| Tests required | SEC-T-15, SEC-T-24, SEC-T-25, SEC-T-35 |
| Required evidence | Cache and storage inspection, two-tab and update tests, device notes. |
| If a check fails | Remove unsafe cache behavior, restore a compatible shell and repeat upgrade, replacement and offline tests. |

### G7  Final testing and deployment

| Exit owner | P07-M02-T01 |
| --- | --- |
| Prerequisite controls | SEC-API-03, SEC-API-05, SEC-API-10, SEC-DB-08, SEC-AVL-03, SEC-DEP-05, SEC-OPS-01, SEC-OPS-02, SEC-OPS-03, SEC-OPS-05 |
| Tests required | SEC-T-14, SEC-T-20, SEC-T-21, SEC-T-23, SEC-T-28, SEC-T-29, SEC-T-30, SEC-T-31, SEC-T-33, SEC-T-38, SEC-T-39, SEC-T-41 |
| Required evidence | All tests rerun on the release build, load results with hardware, deployment checklist, residual-risk sign-off by the project owner. |
| If a check fails | Withhold release. Correct operational and dependency issues, rerun the candidate suites and obtain renewed sign-off. |

### Tests that cross capability gates

Record each run under its own gate and task. A check on a fixture cannot close a later gate for the integrated journey. Keep outstanding assertions visible until the relevant feature exists.

| Source case | First required evidence | Repeat on integrated surfaces |
| --- | --- | --- |
| SEC-T-15 | G1, V-131. Render synthetic untrusted strings in the shell and inspect sinks and CSP. No execution. | V-333 and V-422. Repeat with alias, text, restored content and the PDF view. |
| SEC-T-23 | G1, V-131. Send unique markers through success and failure paths. Inspect logs and temporary files. | G4, V-334. Inspect every store. Repeat with uploads at G5 and all flows at V-621. |
| SEC-T-31 | G2, V-233. Interrupt mail, database and process during login, unlock and reset. Require safe refusal or neutral mail response. | Repeat with live sends and restart at V-334. Rehearse shutdown and recovery under V-712. |
| SEC-T-24 | G4, V-334. Inspect browser stores and Back after every exit, with only permitted bounded recovery. | Repeat after object URL creation at G5 and worker installation at G6 under V-612. |

### Verification by severity

| Severity | Meaning | Release rule |
| --- | --- | --- |
| Critical | Account takeover, content disclosure across users, code execution | Blocks all releases, fix immediately |
| High | Authorization or privacy control fails, easy outage | Blocks release |
| Medium | Limited impact or hard preconditions | Fix or record owner, reason and review date |
| Low | Hardening | Track |

Evidence starts empty. Keep local and approved-target reports distinct. For any failure record control ID, severity, reproducible safe fixture, expected and actual behavior and root cause. Add a test that exposes the old failure, repair the responsible layer and rerun it and every affected gate. Mark blocked evidence explicitly.

### Device, language and accessibility matrix

| Surface | Planned exercise and acceptance | Execution |
| --- | --- | --- |
| Browser support | Latest two major Chrome, Edge, Firefox and Safari versions. Record actual versions at execution. Include real Android and iOS, installed and browser modes. Exercise S1–S16 with keyboard and touch. Document any unsupported combinations. | V-612, AT-17 |
| Sizes and zoom | 320×640, 360 and 420 px phones, 834×1000 tablet, 1280×800 desktop and 740×360 landscape. Exercise 639/640 and 959/960, safe areas, virtual keyboard, 200% zoom and 400% reflow. No clipped actions or page-level sideways scroll. | V-512, FT-23 |
| Reading and focus | Use NVDA, TalkBack and VoiceOver. Labels, toggles, errors, logical order, dialog focus return and restrained live announcements. No private announcement when locked. Text pairs ≥4.5:1 and focus/control contrast ≥3:1. Status has words or icons as well as color. | V-521, AT-17 |
| Urgent exits | Try Esc with and without IME composition, touch through dialogs and full-screen video, lock, offline, Back and replacement. Record OS interception as a limitation if observed. Timing exceptions never remove the warning requirement. | V-224, FT-20 |
| Cross-device media | Record MP4/AAC and WebM/Opus when available. Try playback in both directions across iOS and Android, denial and lock mid-recording. Document unsupported pairs with clear fallback. No transcoding. | V-421, FT-17 |
| Unicode and export | Count code points in shared validators and composer, not bytes or graphemes. Check mixed scripts at message and password boundaries. Inspect line breaks, Hindi shaping, emoji, temporary view cleanup and the saved PDF. | V-422, AT-25 |

### Capacity experiment and stopping conditions

Run only in a dedicated local or expressly authorized test environment. Use an isolated test harness against the production build. Pre-provision fictional users, report genuine simulated activity and stagger starts. Keep test-only limiter injection outside deployed entry points. Record all overrides. Prove the production process rejects test-only configuration. Recheck real limits separately under BT-07, BT-17 and SEC-T-20.

| Scenario | Population | Traffic over 30 minutes | Owner |
| --- | --- | --- | --- |
| LT-A | 100 in 50 rooms of 2 | 1 text per user per 10 s, one 1 MB file per room per minute: 18,000 texts, 1,500 uploads, 1,500 downloads | P06-M02-T02<br>AT-16 FT-26 |
| LT-B | 100 in 10 rooms of 10 | Same rates, all other members download: 18,000 texts, 162,000 deliveries, 300 uploads, 2,700 downloads | P06-M02-T02<br>AT-16 FT-27 |

In each run every user sends one text per 10 s. Send a roughly 1 MB file per room per minute and request every eligible download. Expect 18,000 text deliveries in A and 162,000 in B. Correlate synthetic sender, message and intended recipient, distinguish retries from duplicates and measure first send-to-receive with a common runner clock. Record p95 per run, plus missing and duplicate counts independently.

| TRD §15 metric | Acceptance on each run |
| --- | --- |
| Concurrency | 100 concurrent users, a design target until the load tests pass |
| Connections | Refuse sockets above 300 |
| Latency | 95th percentile text send-to-receive under 500 ms on a stable network |
| Payloads | 16 KB JSON and socket messages, uploads 10 MB plus multipart overhead |
| Memory | 256 MB attachment budget by default, process below 1.5 GB on a 2 GB production server, lower budget on smaller hosts |
| Cleanup | Expired items removed within 5 seconds of their deadline |
| Availability | Best effort, one server, restarts close rooms, free hosting may sleep, no uptime promise |
| Accessibility | WCAG 2.2 AA as the aim, no serious automated violations |
| Maintainability | Dependency rules in 3.B, lint in CI, at least 80% line coverage for auth and real-time services |

Report process memory, reserved and held bytes separately through steady state and a six-minute drain. Refuse new admissions under global pressure. Require no crash, no lost or duplicate text and zero held attachment bytes by the end of drain. Classify a harness bottleneck or missing measurement as inconclusive. Repeat on the actual target with permission before any capacity statement.

<a id="section-05"></a>

## 05  Product and technical traceability

Each row binds an approved ID to an accountable task and a verification case. Use the task’s V check as well as the listed source tests. The two deferred messages and TR-16 have scope-review evidence only. Priority comes from PRD v1.4. Acceptance below is a target, never an observed outcome.

### Rooms and roles

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| ROOM-01<br>Must | A user creates a room with an alias and becomes its owner. Capacity starts at 2. | New room shows 1 of 2 members and the owner badge. | P03-M01-T01<br>AT-03 |
| ROOM-02<br>Must | The server generates a random four-word Secret Phrase from a list of about 7,772 words. It is shown to the owner once, a new owner or a refreshed page needs regeneration to see a phrase. | Phrase has four words, it cannot be fetched again later. | P03-M01-T01<br>AT-03 |
| ROOM-03<br>Should | The owner can regenerate the phrase. Current members stay, pending requests are cancelled. | The old phrase fails immediately. | P03-M02-T01<br>AT-06 |
| ROOM-04<br>Must | Joining needs the phrase and an alias. Case, extra spaces and hyphen separators are ignored. No public room list exists. | Equivalent spellings match, a wrong phrase gets one generic error. | P03-M01-T02<br>AT-03 |
| ROOM-05<br>Must | A correct phrase creates a join request. The owner sees an Accept/Reject card inside the chat. | No message or member list reaches the requester before acceptance. | P03-M01-T03<br>AT-03 |
| ROOM-06<br>Must | A request expires after 2 minutes. The requester can cancel, logout, Quick Exit and password reset also cancel it. One pending request per user and 5 per room. A non-blocking warning appears on the waiting screen 30 seconds before expiry, it never resets or extends the timer. | Expired or cancelled cards disappear and cannot be accepted. A 6th request for a room is refused with REQUEST_LIMIT and a retry message. | P03-M01-T02<br>AT-23 |
| ROOM-07<br>Must | Capacity is checked again at acceptance. A full room rejects new requests. | Simultaneous joins never exceed capacity. | P03-M01-T03<br>AT-05 |
| ROOM-08<br>Must | Only the owner can switch between private (2) and party (10), by button or by /party-mode and /private-mode. Commands are not sent as messages. | A member’s attempt is refused by the server. | P03-M02-T01<br>AT-06 |
| ROOM-09<br>Must | Private mode is rejected while the room has more than 2 members, including temporarily disconnected ones. | Capacity stays 10 and the owner sees why. | P03-M02-T01<br>AT-06 |
| ROOM-10<br>Must | The owner can remove a member. A removed user cannot request again in that room. | The member loses access at once and local chat is cleared. | P03-M02-T01<br>AT-06 |
| ROOM-11<br>Must | Members can see participant aliases and connection state, never emails. Aliases are 2–24 characters and unique in the room. Unsafe invisible or override characters and unpaired (lone) surrogates are rejected, valid Indic and emoji joiners and valid emoji tag sequences are kept. | Non-members get no participant data, duplicate alias is refused, unsafe characters are rejected by the server. | P03-M01-T01<br>AT-04 |
| ROOM-12<br>Must | Leave Room removes the member and clears that member’s local chat. | Later room events are not received. | P03-M02-T02<br>AT-09 |
| ROOM-13<br>Must | If the owner leaves, ownership passes to the longest-standing member who is connected and unlocked (active), or otherwise to the longest-standing remaining member. The owner may also transfer it manually. | All members see the new owner, exactly one owner exists. | P03-M02-T02<br>AT-06 |
| ROOM-14<br>Should | The owner can close the room. | All members return to the lobby and room data is removed. | P03-M02-T01<br>AT-06 |
| ROOM-15<br>Must | A disconnected or locked member keeps the seat for 15 minutes. After that the member is removed, with ownership transfer if needed. An empty room is destroyed. | A test clock confirms removal and cleanup. | P03-M02-T02<br>AT-07 |
| ROOM-16<br>Must | A user belongs to one room at a time. Only one tab is active, the newest takes over. | The older tab shows “Opened elsewhere” and receives nothing more. | P03-M01-T01<br>AT-04 |
| ROOM-17<br>Must | A join request survives refresh, disconnection and lock until decided, cancelled or expired. After authenticated unlock the app asks the server for its status: PENDING restores waiting, ACCEPTED enters the room if membership is still valid, REJECTED, EXPIRED or CANCELLED is explained and returns to the lobby. A missing record (restart or purge) is explained. While pending, the user cannot create a room or send a second request. Final results are kept in server memory for at most 15 minutes, without chat content or the phrase. While pending, Cancel and Logout stay available, as do manual Lock and Quick Exit on the waiting screen. A request locked this way recovers after unlock with its original expiry. | No room information is shown while locked. No duplicate request results from refresh, retry or double tap. Each state is reproduced in AT-23. | P03-M01-T03<br>AT-23 |

### Identity and security

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| AUTH-01<br>Must | Register with a valid, unique email and a password of at least 15 characters (Unicode code points) and at most 72 bytes in UTF-8. Passwords are not trimmed or truncated, and common passwords are refused using a local blocklist. The same password rules apply to reset. No email verification. | Invalid or duplicate input creates no account, the form states which password rule failed. | P02-M01-T02<br>AT-01 |
| AUTH-02<br>Must | Passwords are hashed with bcrypt, cost 12. | No plain password appears in database or logs. | P02-M01-T02<br>AT-01 |
| AUTH-03<br>Must | Login creates a server-side session with an HttpOnly, SameSite=Lax cookie, also Secure on every HTTPS deployment (plain-HTTP localhost development is the only exception). Maximum life is 12 hours. | Scripts cannot read the cookie, expired sessions are refused. | P02-M02-T01<br>AT-01 |
| AUTH-04<br>Must | REST calls and Socket.IO connections require a valid session. State-changing requests also pass Origin and CSRF checks. Socket.IO upgrade and polling requests are Origin-checked as set out in TRD 3.D. | Anonymous, forged or cross-origin requests are refused. | P02-M03-T02<br>AT-21 |
| AUTH-05<br>Must | Logout leaves the room, revokes the session, disconnects sockets and clears local chat. | Reusing the old cookie fails. | P02-M02-T04<br>AT-01 |
| AUTH-06<br>Must | Forgot password always shows the same response. A random reset link works once for 30 minutes, only its hash is stored. Email is sent through provider-independent SMTP, development uses a local test-mail service. | Used or expired links fail, unknown emails look identical. | P02-M03-T01<br>AT-02 |
| AUTH-07<br>Must | A successful reset revokes every session for the account. | Other devices must log in again. | P02-M03-T01<br>AT-02 |
| AUTH-08<br>Must | After 2 minutes without touch, pointer, key or scroll activity, the app removes chat from the screen. The server locks the session when the last accepted activity report is more than 120 seconds old, which can be up to about 15 seconds after the client hides the chat. Recording or playing media counts as activity. A non-blocking warning appears 20 seconds before the idle lock, the warning itself never resets or extends the timer. | While locked, no chat content is sent and actions are refused. | P02-M02-T03<br>AT-10 |
| AUTH-09<br>Must | Unlock needs the account password. A manual Lock button is also provided, including on the waiting screen. | Refresh or back navigation cannot bypass the lock. | P02-M02-T03<br>AT-10 |
| AUTH-10<br>Must | Idle time is rechecked when the app returns from the background. | Returning after more than 2 minutes shows the lock first. | P02-M02-T03<br>AT-18 |
| AUTH-11<br>Must | Quick Exit (visible button on the lobby, waiting, Settings, chat and lock screens, Esc on keyboards) hides content, stops the microphone, clears local chat, ends the session and replaces the page with Wikipedia. On the waiting screen it also cancels the pending request. It does not wait for the network. | Works by touch and keyboard, Back does not restore the chat view. | P02-M02-T04<br>AT-11 |
| AUTH-12<br>Must | If Quick Exit happens offline, the app finishes logout before showing anything on next open. A response saying the session is already invalid counts as finished. | No authenticated screen appears after an offline exit. | P02-M02-T04<br>AT-11 |
| AUTH-13<br>Must | Rate limits: login and unlock 5 failures per 15 minutes, phrase attempts 5 per 10 minutes per user and, counted separately, 20 per 10 minutes per IP, registration 5 per hour per IP, reset 3 per hour per email. Account-wide login throttle: after 10 failed logins for one email within 15 minutes, counted across all IP addresses, further attempts are delayed 1, 2, 4 … seconds, capped at 30 seconds, there is no permanent lockout. Configurable defaults, to be tuned by measurement: socket handshakes 30 per minute per IP, room actions 30 per minute per user, receipt and download acknowledgements (combined) 1,000 per minute per user, bcrypt 4 operations running and 20 waiting. | The next attempt returns a retry delay (phrase attempts: RATE_LIMITED with retryAfter). Throttled logins are delayed, never permanently locked. Work beyond the configured limits is refused safely. | P02-M02-T02<br>AT-21 |

### Messaging

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| MSG-01<br>Must | Members send text of up to 2,000 characters (Unicode code points) in real time, shown with alias and time. Own bubbles are pink on the right, others blue on the left. | Only current room members receive it, markup shows as plain text. | P03-M03-T01<br>AT-25 |
| MSG-02<br>Must | Each message has a client-generated UUID and a server sequence number. | Retrying the same ID never creates a second bubble. | P03-M03-T01<br>AT-08 |
| MSG-03<br>Must | Status is Sending, Sent, Delivered, Not delivered to all, or Not delivered. Delivered when all recipients acknowledge. Sent while any acknowledgement is pending. Once all are resolved: Not delivered to all if some acknowledged and some were dropped, Not delivered if none acknowledged and all were dropped. A rejected or timed-out send is Not delivered. A recipient who leaves or is removed before acknowledging is marked Not delivered, their pending copy is removed, and other recipients keep their own states. | Each state can be reproduced in tests. | P03-M03-T01<br>AT-07 |
| MSG-04<br>Must | The app shows Connecting, Connected or Offline and retries with increasing delays. Failed sends offer Retry. | Offline sends are not reported as Sent. | P03-M03-T02<br>AT-07 |
| MSG-05<br>Must | For a disconnected or locked member, pending messages stay in RAM for at most 5 minutes and 50 messages per recipient. The oldest are dropped first. | Returning members receive retained messages in order, the 51st pushes out the 1st. | P03-M03-T02<br>AT-07 |
| MSG-06<br>Must | Attachment memory is capped: 20 MB of undownloaded files per recipient and 256 MB server-wide (configurable downward for small hosts). | A full server budget refuses new uploads and creates no message. Exceeding a recipient’s cap expires that recipient’s oldest undownloaded file. Text keeps working. | P04-M01-T03<br>AT-19 |
| MSG-07<br>Must | Dropped or expired messages are disclosed. | Sender sees Not delivered to all or Not delivered (MSG-03), recipient sees “Some messages were missed”. | P03-M03-T02<br>AT-07 |
| MSG-08<br>Must | New members see only messages sent after they joined. | Acceptance sends no earlier content. | P03-M03-T01<br>AT-03 |
| MSG-09<br>Must | On returning to the foreground, the app reconnects and requests pending messages. | Messages arrive once, without a manual refresh. | P03-M03-T02<br>AT-07 |
| MSG-10<br>Must | Text survives refresh through sessionStorage, limited to the latest 200 messages or about 1 MB. Media is not stored. | After refresh, text returns and media shows “Not kept after refresh”. | P03-M03-T03<br>AT-09 |
| MSG-11<br>Must | Local chat is cleared on logout, leave, Quick Exit, removal, room closure or room loss. | sessionStorage holds no message after each action. | P03-M03-T03<br>AT-09 |
| MSG-12<br>Should | Search filters the messages currently held by this browser. | No search term is sent to the server. | P03-M03-T03<br>AT-22 |
| MSG-13<br>Deferred | Typing indicator for room members (Release 1.1). | Clears within 5 seconds of inactivity. | P01-M01-T01<br>V-111 scope only |
| MSG-14<br>Deferred | Reply with a short preview of the original (Release 1.1). | A missing original shows “Message unavailable”. | P01-M01-T01<br>V-111 scope only |

### Media and export

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| MED-01<br>Must | Members attach one image or video at a time, preview it, then send or cancel. | Cancel uploads nothing. | P04-M01-T02<br>AT-12 |
| MED-02<br>Must | The server checks membership, size and file signature before sharing. The application holds files in memory and never writes them to disk. | Renamed or oversized files are rejected and not delivered. | P04-M01-T01<br>AT-12 |
| MED-03<br>Must | Upload shows progress, cancel and retry. | An interrupted upload creates no message. | P04-M01-T02<br>AT-12 |
| MED-04<br>Must | Only intended recipients can download a file, with no-store caching. | Others are refused, no media appears in Cache Storage. | P04-M01-T03<br>AT-19 |
| MED-05<br>Should | Images are re-encoded in the browser to remove location and other metadata. | A test photo arrives without GPS data. Video metadata is not removed, and the app says so. | P04-M01-T02<br>AT-12 |
| MED-06<br>Must | Voice notes support start, stop, preview, cancel and send. Recording stops at 2 minutes. | The microphone turns off on stop, cancel, lock, leave and Quick Exit. | P04-M02-T01<br>AT-12 |
| MED-07<br>Must | Voice notes play in the chat on supported browsers, using a common format where possible. | Playback is checked on real Chrome for Android and Safari for iOS devices, where a format cannot play, a clear message is shown. | P04-M02-T01<br>AT-12 |
| MED-08<br>Must | Received images and videos start blurred. Tap, click or keyboard reveals and hides them, pointer devices may also hover. | Each new item starts blurred. | P04-M01-T03<br>AT-19 |
| MED-09<br>Must | Temporary media references are released after removal, leave, lock or exit. | Repeated send and receive tests show no steady memory growth. | P04-M01-T03<br>AT-19 |
| MED-10<br>Must | Any member can export after reading a warning that the PDF is a persistent, user-controlled copy and that the export notice cannot be guaranteed. | Nothing is created without confirmation. Export is disabled while this browser holds no messages. | P04-M02-T02<br>AT-13 |
| MED-11<br>Must | The unmodified app sends a room notice naming who started an export before generating the file. Export is unavailable offline. A modified client can bypass this notification, so export detection is not guaranteed. | Connected members see the notice, others receive it within pending limits. The export dialog and privacy notice state the bypass limitation. | P04-M02-T02<br>AT-13 |
| MED-12<br>Must | Unrevealed media is excluded by default and replaced by a placeholder. The user may explicitly include downloaded images. Undownloaded images, video and voice are always placeholders. | Default PDF contains no unrevealed image. | P04-M02-T02<br>AT-13 |
| MED-13<br>Must | jsPDF and html2canvas render a separate export view to Journal_Memory.pdf. | Pages do not cut bubbles in normal cases, emoji and Hindi text are readable. | P04-M02-T02<br>AT-13 |
| MED-14<br>Must | Attachments download only when the recipient asks (Download, or Play for voice). Download status is separate from message delivery. Temporary files expire 5 minutes after sending. | No file bytes transfer before the tap. An expired file shows that the sender must send it again. | P04-M01-T03<br>AT-19 |

### Interface and PWA

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| UI-01<br>Must | Day theme uses cream #FFF5E1, lavender #E0BBE4 and soft pink and blue bubbles. Midnight uses navy #0f172a, indigo header and glass-style bubbles. A sun/moon button switches them. | Change is immediate and remembered, text contrast passes in both. | P05-M01-T02<br>AT-22 |
| UI-02<br>Should | The lobby shows a random quote from a local list. It is not presented as AI. | Works without an external service. | P03-M01-T01<br>AT-22 |
| UI-03<br>Should | A message with exactly one listed emoji triggers: ❤️ 😘 hearts, 😡 😒 shake, 😭 💔 grey rain, ✨ 😂 sparkles. | Effects end within 3 seconds and never block input, restored messages do not replay them. | P04-M02-T03<br>AT-22 |
| UI-04<br>Must | Effects can be turned off and respect the reduced-motion setting. No rapid flashing. | Reduced motion shows a still decoration only. | P04-M02-T03<br>AT-22 |
| UI-05<br>Must | Mobile-first layout for widths from 320 px to desktop. | No sideways page scroll, composer stays visible with the keyboard open. | P05-M01-T02<br>AT-17 |
| UI-06<br>Must | Touch targets are at least 44 by 44 px. New messages do not pull a user away from older text. | A “New messages” button appears when scrolled up. | P05-M01-T02<br>AT-17 |
| UI-07<br>Must | Aim for WCAG 2.2 AA: labels, keyboard focus, contrast, screen-reader announcements. Documented exception to WCAG 2.2.1 (Timing Adjustable): the 2-minute idle lock and 2-minute join request are security timeouts that cannot be turned off or extended, users are warned (AUTH-08, ROOM-06). | Core journeys work by keyboard, no serious automated accessibility errors. | P05-M02-T01<br>AT-17 |
| UI-08<br>Must | Every screen has clear loading, empty and error states. | Each state is checked in UI tests. | P05-M01-T01<br>AT-22 |
| UI-09<br>Must | Manifest name is “My Journal”, display is standalone, with local flower or book icons. | Installable on supported browsers, iOS users get Add to Home Screen help. | P06-M01-T01<br>AT-17 |
| UI-10<br>Must | The service worker caches only static app files. | API, media, socket traffic and messages are never cached. | P06-M01-T01<br>AT-14 |
| UI-11<br>Must | Offline, the app shows an explanation and retry. An already open chat stays visible with an Offline label until locked. | A fresh offline launch shows no chat content. | P06-M01-T01<br>AT-22 |
| UI-12<br>Should | A new app version is offered without reloading an active chat unexpectedly. | The user chooses when to refresh. | P06-M01-T01<br>AT-22 |

### Nonfunctional targets

| PRD | Required behavior | Acceptance condition | Task and test |
| --- | --- | --- | --- |
| NFR-01<br>Must | No chat content, media, phrases, passwords or tokens in MongoDB (except allowed hashes), logs, analytics or offline caches. | Searches for unique test strings find nothing. | P06-M02-T01<br>AT-14 |
| NFR-02<br>Must | Every internet-facing deployment uses HTTPS and WSS only, with restricted origins and security headers including a Content Security Policy. Plain HTTP is allowed only for localhost development. | HTTP redirects, unknown origins are refused. | P07-M02-T01<br>AT-21 |
| NFR-03<br>Must | Design target of 100 concurrent users on one server process. It is not a capacity promise for any free tier. | Planned, not yet run. Test A: 50 two-person rooms (100 users). Test B: 10 ten-person rooms (100 users). Each runs separately for 30 minutes without crash or lost or duplicate text. | P06-M02-T02<br>AT-16 |
| NFR-04<br>Should | Text delivery under that load is fast on a stable network. | 95th percentile send-to-receive under 500 ms in each of tests A and B. | P06-M02-T02<br>AT-16 |
| NFR-05<br>Must | Memory is bounded, including uploads in progress. | A media stress test stays within the configured budget and returns near baseline after expiry. | P04-M01-T01<br>AT-16 |
| NFR-06<br>Must | Restarting the server removes rooms and pending content. | Users see “This page has closed”, local chat clears, and they return to the lobby. | P07-M01-T02<br>AT-15 |
| NFR-07<br>Must | Support the latest two major versions of Chrome, Edge, Firefox and Safari, including Android and iOS. | The core test list passes and gaps are documented. | P06-M01-T02<br>AT-17 |
| NFR-08<br>Must | Privacy notice states what is stored, when it is cleared, and that the server can technically read messages. | Visible at registration and in Settings, no zero-trace or E2EE claim. | P05-M01-T01<br>AT-14 |
| NFR-09<br>Must | Development and testing need no paid hosting, domain, SMTP provider or paid service. Docker is optional. Paid choices stay open until you approve them. | A new developer runs and tests the app with Node.js, npm, a free database option and local test mail, without Docker (AT-24). | P01-M01-T02<br>AT-24 |

### Technical requirements and decisions

| TRD §20.1 | Required result | PRD link | Owner and checks |
| --- | --- | --- | --- |
| TR-01 | Registration and password hashing | AUTH-01, AUTH-02 | P02-M01-T02<br>AT-01, 02 |
| TR-02 | Sessions, CSRF, socket authentication, HTTPS | AUTH-03, AUTH-04, AUTH-05, NFR-02 | P02-M02-T01<br>AT-01, 02, 04, 21 |
| TR-03 | SMTP password reset | AUTH-06, AUTH-07 | P02-M03-T01<br>AT-02, 20 |
| TR-04 | Server idle lock and unlock | AUTH-08, AUTH-09, AUTH-10 | P02-M02-T03<br>AT-02, 10, 18, 23 |
| TR-05 | Quick Exit | AUTH-11, AUTH-12 | P02-M02-T04<br>AT-11 |
| TR-06 | Rate limiting | AUTH-13 | P02-M02-T02<br>AT-21 |
| TR-07 | Room creation and phrase | ROOM-01, ROOM-02, ROOM-03, ROOM-04 | P03-M01-T01<br>AT-03 |
| TR-08 | Join approval and capacity | ROOM-05, ROOM-06, ROOM-07 | P03-M01-T03<br>AT-03, 05, 23 |
| TR-09 | Owner controls | ROOM-08, ROOM-09, ROOM-10, ROOM-14 | P03-M02-T01<br>AT-06 |
| TR-10 | Ownership and seats | ROOM-13, ROOM-15 | P03-M02-T02<br>AT-06, 07 |
| TR-11 | Participants, leave, single socket | ROOM-11, ROOM-12, ROOM-16 | P03-M01-T01<br>AT-03, 04, 06 |
| TR-12 | Text, IDs, status | MSG-01, MSG-02, MSG-03, MSG-04 | P03-M03-T01<br>AT-08, 25 |
| TR-13 | Bounded queues and history rules | MSG-05, MSG-06, MSG-07, MSG-08 | P03-M03-T02<br>AT-07, 19 |
| TR-14 | Resume, recovery, clearing | MSG-09, MSG-10, MSG-11 | P03-M03-T03<br>AT-07, 09 |
| TR-15 | Local search | MSG-12 | P03-M03-T03<br>AT-22 |
| TR-16 | Typing and replies, deferred to 1.1 | MSG-13, MSG-14 | P01-M01-T01<br>V-111 scope only |
| TR-17 | Upload and validation | MED-01, MED-02, MED-03 | P04-M01-T01<br>AT-12 |
| TR-18 | On-request download and cleanup | MED-04, MED-09, MED-14 | P04-M01-T03<br>AT-04, 19 |
| TR-19 | Image metadata removal | MED-05 | P04-M01-T02<br>AT-12 |
| TR-20 | Voice notes | MED-06, MED-07 | P04-M02-T01<br>AT-12 |
| TR-21 | Blur and reveal | MED-08 | P04-M01-T03<br>AT-19 |
| TR-22 | PDF export | MED-10, MED-11, MED-12, MED-13 | P04-M02-T02<br>AT-13 |
| TR-23 | Themes, quote, effects | UI-01, UI-02, UI-03, UI-04 | P04-M02-T03<br>AT-22 |
| TR-24 | Responsive, accessible states | UI-05, UI-06, UI-07, UI-08 | P05-M01-T02<br>AT-10, 17, 23 |
| TR-25 | PWA and offline | UI-09, UI-10, UI-11, UI-12 | P06-M01-T01<br>AT-14, 17, 22 |
| TR-26 | No persistence and honest notice | NFR-01, NFR-08 | P06-M02-T01<br>AT-14 |
| TR-27 | Capacity, latency, memory | NFR-03, NFR-04, NFR-05 | P06-M02-T02<br>AT-16 |
| TR-28 | Restart and browser support | NFR-06, NFR-07 | P06-M01-T02<br>AT-15, 17 |
| TR-29 | Join request recovery | ROOM-17 | P03-M01-T03<br>AT-11, 23 |
| TR-30 | Free-first environments, optional Docker | NFR-09 | P01-M01-T02<br>AT-24 |

| TRD §1.4 | Decision to demonstrate | Owner and case |
| --- | --- | --- |
| TD-01 | The server locks a session after 2 minutes without genuine user activity. Background traffic does not count. Unlock needs the password. Warn 20 seconds before idle lock without extending it. | P02-M02-T03<br>V-223 |
| TD-02 | Attachments download only when the recipient asks. Message delivery and attachment download have separate statuses. Temporary media expires. | P04-M01-T03<br>V-413 |
| TD-03 | Development runs with Node.js and npm. Docker is optional. Free-tier demo and always-on production are separate, later options, no provider is chosen. | P01-M01-T02<br>V-112 |
| TD-04 | Provider-independent SMTP for real email, with a local test-mail service in development. | P02-M03-T01<br>V-231 |
| TD-05 | Voice notes use MP4/AAC or WebM, as the browser supports. | P04-M02-T01<br>V-421 |
| TD-06 | Vitest, Supertest, Playwright and Socket.IO load tests. | P01-M03-T01<br>V-131 |
| TD-07 | GitHub Actions CI. Any deployment is started manually, that manual start is the approval. Protected environment reviewers are optional where the GitHub plan allows. | P07-M01-T01<br>V-711 |
| TD-08 | Two separate 30-minute load tests of 100 users each: 50 rooms of 2, and 10 rooms of 10. Planned, not executed. | P06-M02-T02<br>V-622 |
| TD-09 | The PDF export notice cannot be guaranteed for modified clients. | P04-M02-T02<br>V-422 |
| TD-10 | Free-first: no paid hosting, domain, SMTP provider or service is mandatory for initial development. | P01-M01-T02<br>V-112 |
| TD-11 | Refresh, disconnection and manual or idle lock preserve the join request and original deadline. Recover server status after authenticated unlock. | P03-M01-T03<br>V-313 |
| TD-12 | Join results stay in RAM up to 15 minutes. A pending requester cannot send a second request or create a room, Cancel and Logout stay available. Waiting also offers Lock and Quick Exit. Only Quick Exit of these two cancels the request and ends the session. | P03-M01-T02<br>V-312 |
| TD-13 | A recipient who leaves before acknowledging is Not delivered and their pending copy is removed, other recipients are unaffected. | P03-M03-T01<br>V-331 |
| TD-14 | Disable PDF export when no messages are held locally or the browser is offline. | P04-M02-T02<br>V-422 |
| TD-15 | Phrase attempts, counted separately: 5 per 10 minutes per user and 20 per 10 minutes per IP, exceeding either returns RATE_LIMITED with retryAfter. | P03-M01-T02<br>V-312 |
| TD-16 | Video attachments: at most 10 MB and 30 seconds. The browser checks duration, the server enforces byte size and file/container checks, not duration. | P04-M01-T02<br>V-412 |
| TD-17 | Messages: at most 2,000 Unicode code points, validated the same way by frontend and backend. | P03-M03-T01<br>V-331 |

### Flow confirmations and primary routes

| Flow §1.2 | Demonstrate this behavior | Owner and case |
| --- | --- | --- |
| F-01 | Refresh, disconnect or manual or idle lock preserves the request and original expiry. Recover status or result after authentication and unlock. Keep results in RAM for up to 15 minutes (ROOM-17). | P03-M01-T03<br>V-313 |
| F-02 | Free and local first. Docker is optional. Free-tier demo and always-on production are separate, later options (section 13.3). | P01-M01-T02<br>V-112 |
| F-03 | Browser Back never leaves a room. Leave, close, removal, transfer and new phrase ask for confirmation. | P05-M01-T01<br>V-511 |
| F-04 | A rejected person may request again within rate limits. A removed person cannot rejoin that room. | P03-M02-T01<br>V-321 |
| F-05 | If a room closes while someone waits, they see “This page has closed” in the Lobby. | P03-M01-T03<br>V-313 |
| F-06 | The “Opened elsewhere” view only explains that reloading will use the diary in that tab. | P03-M01-T01<br>V-311 |
| F-07 | One pending request bars creation or another join. Keep Cancel, Lock, Log out and Quick Exit available. | P03-M01-T02<br>V-312 |
| F-08 | A recipient who leaves before acknowledging is Not delivered and their pending copy is removed. | P03-M03-T01<br>V-331 |
| F-09 | Disable export offline or if this browser holds no messages. | P04-M02-T02<br>V-422 |
| F-10 | Phrase attempts, counted separately: 5 per 10 minutes per user and 20 per 10 minutes per IP. | P03-M01-T02<br>V-312 |
| F-11 | Video attachments: at most 10 MB and 30 seconds. Duration is checked by the browser only. | P04-M01-T02<br>V-412 |
| F-12 | Messages: at most 2,000 Unicode code points in frontend and backend. | P03-M03-T01<br>V-331 |

| TRD §5 route | Screen | Guard | Task and case |
| --- | --- | --- | --- |
| /login, /register, /forgot | Account forms | Logged out | P02-M02-T02<br>V-222 |
| /reset#token=… | New password | Public, token read from the fragment, then removed from the address | P02-M03-T01<br>V-231 |
| /lobby | Today’s Affirmations, create, join, waiting status | Unlocked session without a room | P03-M01-T01<br>V-311 |
| /chat | Dear Diary… | Unlocked member | P03-M03-T01<br>V-331 |
| /settings | Theme, effects, privacy | Unlocked session | P05-M01-T01<br>V-511 |

<a id="section-06"></a>

## 06  Storage, invariants and lifecycles

The Schema governs field and index detail. Compare each create, read, update, expiry and deletion against these checks. A row with several fields applies to every named field. Reject unexpected attributes. Keep transport views separate from internal models and test every authorization boundary.

| Schema §3 entity | Store and access | Lifecycle, survives restart | Task and case |
| --- | --- | --- | --- |
| User | users. _id. Auth service. | Register / operator maintenance. Until deleted. yes. | P02-M01-T01<br>V-211 |
| Session | sessions. SHA-256 of session ID. Session service. | Login / logout, reset, expiry. 12 h. yes. | P02-M02-T01<br>V-221 |
| PasswordResetToken | passwordresettokens. _id, unique tokenHash. Reset service. | Forgot / new request, TTL. 30 min. yes. | P02-M03-T01<br>V-231 |
| Room | rooms Map. roomId. Members (view), owner (manage). | Create / close, empty. Until ended. no. | P03-M01-T01<br>V-311 |
| Phrase index | phrases Map. phraseHash. Room manager only. | Create, regenerate / replace, close. With room. no. | P03-M01-T01<br>V-311 |
| Member | room.members. userId. Own room. | Create, accept / leave, removal, seat expiry. 15 min after away. no. | P03-M02-T02<br>V-322 |
| JoinRequest | room.requests. requestId. Owner. | Valid request / any final result. 2 min. no. | P03-M01-T02<br>V-312 |
| JoinStatus | joinStatus Map. userId. Requester only. | With request / ack, new request, logout. 15 min after result. no. | P03-M01-T03<br>V-313 |
| Message | room.messages. messageId. Sender and intended recipients. | message:send / record expiry. Text 5 min max. no. | P03-M03-T01<br>V-331 |
| DeliveryStatus | message.recipients. userId. Server. aggregate to sender. | Send / with message. 10 min. no. | P03-M03-T01<br>V-331 |
| PendingMessageQueue | member.queue. Server. | Send / receipt, drop. 50 items, 5 min. no. | P03-M03-T02<br>V-332 |
| Media and reservation | mediaStore. mediaId. Uploader, intended recipients. | Upload admitted / downloaded, expiry. 2 or 5 min. no. | P04-M01-T01<br>V-411 |
| DuplicateMessageRecord | message record without text. Server. | Send / purge. 10 min. no. | P03-M03-T01<br>V-331 |
| ExportNotice | room.notices. Members. | export:start / age, count. 5 min, max 10. no. | P04-M02-T02<br>V-422 |
| RateLimitRecord | limiter memory. scoped key. Server. | First hit / window end. Window. no. | P02-M01-T02<br>V-212 |
| Session gate | RAM Map. sessionHash. Server. | Handshake, request / revoke, expiry. With session. no. | P02-M02-T01<br>V-221 |
| Socket registry | RAM Map. userId. Server. | Connect / disconnect, replace. Connection. no. | P02-M03-T02<br>V-232 |

### Durable fields and constraints

#### User

| Field | Type and default | Constraint and mutability | Owner and test |
| --- | --- | --- | --- |
| _id | ObjectId. auto. | Primary key. Mutable — No. Internal. | P02-M01-T01<br>BT-02 |
| email | String. required. | Trim, lower case, valid, max 254, unique. Mutable — No. Personal. | P02-M01-T01<br>BT-02 |
| passwordHash | String. required. | bcrypt cost 12 output. select false. Mutable — Yes (reset). Secret. | P02-M01-T01<br>BT-02 |
| createdAt | Date. auto. | Timestamp. Mutable — No. Internal. | P02-M01-T01<br>BT-02 |
| updatedAt | Date. auto. | Timestamp. Mutable — Auto. Internal. | P02-M01-T01<br>BT-02 |

Access — authService reads and writes; resetService updates passwordHash only

Serialization — Return { id, email } only

Lifecycle — No expiry; no self-service deletion (manual operator maintenance)

#### Session

| Field | Type and default | Constraint and mutability | Owner and test |
| --- | --- | --- | --- |
| _id | String. required. | 64 hex: SHA-256 of 32 random bytes. Mutable — No. Secret lookup. | P02-M02-T01<br>BT-03 |
| userId | ObjectId, ref User. required. | Existing user. Mutable — No. Internal. | P02-M02-T01<br>BT-03 |
| createdAt | Date. now. | Timestamp. Mutable — No. Internal. | P02-M02-T01<br>BT-03 |
| lastActivityAt | Date. now. | Server receipt time of accepted activity. Mutable — Yes. Internal. | P02-M02-T01<br>BT-03 |
| lockedAt | Date or null. null. | Set on manual or idle lock. cleared by unlock. Mutable — Yes. Internal. | P02-M02-T01<br>BT-03 |
| expiresAt | Date. required. | createdAt + 12 h. never extended. Mutable — No. Internal. | P02-M02-T01<br>BT-03 |

Validity — Exists, now < expiresAt; unlocked means lockedAt null and now - lastActivityAt <= 120 s

CSRF — Derived, not stored: HMAC(SESSION_SECRET, raw session ID)

Access and serialization — sessionService only; document is never returned

Lifecycle — Deleted on logout and reset; TTL cleanup is delayed, so expiry is checked in code

#### PasswordResetToken

| Field | Type and default | Constraint and mutability | Owner and test |
| --- | --- | --- | --- |
| _id | ObjectId. auto. | Primary key. Mutable — No. Internal. | P02-M03-T01<br>BT-05 |
| userId | ObjectId, ref User. required. | Existing user. Mutable — No. Internal. | P02-M03-T01<br>BT-05 |
| tokenHash | String. required. | 64 hex SHA-256 of 32-byte token. unique. Mutable — No. Secret lookup. | P02-M03-T01<br>BT-05 |
| createdAt | Date. now. | Timestamp. Mutable — No. Internal. | P02-M03-T01<br>BT-05 |
| expiresAt | Date. required. | createdAt + 30 min. Mutable — No. Internal. | P02-M03-T01<br>BT-05 |
| usedAt | Date or null. null. | Set once, atomically. Mutable — Once. Internal. | P02-M03-T01<br>BT-05 |

Consume — findOneAndUpdate({ tokenHash, usedAt: null, expiresAt: mongoose.trusted({ $gt: now }) }, { usedAt: now })

New request — Deletes the user’s older tokens first

Access and serialization — resetService only; never returned or logged

| Schema §5 relationship | Cardinality | Rule | Owner and test |
| --- | --- | --- | --- |
| User to Session | 1 to 0..n | Reset deletes all, logout deletes one, orphan sessions are refused | P02-M02-T01<br>BT-02 |
| User to PasswordResetToken | 1 to 0..n (one usable) | New request removes older tokens | P02-M03-T01<br>BT-02 |
| User deletion (manual) | - | Operator deletes sessions and tokens first, then the user | P02-M01-T01<br>BT-02 |

| Index entry in Schema §6 | Query | Check | Owner and test |
| --- | --- | --- | --- |
| users { email: 1 } unique | Login, register, forgot | Duplicate key error maps to EMAIL_IN_USE | P02-M01-T01<br>BT-02 SEC-T-39 |
| sessions _id | Session lookup | Built-in | P02-M01-T01<br>BT-02 SEC-T-39 |
| sessions { userId: 1 } | Revoke all on reset | - | P02-M01-T01<br>BT-02 SEC-T-39 |
| sessions { expiresAt: 1 } TTL | Cleanup | Delayed, code checks expiry | P02-M01-T01<br>BT-02 SEC-T-39 |
| reset { tokenHash: 1 } unique | Consume | Atomic update | P02-M01-T01<br>BT-02 SEC-T-39 |
| reset { userId: 1 } | Replace older tokens | - | P02-M01-T01<br>BT-02 SEC-T-39 |
| reset { expiresAt: 1 } TTL | Cleanup | Delayed | P02-M01-T01<br>BT-02 SEC-T-39 |

The seven index entries include the listed built-in session key. Preserve MongoDB’s automatic primary keys. Compare properties rather than inferring a seven-index total for the database. Use date-based expiry indexes, with independent application expiry checks even before TTL removal.

### RAM fields and bounded structures

| Schema §7 | Required field set and observation | Task and cases |
| --- | --- | --- |
| Top-level maps | rooms by roomId, phrases by phraseHash, userRoom by userId, joinStatus by userId, media by mediaId, mediaBytes. Check reverse indexes on every delete. | P03-M01-T01<br>BT-12 BT-13 |
| Socket and gate | sockets by userId gives socketId and sessionHash. sessionGate by sessionHash holds userId, lockedAt, lastActivityAt, expiresAt and revoked. Replace atomically and deny stale identities. | P02-M03-T02<br>BT-04 SEC-T-40 |
| Room | id UUID, phraseHash, ownerId, capacity 2 or 10, nextSeq from 1, members, requests, messages, banned, notices. Keep indexes consistent through close and empty room. | P03-M01-T01<br>BT-12 |
| Member | memberId UUID, userId, alias, aliasKey, joinedAt, state active/disconnected/locked, seatExpiresAt or null, socketId or null, queue of IDs, missedCount from 0. Verify actual hold time and restored order. | P03-M02-T02<br>BT-10 BT-12 |
| JoinRequest | requestId UUID, userId, alias, aliasKey, createdAt and expiresAt. Pending only. Match a single status record and enforce expiry even before sweep. | P03-M01-T02<br>BT-07 BT-08 |
| JoinStatus | requestId, userId, roomId, alias, status, reason or null, expiresAt, resolvedAt or null and purgeAt or null. Compare final deadline and status on reads. Reasons are owner, no_seat, alias_taken, requester, logout, new_phrase, room_closed and timeout. | P03-M01-T03<br>BT-09 |
| Message and dedupe | id UUID, seq, senderId, senderMemberId, alias, kind, text or null, mediaId or null, sentAt, expiresAt, purgeAt and recipients by userId. Validate pending, received and dropped states. Strip resolved content before dedupe expiry. | P03-M03-T01<br>BT-10 BT-11 |
| Media and reservation | id, roomId, ownerId, kind, mime, size, buffer or null, state, messageId or null, expiresAt and recipients by userId. Check available, downloaded or expired rights separately from receipt. Reconcile reservation totals exactly. | P04-M01-T01<br>BT-13 BT-14 |
| Notice | noticeId UUID, type export_started, alias, time and requestId. Dedupe requests and resumed notices. Cap by age and count. | P04-M02-T02<br>BT-15 |
| RateLimitRecord | key, consumed, resetAt. Build scope keys exclusively on the server. Expire by window and inspect independence. | P02-M01-T02<br>BT-17 |

Use server epoch milliseconds for RAM deadlines. Sweep at least every five seconds and reject expired items on access. Never await inside a room mutation. Verify the current gate, role, room, capacity, expiry and input again after any asynchronous operation, before the synchronous commit.

| Relationship | Cardinality | Integrity test | Task and case |
| --- | --- | --- | --- |
| Room to Member | 1 to 1..capacity | A room with no member is destroyed | P03-M01-T01<br>V-311 |
| Room to JoinRequest | 1 to 0..5 | Pending only | P03-M01-T02<br>V-312 |
| Room to Message and Media | 1 to 0..n | Destroyed with the room | P03-M02-T02<br>V-322 |
| User to active room | 0..1 | userRoom | P03-M01-T01<br>V-311 |
| Member to socket | 0..1 | Newest connection wins | P03-M01-T01<br>V-311 |
| Member to queue | 1 to 0..50 | IDs of unacknowledged messages | P03-M03-T02<br>V-332 |
| Message to recipients | 1 to 0..9 | Fixed at send time, late joiners are never added | P03-M03-T01<br>V-331 |

| Invariant | Required after every synchronous operation | Owner and test |
| --- | --- | --- |
| INV-01 | A user has at most one seat, and userRoom agrees with that room’s members | P03-M01-T01<br>BT-12 |
| INV-02 | A user has at most one active socket | P03-M01-T01<br>BT-06 |
| INV-03 | A user has at most one PENDING request and, while pending, no seat | P03-M01-T02<br>BT-07 |
| INV-04 | members.size &lt;= capacity (2 or 10), counting disconnected and locked members | P03-M01-T03<br>BT-08 |
| INV-05 | Every room has exactly one owner, who is a member | P03-M02-T02<br>BT-12 |
| INV-06 | aliasKey is unique within a room | P03-M01-T03<br>BT-01 |
| INV-07 | A queue holds a messageId exactly when that recipient is pending; length &lt;= 50 | P03-M03-T02<br>BT-10 |
| INV-08 | A banned user is never a member of, or pending for, that room | P03-M02-T01<br>BT-12 |
| INV-09 | Media is downloadable only by a listed recipient who is a current member with an unlocked session | P04-M01-T03<br>BT-14 |
| INV-10 | mediaBytes equals reserved plus held bytes and stays within budget | P04-M01-T01<br>BT-13 |
| INV-11 | Nothing protected is sent to a locked, expired or revoked session | P02-M02-T01<br>BT-04 |
| INV-12 | room.requests and PENDING joinStatus records agree | P03-M01-T03<br>BT-09 |

### Expiration and interruption

| Data | Lifetime and disposal | Logout / lock / leave / close, then restart | Owner and test |
| --- | --- | --- | --- |
| User | Until removed. Manual. | No effect. Restart — Kept | P02-M01-T01<br>BT-02 |
| Session | 12 h. Logout, reset. code check and TTL. | Deleted / locked / none / none. Restart — Kept | P02-M02-T01<br>BT-03 |
| Reset token | 30 min. Use or replace. code and TTL. | None. Restart — Kept | P02-M03-T01<br>BT-05 |
| Session gate | With session. Revoke, expiry. | Revoked / locked / kept / kept. Restart — Lost | P02-M02-T01<br>BT-04 |
| Room and phrase | While occupied. Close or empty. | Leave may destroy / kept / - / destroyed. Restart — Lost | P03-M01-T01<br>BT-12 |
| Member seat | 15 min away. Seat deadline. | Removed / locked / removed / removed. Restart — Lost | P03-M02-T02<br>BT-12 |
| Join request | 2 min. Decision. deadline. | Cancelled / kept / - / cancelled. Restart — Lost | P03-M01-T02<br>BT-08 |
| Join result | 15 min. Ack, new request. purgeAt. | Deleted / kept / kept / kept. Restart — Lost | P03-M01-T03<br>BT-09 |
| Message text | 5 min. All resolved. | Own copy dropped / kept / dropped / deleted. Restart — Lost | P03-M03-T02<br>BT-10 |
| Queue entry | 5 min, 50. Receipt or drop. | Dropped / kept / dropped / deleted. Restart — Lost | P03-M03-T02<br>BT-10 |
| Duplicate record | 10 min. purgeAt. | Kept / kept / kept / deleted. Restart — Lost | P03-M03-T01<br>BT-11 |
| Staged upload | 2 min. Send or expiry. | Released / discarded in flight / released / released. Restart — Lost | P04-M01-T01<br>BT-13 |
| Sent media | 5 min. Downloads, cap, expiry. | Rights removed / refused / rights removed / released. Restart — Lost | P04-M01-T03<br>BT-14 |
| Export notice | 5 min, 10. Age or count. | Kept / kept / kept / destroyed. Restart — Lost | P04-M02-T02<br>BT-15 |
| Rate counter | Window. Window end. | Kept. Restart — Lost | P02-M01-T02<br>BT-17 |

| Race or fault | Required observation | Invariant | Task and case |
| --- | --- | --- | --- |
| Simultaneous join requests | Synchronous block, sixth gets REQUEST_LIMIT | INV-03, 12 | P03-M01-T02<br>V-312 |
| Last-seat competition | First valid acceptance wins, other ROOM_FULL | INV-04 | P03-M01-T03<br>V-313 |
| Expiry versus acceptance | now &gt;= expiresAt is checked inside the accept block | INV-12 | P03-M01-T03<br>V-313 |
| Capacity reduced with pending requests | Reject those that no longer fit | INV-04 | P03-M02-T01<br>V-321 |
| Duplicate request or message | Return the first result | INV-03, 07 | P03-M03-T01<br>V-331 |
| Multiple tabs, stale sockets | Newest wins, old socket’s disconnect is ignored unless its ID is current | INV-02 | P03-M01-T01<br>V-311 |
| Owner disconnect or lock | Hold 15 minutes. On expiry apply §8.2 or destroy empty room. | INV-05 | P03-M02-T02<br>V-322 |
| Revocation or lock during activity | Gate marked synchronously before database write, every event and send checks it | INV-11 | P02-M02-T03<br>V-223 |
| Activity report races idle lock | Server refuses reports older than the deadline | INV-11 | P02-M02-T03<br>V-223 |
| Upload aborted or locked midway | finally-block releases reservation once | INV-10 | P04-M01-T01<br>V-411 |
| Login or unlock racing reset | Keep both deletions around the password update. After login inserts a session or unlock updates it, re-read passwordHash. If it differs from the hash checked, delete the session and return 401 without setting a cookie. | INV-11 | P02-M03-T01<br>V-231 |
| Database unavailable | No login or unlock, fail closed (SD-08), readiness 503 | INV-11 | P02-M02-T01<br>V-221 |
| SMTP failure | Neutral 202 already sent, log code | - | P02-M03-T01<br>V-231 |
| Network loss | Queue and seat rules, client resumes | INV-07 | P03-M03-T02<br>V-332 |
| Shutdown | Refuse new work, room:closed server_restart, close within 10 s | - | P07-M01-T02<br>V-712 |
| Crash or host sleep | All RAM lost, resume returns none, join status NONE | - | P07-M01-T02<br>V-712 |

### State transitions

Schema §12 refuses unlisted transitions. For each row test the guard, its invalid counterpart and the absence of unauthorized side effects. Keep UI attempts distinct from the final server result.

#### 12.1 User session

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | Active | Correct password and matching hash after insert | INVALID_CREDENTIALS | P02-M02-T03<br>V-223 |
| Active | Locked | Lock, or idle over 120 s | - | P02-M02-T03<br>V-223 |
| Locked | Active | Password verified, unexpired and hash unchanged after update | INVALID_CREDENTIALS | P02-M02-T03<br>V-223 |
| Active or Locked | Revoked | Logout, Quick Exit, reset or post-write hash mismatch | UNAUTHENTICATED afterwards | P02-M02-T03<br>V-223 |
| Active or Locked | Expired | 12 h | UNAUTHENTICATED | P02-M02-T03<br>V-223 |
| Locked | Locked | Protected call | SESSION_LOCKED | P02-M02-T03<br>V-223 |

#### 12.2 Room

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | Open | room:create | ALREADY_IN_ROOM | P03-M02-T01<br>V-321 |
| Open | Closed | Owner closes | FORBIDDEN for members | P03-M02-T01<br>V-321 |
| Open | Destroyed | Last seat ends | - | P03-M02-T01<br>V-321 |
| Open | Lost | Restart or shutdown | NOT_IN_ROOM, old phrase JOIN_FAILED | P03-M02-T01<br>V-321 |

#### 12.3 Membership

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | Active, disconnected or locked | Create or accept | ROOM_FULL | P03-M02-T02<br>V-322 |
| Active | Disconnected | Socket closes (not replaced) | - | P03-M02-T02<br>V-322 |
| Active or Disconnected | Locked | Session locks | - | P03-M02-T02<br>V-322 |
| Disconnected | Active | room:resume | - | P03-M02-T02<br>V-322 |
| Locked | Disconnected or Active | Unlock, then resume | SESSION_LOCKED | P03-M02-T02<br>V-322 |
| Any | Removed | Leave, logout, Quick Exit, reset, removal or 15-minute seat expiry | NOT_IN_ROOM | P03-M02-T02<br>V-322 |

#### 12.4 Join request

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | PENDING | Checks pass | See 13.2 | P03-M01-T03<br>V-313 |
| PENDING | ACCEPTED | Owner accepts before expiry | ROOM_FULL, ALIAS_TAKEN | P03-M01-T03<br>V-313 |
| PENDING | REJECTED | Owner rejects, no seat or alias | - | P03-M01-T03<br>V-313 |
| PENDING | EXPIRED | now &gt;= expiresAt | REQUEST_GONE | P03-M01-T03<br>V-313 |
| PENDING | CANCELLED | Requester, logout, Quick Exit, reset, new phrase or closure | REQUEST_GONE | P03-M01-T03<br>V-313 |
| Final | Purged | Ack, new request, logout, 15 min, restart | NONE | P03-M01-T03<br>V-313 |

#### 12.5 Message and per-recipient delivery

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| Sending (client) | Sent | Server ack | - | P03-M03-T01<br>V-331 |
| Sending | Not delivered | Rejected or timed out | - | P03-M03-T01<br>V-331 |
| pending | received | message:received | NOT_FOUND for others | P03-M03-T01<br>V-331 |
| pending | dropped | Leave, removal, 5 min, 51st message | Late receipt has no effect | P03-M03-T01<br>V-331 |
| Sent | Delivered | All received | - | P03-M03-T01<br>V-331 |
| Sent | Not delivered to all | All resolved, mixed | - | P03-M03-T01<br>V-331 |
| Sent | Not delivered | All dropped | - | P03-M03-T01<br>V-331 |

#### With no other member, a message stays Sent.

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | reserved | Upload admitted | MEDIA_BUSY | P04-M01-T03<br>V-413 |
| reserved | released | Abort, failed check, lock, lost membership | - | P04-M01-T03<br>V-413 |
| reserved | staged | Checks pass | 415 or 413 | P04-M01-T03<br>V-413 |
| staged | removed | Unsent for 2 min or uploader leaves | MEDIA_EXPIRED | P04-M01-T03<br>V-413 |
| staged | available | message:send | MEDIA_EXPIRED if not own or used | P04-M01-T03<br>V-413 |
| available | removed | No recipient still needs it | 410 | P04-M01-T03<br>V-413 |
| available | expired | 5 min after send, per recipient: 20 MB cap | 410 | P04-M01-T03<br>V-413 |

#### 

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| Connecting | Connected | Handshake accepted | connect_error | P03-M03-T02<br>V-332 |
| Connected | Resuming | room:resume | - | P03-M03-T02<br>V-332 |
| Resuming | In room | Seat valid | - | P03-M03-T02<br>V-332 |
| Resuming | Join status | No seat | - | P03-M03-T02<br>V-332 |
| Join status | Waiting or Lobby | PENDING, or final or NONE | - | P03-M03-T02<br>V-332 |
| Any connected | Offline | Network lost | Client does not emit | P03-M03-T02<br>V-332 |
| Offline | Connecting | Backoff or foreground | Locked session must unlock first | P03-M03-T02<br>V-332 |

#### 

| From | To | Guard or event | Invalid attempt | Task and case |
| --- | --- | --- | --- | --- |
| none | Issued | Forgot for a known email | Same 202 for unknown | P02-M03-T01<br>V-231 |
| Issued | Used | Valid reset and atomic §4.3 check | INVALID_TOKEN on reuse | P02-M03-T01<br>V-231 |
| Issued | Expired | 30 min | INVALID_TOKEN | P02-M03-T01<br>V-231 |
| Issued | Deleted | Newer request | INVALID_TOKEN | P02-M03-T01<br>V-231 |

### Join recovery results

| Server answer | Restoration under Schema §13.3 | Task and tests |
| --- | --- | --- |
| PENDING | Restore Waiting at original expiry. Warn without blocking at 30 s remaining. Never reset or extend the timer. | P03-M01-T03<br>BT-09 / FT-08 |
| ACCEPTED, membershipValid true | room:resume, open Chat | P03-M01-T03<br>BT-09 / FT-08 |
| ACCEPTED, membershipValid false | Explain access ended, Lobby | P03-M01-T03<br>BT-09 / FT-08 |
| REJECTED, EXPIRED, CANCELLED | Explain with reason, Lobby, room:join-ack | P03-M01-T03<br>BT-09 / FT-08 |
| NONE with local marker | Restart or purge: say unavailable, clear marker, Lobby | P03-M01-T03<br>BT-09 / FT-08 |
| NONE without marker | Normal Lobby | P03-M01-T03<br>BT-09 / FT-08 |

Under V-313.B exercise the status cap with only live requests. Preserve every active wait and respect the 1,000-record ceiling. If the general capacity refusal does not cover this condition, record the binding for contract review before introducing a wire response.

<a id="section-07"></a>

## 07  Transport, validation and failure contracts

Schema §§9–11 and 18 govern the wire. Validate both success and failure shapes against the strict shared definitions before UI integration. For every row, run an authorized request, an invalid input, the applicable wrong role or stale session, the boundary values and a duplicate or interrupted retry. Check the response, state mutation and lack of unauthorized side effects.

### Guard order and Origin

REST order is request ID, headers, method-specific Origin, cookie, rate limit, session, lock, CSRF, body and schema, controller, final error handling. Apply pre-body IP guards first and email-dependent checks once the bounded body has been validated, before costly work. Public POST uses JSON. Protected POST uses X-CSRF-Token. Compare the purpose-bound HMAC in constant time after checking length. No cross-origin CORS.

| Request class | Acceptable Origin | Refusal and evidence |
| --- | --- | --- |
| REST state change, WebSocket upgrade or polling POST | Exact APP_ORIGIN required. | Missing or wrong fails. Exercise SEC-T-06 and BT-06. |
| Same-origin REST GET | May omit Origin. Check any supplied value. | Wrong Origin fails even on health checks. Repeat for me and media. |
| Polling GET | Exact Origin, or absent only with Sec-Fetch-Site: same-origin. | Wrong supplied Origin always fails. Missing both fails. Keep session, lock and IP checks. |

Origin failures use ORIGIN_FORBIDDEN. REST error contains error.code and error.message with optional retryAfter and validation fields containing path and rule only. No raw values or internals. A client event succeeds with ok true and data or fails with ok false and error. Apply rate, session and lock, strict payload, membership or owner check and service in that order. Use a 10 s acknowledgement timeout. No offline emit buffering or Socket.IO state recovery.

### Validation catalogue

| Field | Accepted shape | Rejection | Task and case |
| --- | --- | --- | --- |
| email | String, trim, lower case, valid, max 254 | VALIDATION_ERROR | P02-M01-T02<br>V-212 |
| password (new) | Registration and reset require ≥15 Unicode code points (SD-10) and ≤72 UTF-8 bytes. Never trim or truncate. Reject common passwords via local blocklist. Identify the failed rule. | VALIDATION_ERROR | P02-M01-T02<br>V-212 |
| password (login, unlock) | 1 to 72 UTF-8 bytes | VALIDATION_ERROR | P02-M02-T02<br>V-222 |
| reset token | 43 base64url characters | INVALID_TOKEN | P02-M03-T01<br>V-231 |
| alias | Trim, require 2–24 Unicode code points and compare NFKC forms case-insensitively in the room. Reject controls, unsafe invisible characters, bidi overrides and isolates, and lone surrogates. Preserve valid Indic and emoji joiners and valid emoji tag sequences. Look-alike letters can still mislead. | VALIDATION_ERROR | P03-M01-T01<br>V-311 |
| phrase | Max 100 characters, NFKC, lower case, trim, spaces and hyphens as one separator, four words | VALIDATION_ERROR, unknown phrase JOIN_FAILED | P03-M01-T02<br>V-312 |
| requestId, memberId, messageId, mediaId | UUID | VALIDATION_ERROR | P01-M02-T01<br>V-121 |
| decision | accept or reject | VALIDATION_ERROR | P03-M01-T03<br>V-313 |
| capacity | 2 or 10 | VALIDATION_ERROR | P03-M02-T01<br>V-321 |
| text | 1 to 2,000 code points, not whitespace only, no unpaired surrogate, not /party-mode or /private-mode | VALIDATION_ERROR | P03-M03-T01<br>V-331 |
| seq, sentAt, status, senderId | Server-assigned, rejected as unknown fields | VALIDATION_ERROR | P01-M02-T01<br>V-121 |
| download path id | UUID | VALIDATION_ERROR | P04-M01-T03<br>V-413 |

Normalize phrases using NFKC, lowercase and trim. Split runs of whitespace and hyphens into exactly four words. For aliases preserve valid joiners and valid emoji tags in context. Test U+200B, U+200E, U+2060, overrides, isolates and lone surrogates as rejected cases. The 37 historical plain-JavaScript checks do not satisfy BT-01, BT-16 or SEC-T-34.

| Unicode fixture, Schema §9.3 | Expected code-point count or boundary |
| --- | --- |
| a repeated 2,000 then 2,001 times | accepted, then rejected |
| नमस्ते | 6 |
| 👨‍👩‍👧‍👦 | 7 |
| 🇮🇳 | 2 |
| 👍🏽 | 2 |
| ❤️ | 2 |

| Kind | Container | Maximum bytes | Duration |
| --- | --- | --- | --- |
| image | JPEG, PNG, WebP | 5,242,880 | - |
| video | MP4, WebM | 10,485,760 | 30 s, browser check only |
| voice | MP4 (AAC), WebM (Opus) | 5,242,880 | 120 s, browser check only |

V-411, V-412, V-413 and V-421 apply to these byte boundaries. Test exactly the maximum, one byte over, a wrong signature, unauthorized access and interrupted transfer. Browser duration checks do not attest to server-side codec, duration or audio-only validation.

### REST catalogue

| Schema §10 and task | Access, input and limit | Success, effect and retry | Error cases |
| --- | --- | --- | --- |
| API-01 POST /api/auth/register<br>P02-M01-T02<br>V-212 | Public. Origin. JSON. rest.register. 5 per hour per IP. | 201 {ok:true}. no session. Apply §9.1 new password checks. Hash with bcrypt cost 12 and insert user. A lost response followed by retry gives EMAIL_IN_USE. client offers login. | 409 EMAIL_IN_USE, 400 VALIDATION_ERROR, 403 ORIGIN_FORBIDDEN, 429 RATE_LIMITED |
| API-02 POST /api/auth/login<br>P02-M02-T02<br>V-222 | Public. Origin. JSON. rest.login. 5 failures per email/IP pair and 50 per IP in 15 minutes. After 10 failed logins per email in 15 minutes across all IPs, delay further attempts by 1, 2, 4 … seconds up to 30 seconds. No permanent lockout. | 200 {user:{id,email}, csrfToken, locked:false} and Set-Cookie. Dummy bcrypt compare for unknown email. Insert a fresh session. Re-read passwordHash before issuing the cookie and CSRF token. If changed since comparison, delete this session and return 401 without a cookie. Each success creates a session (SD-04). | 401 INVALID_CREDENTIALS, 400 VALIDATION_ERROR, 403 ORIGIN_FORBIDDEN, 429 RATE_LIMITED |
| API-03 POST /api/auth/logout<br>P02-M02-T04<br>V-224 | Protected. locked allowed. rest.empty or no body. 10 per min. | 204 and expired cookie. Mark gate revoked, remove seat, queue, media rights and pending request, transfer ownership, disconnect, delete session (SD-03). Quick Exit uses keepalive on all five screens. On Waiting cancel the request. Complete pending offline logout before showing anything on next open. Treat 401 as complete. | 401 UNAUTHENTICATED, 403 CSRF_INVALID or ORIGIN_FORBIDDEN, 429 |
| API-04 GET /api/auth/me<br>P02-M02-T01<br>V-221 | Session cookie. Locked allowed. Same-origin GET may omit Origin. none. 60 per min. | 200 {user, csrfToken, locked, lockAt}. Read only. never counts as activity. Safe to repeat. | 401 UNAUTHENTICATED, 403 ORIGIN_FORBIDDEN |
| API-05 POST /api/auth/activity<br>P02-M02-T03<br>V-223 | Protected. unlocked. {}. 12 per min per session (client sends at most every 10 s). | 200 {lockAt}. Set lastActivityAt to server time unless already idle beyond 120 s. Repeats only move the deadline forward. | 401, 403, 423 SESSION_LOCKED, 429 |
| API-06 POST /api/auth/lock<br>P02-M02-T03<br>V-223 | Protected. {}. 10 per min. | 204. Set lockedAt, mark seat locked, emit session:locked, disconnect sockets. Already locked returns 204. | 401, 403, 429 |
| API-07 POST /api/auth/unlock<br>P02-M02-T03<br>V-223 | Protected. locked allowed. rest.unlock. 5 failures per 15 min per session. | 200 {locked:false, lockAt}. Verify account password, clear lockedAt and reset lastActivityAt. Re-read passwordHash after the update. On mismatch delete session and return 401 without a cookie. Otherwise resume, then check join status if no seat. Unlocking an unlocked session with the right password succeeds. | 400, 401 INVALID_CREDENTIALS or UNAUTHENTICATED, 403, 429 |
| API-08 POST /api/auth/password/forgot<br>P02-M03-T01<br>V-231 | Public. Origin. JSON. rest.forgot. 3 per hour per email. 10 per hour per IP. | 202 {ok:true} for every email. Respond first. then delete older tokens, store hash, mail APP_ORIGIN/reset#token=…. A repeat cancels the earlier link. SMTP failure is logged as a code only. | 400 VALIDATION_ERROR, 403 ORIGIN_FORBIDDEN, 429 RATE_LIMITED |
| API-09 POST /api/auth/password/reset<br>P02-M03-T01<br>V-231 | Public. Origin. JSON. token in body. rest.reset. 5 per 15 min per IP. | 204. Validate new password (§9.1). Consume once using §4.3 trusted expiry. Revoke gates, delete all sessions, update passwordHash and delete sessions again. Disconnect sockets, remove the seat and cancel any pending request. Apply API-02 and API-07 rechecks. Token works once. a failure after consumption needs a new link. | 400 INVALID_TOKEN or VALIDATION_ERROR, 403, 429 |
| API-10 POST /api/media<br>P04-M01-T01<br>V-411 | Protected. unlocked member. multipart with Content-Length. part file and field kind. 10 per min. 2 concurrent. | 201 {mediaId, mime, size, expiresAt}. Check length and membership, reserve budget, stream to memory, check signature and size, recheck session and membership, stage. Not idempotent: retry uploads again. unused stage expires in 2 min. | 400, 401, 403, 409 NOT_IN_ROOM, 411 LENGTH_REQUIRED, 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 423, 429, 503 MEDIA_BUSY |
| API-11 GET /api/media/:id<br>P04-M01-T03<br>V-413 | Session cookie, unlocked intended recipient, no CSRF. Same-origin GET may omit Origin. path id (UUID). 30 per min. | 200 bytes. stored Content-Type, nosniff, no-store. Does not mark downloaded. client confirms with media:downloaded. Retry while available. | 400, 401, 403 ORIGIN_FORBIDDEN, 404 NOT_FOUND (outsider, sender, unknown), 410 MEDIA_EXPIRED, 423, 429 |
| API-12 GET /api/health<br>P01-M02-T02<br>V-122 | Public. none. 60 per min per IP. | 200 {status:‘ok’}. Process liveness only. Safe. | 403 ORIGIN_FORBIDDEN, 429 |
| API-13 GET /api/health/ready<br>P01-M02-T02<br>V-122 | Public. none. 60 per min per IP. | 200 {status:‘ok’}. Database ping. no details. Safe. | 403 ORIGIN_FORBIDDEN, 503 {status:‘unavailable’}, 429 |

Also test the common catalogue, including RATE_LIMITED on exhausted limits even if a route summary omits it. Database or service unavailability fails closed. Use the documented status-only shape for readiness. GET media never confirms the download. CSRF_INVALID permits one token refresh via me and one safe retry.

### Client-to-server catalogue

Schema §11.3. Each client action also permits VALIDATION_ERROR, RATE_LIMITED, UNAUTHENTICATED, SESSION_LOCKED, SERVICE_UNAVAILABLE or INTERNAL_ERROR as applicable. Sender identity is taken from socket.data.userId. Validate the result before showing success. Only the requesting owner may see the one-time phrase.

| Event and owner | Permission, input and ack | Mutation and repeat behavior | Specific errors |
| --- | --- | --- | --- |
| C-01 room:create<br>P03-M01-T01<br>V-311 | Unlocked user; no room, no pending request<br>create {alias} → {state: RoomState, phrase} | Generate four words with crypto.randomInt, check collision, store HMAC. creator is owner. capacity 2. After a lost ack call room:resume, then regenerate the phrase. | ALREADY_IN_ROOM, REQUEST_PENDING |
| C-02 room:join-request<br>P03-M01-T02<br>V-312 | Unlocked user; no room<br>joinRequest {phrase, alias} → {requestId, expiresAt} | Order in 13.2. creates PENDING request and status. notifies owner. Same room repeat returns the same requestId and expiry. another room gives REQUEST_PENDING. after timeout call room:join-status first. | JOIN_FAILED, ROOM_FULL, ALIAS_TAKEN, REQUEST_PENDING, REQUEST_LIMIT, ALREADY_IN_ROOM, RATE_LIMITED |
| C-03 room:join-cancel<br>P03-M01-T02<br>V-312 | Requester<br>requestRef {requestId} → {} | PENDING to CANCELLED (requester). owner gets room:join-cancelled. Repeat on a cancelled record succeeds. | REQUEST_GONE |
| C-04 room:join-status<br>P03-M01-T03<br>V-313 | Unlocked session; own record only<br>empty {} → {status or NONE, reason?, requestId?, alias?, expiresAt?, serverTime, membershipValid?} | Read only. applies expiry at read time. Safe to repeat. does not count as activity. | RATE_LIMITED (30/min) |
| C-05 room:join-ack<br>P03-M01-T03<br>V-313 | Owner of the result<br>requestRef {requestId} → {} | Deletes a final record only, never a pending one. Repeats harmless. | RATE_LIMITED (30/min) |
| C-06 room:join-decide<br>P03-M01-T03<br>V-313 | Room owner<br>decide {requestId, decision} → {status} | Only PENDING and unexpired. recheck owner, ban, capacity, alias. accept adds member (disconnected or locked if away). failed recheck sets REJECTED. Same decision repeated returns the recorded status. a different one REQUEST_GONE. | FORBIDDEN, REQUEST_GONE, ROOM_FULL, ALIAS_TAKEN |
| C-07 room:resume<br>P03-M03-T02<br>V-332 | Unlocked session<br>empty {} → {state: RoomState} or {state:‘none’} | Restore seat to active. resend pending messages in seq order, latest statuses and missed count. Safe to repeat. client ignores known message IDs. | - |
| C-08 room:set-capacity<br>P03-M02-T01<br>V-321 | Owner<br>capacity {capacity} → {capacity} | 2 refused while more than 2 members. requests that no longer fit become REJECTED (no_seat). Same value is harmless. | FORBIDDEN, PRIVATE_MODE_BLOCKED, NOT_IN_ROOM |
| C-09 room:remove-member<br>P03-M02-T01<br>V-321 | Owner; not self<br>memberRef {memberId} → {} | Remove seat, queue, rights. ban. room:closed (removed). Repeat returns NOT_FOUND. | FORBIDDEN, NOT_FOUND |
| C-10 room:transfer-owner<br>P03-M02-T01<br>V-321 | Owner<br>memberRef {memberId} → {} | Set ownerId. new owner receives pending requests in room:state. Former owner’s repeat is FORBIDDEN. | FORBIDDEN, NOT_FOUND |
| C-11 room:regenerate-phrase<br>P03-M02-T01<br>V-321 | Owner<br>empty {} → {phrase} | Replace hash. cancel pending requests (new_phrase). old phrase fails at once. Each call makes a new phrase. only the latest works. | FORBIDDEN |
| C-12 room:leave<br>P03-M02-T02<br>V-322 | Member<br>empty {} → {} | Remove seat, queue and rights. transfer or destroy. Client treats NOT_IN_ROOM as done. | NOT_IN_ROOM |
| C-13 room:close<br>P03-M02-T01<br>V-321 | Owner<br>empty {} → {} | Cancel requests (room_closed), notify, destroy all room data. Repeat returns NOT_IN_ROOM. | FORBIDDEN, NOT_IN_ROOM |
| C-14 message:send<br>P03-M03-T01<br>V-331 | Unlocked member<br>send {messageId, kind, text or mediaId} → {seq, sentAt, status:‘sent’} | Check duplicate first. mediaId must be own unused staged upload in this room with same kind. assign seq. queue each other member. Same (room, sender, messageId) within 10 min returns the first result. retry offered up to 5 min. | MEDIA_EXPIRED, NOT_IN_ROOM, VALIDATION_ERROR, RATE_LIMITED (5/s burst, 60/min) |
| C-15 message:received<br>P03-M03-T01<br>V-331 | Intended recipient<br>messageRef {messageId} → {} | pending to received. remove queue entry. update sender. a dropped state stays dropped. Repeats harmless. | NOT_FOUND |
| C-16 media:downloaded<br>P04-M01-T03<br>V-413 | Intended recipient<br>messageRef {messageId} → {} | available to downloaded. release bytes when none still available. Repeats harmless. | NOT_FOUND |
| C-17 export:start<br>P04-M02-T02<br>V-422 | Unlocked member<br>requestRef {requestId} → {} | Disable offline or empty. Warn of a permanent copy and bypassable notice. Store and emit named room:notice. Only after acknowledgement build a local PDF. The server cannot verify local content. Same requestId creates one notice. | NOT_IN_ROOM, RATE_LIMITED (1 per 30 s) |

### Server-to-client catalogue

Schema §§11.2–4. No transport acknowledgement is expected for server events. A device confirms content with C-15 and completed download with C-16. MemberView includes memberId, alias, state and isOwner. RoomState exposes roomId, capacity, own memberId as me, members and owner-only requestId, alias and expiresAt entries. A descriptor contains mediaId, mime, size and expiresAt.

| Event and owner | Payload | Recipients and trigger | Reconnect result |
| --- | --- | --- | --- |
| S-01 room:state<br>P03-M01-T01<br>V-311 | RoomState | Members. requests to owner. Membership, state, owner or capacity changes. | Full snapshot replaces client state |
| S-02 room:join-requested<br>P03-M01-T02<br>V-312 | {requestId, alias, expiresAt} | Owner. Request created. | Included in snapshot |
| S-03 room:join-cancelled<br>P03-M01-T02<br>V-312 | {requestId} | Owner. Cancelled or expired. | Absent from snapshot |
| S-04 room:join-result<br>P03-M01-T03<br>V-313 | {requestId, status, reason} | Requester. Final result. | Recover with C-04 |
| S-05 message:new<br>P03-M03-T01<br>V-331 | {messageId, seq, senderMemberId, alias, kind, text or descriptor, sentAt} | Unlocked recipients. Send or resume. | Resent until received or dropped |
| S-06 message:status<br>P03-M03-T01<br>V-331 | {messageId, status} | Sender. Aggregate changes. | Latest resent |
| S-07 media:status<br>P04-M01-T03<br>V-413 | {messageId, downloadedCount, recipientCount, expired} | Sender. Download or expiry. | Latest resent |
| S-08 messages:missed<br>P03-M03-T02<br>V-332 | {count} | Affected member. Resume with missedCount &gt; 0. | Sent once, then count resets |
| S-09 room:notice<br>P04-M02-T02<br>V-422 | {noticeId, type, alias, time} | Other members. Export start. | Retained notices resent, client de-duplicates |
| S-10 room:closed<br>P03-M02-T02<br>V-322 | {reason: closed, removed, server_restart, not_found, left} | Affected users. Room or seat ends. | Offline user learns via C-07 |
| S-11 session:locked<br>P02-M02-T03<br>V-223 | {} | That session’s sockets. Lock or idle. | Then disconnect |
| S-12 session:replaced<br>P03-M01-T01<br>V-311 | {} | Older socket. Newer connection. | Old tab does not reconnect |

Status on the wire is sent, delivered, not_delivered_to_all or not_delivered. Use the approved user-facing labels. S-01 replaces local room state after owner mutations. Check per-socket access immediately before each emission. Session end messages convey no room content.

### Error and recovery matrix

| Code and status | Cause | Retry and safe presentation | Task and test |
| --- | --- | --- | --- |
| VALIDATION_ERROR<br>400 | Schema or rule failure | After correction. Field error, same screen. | P01-M02-T01<br>BT-19 / V-121 |
| INVALID_TOKEN<br>400 | Reset token unusable | No. Link invalid. screen S4 to S3. | P02-M03-T01<br>BT-19 / V-231 |
| UNAUTHENTICATED<br>401 | Missing, revoked or expired session, including a revoked session after a password change | After login. Please log in. screen S1, clear chat. | P02-M02-T01<br>BT-19 / V-221 |
| INVALID_CREDENTIALS<br>401 | Wrong email or password | Limited. Generic error. S1 or S13. | P02-M02-T02<br>BT-19 / V-222 |
| ORIGIN_FORBIDDEN<br>403 | Required Origin absent or supplied Origin wrong (§§10, 11.1) | No. Generic error. | P01-M02-T02<br>BT-19 / V-122 |
| CSRF_INVALID<br>403 | CSRF missing or wrong | Once, after /me. Generic error. | P02-M02-T01<br>BT-19 / V-221 |
| FORBIDDEN<br>socket | Not owner, or self-removal | No. Only the owner can do this. S10. | P03-M02-T01<br>BT-19 / V-321 |
| NOT_FOUND<br>404 / socket | Unknown or not permitted | No. Not available. | P04-M01-T03<br>BT-19 / V-413 |
| EMAIL_IN_USE<br>409 | Duplicate registration | No. Email already in use. S2. | P02-M01-T02<br>BT-19 / V-212 |
| ALREADY_IN_ROOM<br>socket | Seat exists | After leave. Go to Chat. | P03-M01-T01<br>BT-19 / V-311 |
| NOT_IN_ROOM<br>409 / socket | No seat | No. Lobby, clear chat. | P03-M02-T02<br>BT-19 / V-322 |
| REQUEST_PENDING<br>socket | Own request pending | After cancel. Request already pending. S7. | P03-M01-T02<br>BT-19 / V-312 |
| REQUEST_LIMIT<br>socket | Room has 5 pending | Later. Try later. S5. | P03-M01-T02<br>BT-19 / V-312 |
| REQUEST_GONE<br>socket | Decided, expired or unknown | No. Card removed. S9. | P03-M01-T03<br>BT-19 / V-313 |
| JOIN_FAILED<br>socket | Unknown phrase or banned | Limited. Generic join error. S5. | P03-M01-T02<br>BT-19 / V-312 |
| ROOM_FULL<br>socket | No seat | Later. Room is full. | P03-M01-T03<br>BT-19 / V-313 |
| ALIAS_TAKEN<br>socket | Alias in use | With new alias. Alias taken. S5 or S9. | P03-M01-T03<br>BT-19 / V-313 |
| PRIVATE_MODE_BLOCKED<br>socket | More than 2 members | After members leave. Reason shown. S10. | P03-M02-T01<br>BT-19 / V-321 |
| SESSION_LOCKED<br>423 | Idle or manual lock | After unlock. Diary Locked. S13. | P02-M02-T03<br>BT-19 / V-223 |
| RATE_LIMITED<br>429 / socket | Limiter exhausted | After retryAfter. Retry delay. | P02-M01-T02<br>BT-19 / V-212 |
| LENGTH_REQUIRED<br>411 | No Content-Length | No. Upload failed. S11. | P04-M01-T01<br>BT-19 / V-411 |
| PAYLOAD_TOO_LARGE<br>413 | Over size limit | Smaller file. Size rule. S11. | P04-M01-T01<br>BT-19 / V-411 |
| UNSUPPORTED_MEDIA_TYPE<br>415 | Type or signature | Other file. Type rule. S11. | P04-M01-T01<br>BT-19 / V-411 |
| MEDIA_EXPIRED<br>410 / socket | File gone or unusable | Re-upload or ask sender. Attachment has expired. | P04-M01-T03<br>BT-19 / V-413 |
| MEDIA_BUSY<br>503 | Budget full | Later. Media is busy. text works. | P04-M01-T01<br>BT-19 / V-411 |
| SERVICE_UNAVAILABLE<br>503 | Database, shutdown, socket cap | Yes. Try again later. S15. | P02-M02-T01<br>BT-19 / V-221 |
| INTERNAL_ERROR<br>500 | Unexpected | Once. Plain error with retry. | P01-M02-T02<br>BT-19 / V-122 |

<a id="section-08"></a>

## 08  Screens, states and interactions

Apply UI/UX v1.1 and Flow §§3 and 18 to all user-facing work. Pair each screen contract with its navigation row, the screen states and the picker groups below. Exercise both themes and all relevant roles. A visual example cannot grant access or override a security rule. Use authenticated local fixtures to verify real outcomes.

### Screen contracts

| Screen and test | Access and components | Actions and boundary | State acceptance |
| --- | --- | --- | --- |
| S1 Unlock Your Journal (Login)<br>P02-M02-T02<br>FT-01 | Public, logged out. Email, password, “Open Diary”, register and reset links. | Submit. valid email up to 254 characters. password required. POST /api/auth/login with post-write hash check (§4), then session check. | Empty — Blank fields.<br>Loading — Button disabled with spinner.<br>Success — Route by membership and join status to Chat, Waiting or Lobby.<br>Error — One generic credential error, retry delay, or server unavailable. Password is cleared. |
| S2 Register<br>P02-M01-T02<br>FT-02 | Public, logged out. Email, password, confirm, privacy notice, create button. | Unique valid email and matching passwords. At least 15 Unicode code points, at most 72 UTF-8 bytes. Preserve spaces. Never truncate. Reject common passwords using a local blocklist. POST /api/auth/register. | Empty — Blank form.<br>Loading — Button disabled.<br>Success — Account created, user then logs in.<br>Error — Explain the failed rule (minimum, byte limit, common password or mismatch), duplicate email or retry delay. |
| S3 Forgot Password<br>P02-M03-T01<br>FT-30 | Public, logged out. Email, send button, back to Login. | Valid email format. POST /api/auth/password/forgot. | Empty — Blank field.<br>Loading — Sending indicator.<br>Success — Same neutral confirmation for every email.<br>Error — Format error, retry delay or connection error. |
| S4 Reset Password<br>P02-M03-T01<br>FT-03 | Public with a reset token. New password, confirm, save button. | Apply all S2 password rules, including confirmation. Read token from the address fragment and remove it. POST /api/auth/password/reset. | Empty — Blank fields.<br>Loading — Saving indicator.<br>Success — Password changed, all sessions end.<br>Error — Explain the failed password rule or invalid, used or expired link. After a tokenless reload reopen the link. |
| S5 Lobby: Today’s Affirmations<br>P03-M01-T01<br>FT-04 | Unlocked session without a room. Local quote, alias, Create room, phrase, Send join request, Settings, Log out, Quick Exit. | Trim alias, require 2–24 code points and compare NFKC forms case-insensitively within the room. Reject controls, unsafe invisible characters, bidi overrides and isolates, and lone surrogates. Preserve valid Indic and emoji joiners and valid emoji tag sequences. Look-alike letters can still mislead. Use a four-word phrase. room:create, room:join-request, room:resume, room:join-status. | Empty — No room: forms and quote.<br>Loading — Buttons disabled while waiting for acknowledgement.<br>Success — Room created or request pending.<br>Error — Already in room, request already pending, request limit, generic join failure, full room, alias taken, rate limit, “This page has closed”. |
| S6 Phrase Card (Chat panel)<br>P03-M01-T01<br>FT-04 | Room owner only. Four words, copy, regenerate, close card. | Copy. regenerate after confirmation. Phrase cannot be fetched again. Returned by room:create or room:regenerate-phrase. | Empty — Card closed: owner can create a new phrase.<br>Loading — Generating indicator.<br>Success — Phrase shown or copied.<br>Error — Copy failed: select text by hand. Regeneration failed: retry. |
| S7 Waiting for Approval<br>P03-M01-T03<br>FT-08 | Requester with a pending request. Status, two-minute countdown, warning with 30 s left, Cancel, Lock, Log out, Quick Exit. | Cancel returns to Lobby. Lock keeps expiry. Log out and Quick Exit cancel and end the session. Repeats are harmless. room:join-cancel, room:join-result, room:resume, room:join-status, room:join-ack. Lock, unlock and logout use the auth API. | Empty — Not applicable.<br>Loading — Restoring status after reload.<br>Success — After authenticated recovery open Chat only if membership is still valid.<br>Error — Rejected, expired, cancelled, access ended, record missing or room closed: Lobby with a message. Offline cancel: show that it was not sent and allow retry. |
| S8 Chat: Dear Diary...<br>P03-M03-T01<br>FT-12 | Unlocked member. Message list, composer, attach, mic, send, search, export, theme, room panel, Lock, Quick Exit, connection banner. | Nonblank text of 1–2,000 Unicode code points. Reject lone surrogates. Count each part of composite emoji on client and server. Show a counter near the limit. One image or video at a time. message:send, message:new, message:received, message:status, media API, room events. | Empty — Prompt to write the first note.<br>Loading — Restoring messages and reconnecting.<br>Success — Messages show Sent or Delivered.<br>Error — Not delivered, missed messages, offline, attachment errors. |
| S9 Join Request Card<br>P03-M01-T03<br>FT-05 | Room owner only, inside Chat. Requester alias, Accept, Reject, time left. | One decision per request. Server rechecks owner, expiry, ban, capacity and alias. room:join-requested, room:join-decide. | Empty — No card when no requests.<br>Loading — Buttons disabled while deciding.<br>Success — Member added or request rejected.<br>Error — Request gone, room full or ALIAS_TAKEN at acceptance. |
| S10 Room Panel<br>P03-M02-T01<br>FT-09 | All members. owner controls for owner only. Aliases and connection state, Leave. owner: capacity, remove, transfer, new phrase, close. | Confirm remove, transfer, phrase change, close and leave. room:set-capacity, remove-member, transfer-owner, regenerate-phrase, close, leave. room:state. | Empty — Only you are listed.<br>Loading — Control disabled while pending.<br>Success — All members see the update.<br>Error — Forbidden, member not found, private mode blocked. |
| S11 Media Preview and Recorder<br>P04-M01-T02<br>FT-15 | Unlocked member. Preview, progress, Send, Cancel, record and Stop. | Type, size and duration limits (sections 9 and 10). POST /api/media, then message:send. | Empty — Nothing selected.<br>Loading — Upload progress with cancel.<br>Success — Attachment appears in Chat.<br>Error — Rejected file, permission denied, upload failed, memory busy. |
| S12 Export Dialog<br>P04-M02-T02<br>FT-18 | Unlocked, connected member. Warn that a PDF is a permanent copy outside the app and the named room notice can be bypassed. “Include hidden media” starts off. Export and Cancel. | Disable offline or empty. Confirm explicitly. Limit to one export per 30 seconds. Send export:start only when eligible. Await acknowledgement of the named room notice before generating locally. | Empty — No messages held in this browser: Export is disabled.<br>Loading — Preparing PDF.<br>Success — Journal_Memory.pdf downloads.<br>Error — Offline, rate limit or generation failure. |
| S13 Diary Locked<br>P02-M02-T03<br>FT-19 | Locked session. Password, Unlock, Log out, Quick Exit. Protected content is removed. | Account password. Limit of 5 failures per 15 minutes per session. POST /api/auth/unlock with post-write hash check, then GET /api/auth/me. | Empty — Blank password.<br>Loading — Verifying.<br>Success — Previous valid place returns, including a waiting request or its result.<br>Error — Wrong password, retry delay or offline. A revoked session returns to Login. |
| S14 Settings and Privacy<br>P05-M01-T01<br>FT-23 | Unlocked session. Theme, effects, stored data, limitations, back, Quick Exit. | Toggle theme and effects or use Quick Exit. None for preferences (local storage). | Empty — Default day theme and effects.<br>Loading — Immediate.<br>Success — Preference remembered.<br>Error — Storage blocked: choice lasts for this visit only. |
| S15 Offline and Server Starting<br>P06-M01-T01<br>FT-22 | App shell loaded but no network or server not ready. Message and Retry. No protected content. | Retry. GET /api/health/ready and session check. | Empty — Not applicable.<br>Loading — “Starting your diary…”.<br>Success — Server ready: route by session.<br>Error — “You are offline” or “Server cannot be reached”. |
| S16 Opened Elsewhere<br>P03-M01-T01<br>FT-24 | Older tab after a newer one connects. Explanation that reloading uses the diary here. | Browser reload. session:replaced. | Empty — Chat view cleared.<br>Loading — Normal loading after reload.<br>Success — This tab becomes active.<br>Error — Offline: show S15. |

### Navigation and return behavior

| From and check | Trigger and next state | Protection and Back | Refresh |
| --- | --- | --- | --- |
| S1 Login<br>P02-M02-T02<br>V-222 | Success → S5, S7 or S8. Register → S2. Forgot → S3. | Public. Browser history. no protected content. | Blank form |
| S2 Register<br>P02-M01-T02<br>V-212 | Success or back → S1 | Public. S1. | Blank form |
| S3 Forgot<br>P02-M03-T01<br>V-231 | Send → neutral message, back → S1 | Public. S1. | Blank form |
| S4 Reset<br>P02-M03-T01<br>V-231 | Success → S1, invalid → S3 | Token. S1 or previous page. | Reopen email link |
| S5 Lobby<br>P03-M01-T01<br>V-311 | Create → S8 and S6, join → S7, settings → S14, logout → S1 / Quick Exit → Wikipedia | Protected. Route guard keeps valid screen. | Check session and room |
| S6 Phrase<br>P03-M01-T01<br>V-311 | Close → S8, regenerate → S6 | Owner. Closes card. stays in room. | Phrase not shown again |
| S7 Waiting<br>P03-M01-T03<br>V-313 | Accept → S8, end → S5, Lock or idle → S13, Log out → S1, Quick Exit → Wikipedia | Protected. Does not cancel. use Cancel. | Unlock if needed. Restore status or result with original expiry. |
| S8 Chat<br>P03-M03-T01<br>V-331 | Tools → S9–S12, S14. Leave → S5. Lock or idle → S13. Quick Exit → Wikipedia. | Member. Never leaves room. | Check access, resume and restore text |
| S9 Request card<br>P03-M01-T03<br>V-313 | Decide → S8 | Owner. Stays in Chat. | Card restored if pending |
| S10 Room panel<br>P03-M02-T01<br>V-321 | Close → S8, leave or close → S5 | Member. owner controls. Closes panel. | Return to Chat |
| S11 Media<br>P04-M01-T02<br>V-412 | Send or cancel → S8 | Member. Cancel preview. | Unsent file or recording lost |
| S12 Export<br>P04-M02-T02<br>V-422 | Export or cancel → S8 | Member. Close dialog. | Export not resumed |
| S13 Locked<br>P02-M02-T03<br>V-223 | Unlock → prior place, logout → S1, exit → Wikipedia | Locked session. Stays locked. | Stays locked |
| S14 Settings<br>P05-M01-T01<br>V-511 | Back → S5 or S8. Quick Exit → Wikipedia. | Protected. Previous valid screen. | Preferences remain |
| S15 Offline or starting<br>P06-M01-T01<br>V-611 | Retry → route by session | Public shell. no content. No protected content. | Check again |
| S16 Elsewhere<br>P03-M01-T01<br>V-311 | Reload → current valid screen | Inactive tab. No chat restored by Back. | Tab takes over |
| Any signed-in screen<br>P02-M02-T04<br>V-224 | Quick Exit or Esc outside IME composition → Wikipedia | Session ends. Cannot restore chat view. | Not applicable |

| End action | Room effect | Destination | Task and case |
| --- | --- | --- | --- |
| Member leaves | Seat, queue and file rights removed | Lobby | P03-M02-T02<br>V-322 |
| Owner leaves | Ownership transfers, or empty room is destroyed | Lobby | P03-M02-T02<br>V-322 |
| Owner closes | Room data removed for everyone | Lobby | P03-M02-T01<br>V-321 |
| Removed or seat expired | Membership ends | Lobby (on next connection) | P03-M02-T02<br>V-322 |
| Logout | Leave or cancel a pending join and revoke the session | Login | P02-M02-T04<br>V-224 |
| Quick Exit | Hide and clear now. Leave or cancel and revoke on logout. | Wikipedia | P02-M02-T04<br>V-224 |
| Waiting: cancel, logout or Quick Exit | Pending request cancelled | Lobby, Login or Wikipedia | P03-M01-T02<br>V-312 |

### Flow diagrams and observable outcomes

Use the numbered figures in Application Flow v1.3. Trace each branch in its source figure and check the visible state against the screen contract. For state diagrams, also try an invalid transition and verify that the original state remains protected.

| Flow figure | Acceptance condition | Task and path |
| --- | --- | --- |
| 1. Master application flow | Restore the correct public, locked, waiting or member route. | P05-M01-T01<br>FT-01 FT-08 FT-12 |
| 2. Login and Lobby wireframes | Match login and Lobby controls in both themes. | P05-M01-T02<br>FT-04 FT-23 |
| 3. Waiting and Lock wireframes | Keep time warnings readable without blocking the active control. | P05-M02-T01<br>FT-08 FT-19 |
| 4. Chat and Room panel wireframes | Preserve bubble spacing and owner-only actions at phone width. | P05-M01-T02<br>FT-09 FT-23 |
| 5. Export dialog wireframe | Show the warning before any notice or file creation. | P04-M02-T02<br>FT-18 |
| 6. Registration | Return a new account to login. Refuse an invalid password. | P02-M01-T02<br>FT-01 FT-02 |
| 7. Login and session verification | Route only a session that survives the fresh credential check. | P02-M02-T02<br>FT-01 FT-03 |
| 8. Password reset | Mail contains a single-use link. Expiry and reuse fail safely. | P02-M03-T01<br>FT-03 FT-30 |
| 9. Create a room and wait for members | Create a private room with an owner and a one-time phrase view. | P03-M01-T01<br>FT-04 |
| 10. Join request and owner approval | Only the owner may approve. Recheck capacity at decision time. | P03-M01-T03<br>FT-05 FT-07 |
| 11. Restoring a waiting request | Recover the original deadline or a terminal decision. | P03-M01-T03<br>FT-08 FT-28 |
| 12. Sending a text message | Create one sequence entry per accepted send despite retry. | P03-M03-T01<br>FT-12 FT-32 |
| 13. Owner controls inside Chat | Enforce ownership again at the server for every command. | P03-M02-T01<br>FT-09 FT-10 |
| 14. Ownership after disconnect or exit | Separate an absent owner from a departed owner and choose the correct successor. | P03-M02-T02<br>FT-11 FT-24 |
| 15. Image and video upload and download | Enforce limits before distribution and recheck access on download. | P04-M01-T03<br>FT-15 FT-16 |
| 16. Record, preview, send and play | Stop all tracks on cancel, interruption and completion. | P04-M02-T01<br>FT-17 |
| 17. PDF export | Generate only after notice acknowledgement and handle download failure. | P04-M02-T02<br>FT-18 |
| 18. Lock, unlock and Quick Exit | Lock preserves the place. Exit hides it immediately and ends the session. | P02-M02-T04<br>FT-19 FT-20 |
| 19. Reconnect and recovery | Restore eligible items only and explain loss or server restart. | P03-M03-T02<br>FT-13 FT-21 |
| 20. First visit, installation and offline start | Open an empty public shell on a cold offline start. | P06-M01-T01<br>FT-22 |
| 21. Leaving, closing, logout and Quick Exit | Check the distinct cleanup and destination for each exit action. | P03-M02-T02<br>FT-09 FT-20 FT-24 |
| 22. Authentication and session states | Reject expired sessions and keep a locked session locked on refresh. | P02-M02-T03<br>FT-01 FT-19 |
| 23. Room and membership states | Keep a held seat only until its deadline and remove stale authority. | P03-M02-T02<br>FT-09 FT-11 |
| 24. Join request states | Resolve each request once and honor the original timer. | P03-M01-T03<br>FT-06 FT-08 |
| 25. Message delivery states | Report delivery only for the required recipient evidence. | P03-M03-T01<br>FT-12 FT-13 |
| 26. Media upload and download states | Release staged and expired bytes. Do not count a failed download. | P04-M01-T03<br>FT-15 FT-16 |
| 27. Reconnect and offline states | Reauthorize before restoring text. Never send while offline. | P03-M03-T03<br>FT-13 FT-14 FT-22 |
| 28. Auto-lock and logout states | Keep exit available while locked. Finish pending logout before restoration. | P02-M02-T04<br>FT-19 FT-20 FT-24 |

### Flow §16 edge cases

| Case | System and user result | Recovery and final state | Owner and test |
| --- | --- | --- | --- |
| 1. Invalid input | Server rejects by schema. Field error. | Correct and resubmit. Same screen. | P01-M02-T01<br>V-121 |
| 2. Script or database operator in input | Treat as text or reject. Plain text or error. | Edit input. Unchanged. | P01-M02-T01<br>V-121 |
| 3. Existing email | No account created. Email in use. | Log in or reset. Logged out. | P02-M01-T02<br>V-212 |
| 4. Wrong login | Generic refusal. Invalid credentials. | Retry or reset. Logged out. | P02-M02-T02<br>V-222 |
| 5. Used or expired reset link | Reject token. Link invalid. | Request new link. Logged out. | P02-M03-T01<br>V-231 |
| 6. Unauthorized or forged request | Refuse. reveal no content. Generic error or Login. | Log in properly. No change. | P03-M02-T03<br>V-323 |
| 7. Room full | Refuse request or acceptance. Room is full. | Retry later. Lobby. | P03-M01-T03<br>V-313 |
| 8. Simultaneous joins | Capacity changes one at a time. One accepted, other full. | Retry later. Limit kept. | P03-M01-T03<br>V-313 |
| 9. Owner rejection | Remove request. keep result briefly. Request declined. | Retry within limits. Lobby. | P03-M01-T03<br>V-313 |
| 10. Request expiry | Card removed. Request expired. | Send again. Lobby. | P03-M01-T03<br>V-313 |
| 11. Network failure | Mark disconnected. hold seat. Offline, then Connecting. | Automatic retry. Connected or room lost. | P03-M03-T02<br>V-332 |
| 12. Lost acknowledgement, duplicate | Same ID returns first result. One bubble. | Retry safely. Sent. | P03-M03-T01<br>V-331 |
| 13. Message limit exceeded | Reject extra messages. Wait before sending. | Retry after delay. Chat. | P03-M03-T01<br>V-331 |
| 14. Recipient away over 5 minutes | Drop retained messages. Not delivered to all or Not delivered, once all recipients are resolved. missed notice. | Ask to resend. Chat. | P03-M03-T02<br>V-332 |
| 15. Recipient leaves before acknowledging | Mark that recipient dropped. remove pending copy. Not delivered, or Not delivered to all. | Ask to resend. Chat. | P03-M03-T01<br>V-331 |
| 16. Second request or room creation while pending | Refuse. keep one request. Request already pending. | Cancel, Lock, Log out or Quick Exit. Waiting. | P03-M01-T02<br>V-312 |
| 17. Sixth pending request for a room | REQUEST_LIMIT. Try later. | Retry later. Lobby. | P03-M01-T02<br>V-312 |
| 18. Phrase limit exceeded (user or IP) | RATE_LIMITED with retryAfter. Retry delay. | Wait, then retry. Lobby. | P03-M01-T02<br>V-312 |
| 19. Accepted but membership no longer valid | Do not open Chat. Access has ended. | Request again if allowed. Lobby. | P03-M01-T03<br>V-313 |
| 20. Request record missing | Return NONE. Request no longer available. | Send a new request. Lobby. | P03-M01-T03<br>V-313 |
| 21. Export on empty chat | No export:start, no file. Export disabled. | Send or receive a message first. Chat. | P04-M02-T02<br>V-422 |
| 22. Failed media upload | Release memory. no message. Upload failed. | Retry. Chat. | P04-M01-T01<br>V-411 |
| 23. Unsupported or oversized file | Reject. Rule explained. | Choose another. Chat. | P04-M01-T01<br>V-411 |
| 24. Memory budget full | Refuse new uploads. Media is busy. | Try later. Text still works. | P04-M01-T01<br>V-411 |
| 25. Expired file | Return 410. release bytes. Attachment expired. | Ask sender. Expired item. | P04-M01-T03<br>V-413 |
| 26. Microphone denied | Do not record. How to allow it. | Change permission. Chat. | P04-M02-T01<br>V-421 |
| 27. Lock during upload | Refuse or discard upload. Diary Locked. | Unlock and attach again. Locked. | P04-M01-T01<br>V-411 |
| 28. Wrong unlock password | Stay locked. Error or retry delay. | Retry or log out. Locked. | P02-M02-T03<br>V-223 |
| 29. Session expiry | Disconnect. clear chat. Please log in. | Log in. seat may remain. Logged out. | P02-M02-T03<br>V-223 |
| 30. Offline logout | Clear now. remember action. Signed out locally. | Completes on reconnect. Logged out. | P02-M02-T04<br>V-224 |
| 31. Offline Quick Exit | Clear and redirect. Wikipedia or browser error. | Logout on next open. Ending, then logged out. | P02-M02-T04<br>V-224 |
| 32. Second tab | Newest connection wins. Opened elsewhere. | Reload to use old tab. One active tab. | P03-M01-T01<br>V-311 |
| 33. Server restart or sleep | Rooms and content lost. Starting, then page closed. | Create a new room. Lobby. | P07-M01-T02<br>V-712 |
| 34. Database unavailable | No login or unlock. protected actions fail closed. Try again later. | Retry. Safe or locked. | P02-M02-T01<br>V-221 |
| 35. Reset email fails | Log safe code only. Neutral reply. | Request again. Logged out. | P02-M03-T01<br>V-231 |
| 36. Browser storage blocked | Skip refresh recovery. Warning. | Avoid refresh. Chat works. | P03-M03-T03<br>V-333 |
| 37. Export fails | No complete PDF. Export failed. | Retry after limit. Chat. | P04-M02-T02<br>V-422 |

### Developer handoff state inventory

| Screen group | Required visible states | Task and check |
| --- | --- | --- |
| S1 Login | blank, submitting, wrong credentials, rate limit, session expired, logged out | P02-M02-T02<br>V-222 |
| S2 Register | form, password length, byte limit, blocklist, mismatch, creating, limit, created | P02-M01-T02<br>V-212 |
| S3 / S4 Forgot and reset | neutral confirmation, invalid email or limit, invalid link, changed | P02-M03-T01<br>V-231 |
| S5 Lobby | Quick Exit, empty, skeleton, creating, invalid or taken alias, wrong phrase, full, limits, pending, closed, left, removed | P03-M01-T01<br>V-311 |
| S6 Phrase card | shown, copied, copy failed | P03-M01-T01<br>V-311 |
| S7 Waiting | Lock, Quick Exit, Cancel, Log out, countdown, warning, restoring, cancel failed, declined, expired, cancelled, missing, access ended, closed | P03-M01-T03<br>V-313 |
| S8 Chat | active, empty, restoring, delivery states, missed, search, limits, connecting, offline, back online | P03-M03-T01<br>V-331 |
| S9 / S10 Request card and room panel | owner, member, party, private blocked, alone, five confirmations | P03-M02-T01<br>V-321 |
| S11 Media and voice | preview, too large, wrong type, upload, failure, busy, download states, recording, playback | P04-M01-T02<br>V-412 |
| S12 Export | warning, preparing, saved, failed, offline, empty | P04-M02-T02<br>V-422 |
| S13 Locked | locked, wrong password, offline | P02-M02-T03<br>V-223 |
| S14 to S16 Settings, offline, opened elsewhere | Settings with Quick Exit, storage blocked, cold offline, starting, unreachable, elsewhere | P05-M01-T01<br>V-511 |
| PWA and errors | install, iOS help, update, Quick Exit, 400, 401, 403, 404, 429, 500, 503 | P06-M01-T01<br>V-611 |

### Prototype picker crosswalk

The picker supplies 127 simulated states. The label after each key is the reference view. Recreate the corresponding domain condition, compare the named view, focus and permitted actions with its screen row, then check the real server effect. V-511 covers all groups. The grouped tests add functional checks. The 503 and other Word-only variants remain required even without a dedicated picker key.

| View | Picker keys and reference labels | Task and test |
| --- | --- | --- |
| S1 | login — Log in<br>login-busy — Log in: submitting<br>login-error — Log in: wrong credentials<br>login-delay — Log in: account delay | P02-M02-T02<br>FT-01 |
| S2 | register-common — Register: common password | P02-M01-T02<br>FT-02 |
| S4 | reset-common — Reset: common password | P02-M03-T01<br>FT-03 |
| S1 | login-rate — Log in: rate limited<br>session-expired — Session expired<br>logged-out — Logged out | P02-M02-T02<br>FT-02 |
| S2 | register — Register<br>register-errors — Register: field errors<br>register-busy — Register: submitting<br>register-rate — Register: rate limited<br>register-done — Register: success | P02-M01-T02<br>FT-02 |
| S3 | forgot — Forgot password<br>forgot-error — Forgot password: errors<br>forgot-sent — Reset email sent | P02-M03-T01<br>FT-30 |
| S4 | reset — Reset password<br>reset-invalid — Reset link invalid or expired<br>reset-done — Password changed | P02-M03-T01<br>FT-03 |
| S13 | locked — Diary Locked<br>locked-error — Unlock: wrong password<br>locked-offline — Unlock: offline<br>locked-busy — Unlock: verifying<br>locked-rate — Unlock: rate limited<br>locked-unavailable — Unlock: session check unavailable<br>locked-waiting — Diary Locked: request pending | P02-M02-T03<br>FT-19 |
| Exit | logout-pending — Finishing logout | P02-M02-T04<br>FT-20 |
| S5 | lobby — Lobby<br>lobby-loading — Lobby: loading<br>lobby-creating — Create room: submitting | P03-M01-T01<br>FT-04 |
| S5 | lobby-wrong — Join: phrase not accepted<br>lobby-unsafe — Join: unsafe alias<br>lobby-alias — Join: alias taken<br>lobby-full — Join: room full<br>lobby-limit — Join: request limit<br>lobby-rate — Join: rate limited<br>lobby-pending — Already pending | P03-M01-T02<br>FT-29 |
| S5 | lobby-closed — Room closed or restarted<br>lobby-left — Left the room<br>lobby-removed — Removed from room | P03-M02-T02<br>FT-11 |
| S7 | waiting — Waiting for approval<br>waiting-warning — Waiting: 30 seconds left | P03-M01-T03<br>FT-08 |
| Idle | idle-warning — Idle: 20 seconds to lock | P02-M02-T03<br>FT-19 |
| S7 | waiting-restoring — Waiting: restoring<br>waiting-offline — Waiting: cancel failed<br>rejected — Request declined<br>expired — Request expired<br>cancelled — Request cancelled<br>gone — Request unavailable<br>access-ended — Access ended<br>closed-waiting — Room closed while waiting | P03-M01-T03<br>FT-08 |
| S6 | chat-new — Room created: phrase card<br>phrase-copied — Phrase copied<br>phrase-failed — Phrase copy failed | P03-M01-T01<br>FT-04 |
| S9 | request — Join request (owner) | P03-M01-T03<br>FT-05 |
| S10 | room — Room panel: owner<br>room-party — Room panel: party mode<br>room-blocked — Private mode blocked<br>room-member — Room panel: member<br>room-alone — Room panel: only you<br>confirm-remove — Confirm: remove member<br>confirm-transfer — Confirm: transfer ownership<br>confirm-phrase — Confirm: new phrase<br>confirm-close — Confirm: close room<br>confirm-leave — Confirm: leave room | P03-M02-T01<br>FT-09 |
| S8 | chat — Chat<br>chat-empty — Chat: empty<br>chat-loading — Chat: restoring<br>delivery — Delivery states<br>missed — Missed messages<br>party — Group chat and export notice | P03-M03-T01<br>FT-12 |
| S8 | new-messages — Scrolled up: new messages<br>search — Search results<br>search-empty — Search: no results | P03-M03-T03<br>FT-12 |
| S8 | rate-send — Sending too fast<br>near-limit — Text near limit<br>over-limit — Text over limit | P03-M03-T01<br>FT-32 |
| S8 | connecting — Connecting<br>offline — Offline with chat open<br>reconnected — Reconnected | P03-M03-T02<br>FT-13 |
| S11 | attach-photo — Preview photo<br>attach-video — Preview video<br>attach-large — File too large<br>attach-expired — Unsent file expired<br>attach-type — Unsupported file<br>uploading — Uploading<br>upload-failed — Upload failed<br>busy — Media memory busy<br>sent — Sender: download count | P04-M01-T02<br>FT-15 |
| S8 | media-download — Photo: not downloaded<br>media-loading — Photo: downloading<br>media-blurred — Photo: blurred or revealed<br>media-revealed — Photo: revealed<br>media-failed — Download interrupted<br>media-expired — Attachment expired<br>media-notkept — Not kept after refresh | P04-M01-T03<br>FT-16 |
| S11 | recording — Voice: recording<br>voice-preview — Voice: preview<br>mic-denied — Microphone denied<br>voice-note — Voice: received<br>voice-playing — Voice: playing<br>voice-unsupported — Voice: unsupported | P04-M02-T01<br>FT-17 |
| S12 | export — Export dialog<br>export-ack — Export: telling the room<br>export-progress — Export: preparing<br>export-done — Export: saved<br>export-error — Export: failed<br>export-offline — Export: offline<br>export-empty — Export unavailable (empty) | P04-M02-T02<br>FT-18 |
| S14 | settings — Settings and privacy<br>storage-blocked — Storage blocked | P05-M01-T01<br>FT-23 |
| S15 | starting — Server starting<br>net-offline — Offline screen<br>unreachable — Server unreachable (503) | P06-M01-T01<br>FT-22 |
| S16 | elsewhere — Opened elsewhere | P03-M01-T01<br>FT-24 |
| PWA | install — Install prompt<br>install-ios — Install help (iOS)<br>update — Update available | P06-M01-T01<br>FT-22 |
| Exit | quickexit — After Quick Exit | P02-M02-T04<br>FT-20 |
| Errors | e400 — 400 validation<br>e401 — 401 session required<br>e403 — 403 forbidden<br>e-csrf — 403 security check failed<br>e404 — 404 not found<br>e429 — 429 rate limited<br>e500 — 500 server error | P05-M01-T01<br>BT-19 |

### Visual acceptance and reusable pieces

Use A Bound Notebook with the roomier message bubbles. Ruled lines belong only on quiet views. Self-host Newsreader for headings, dates and quotes, Noto Sans and Noto Sans Devanagari for reading and input. Use Lucide at 20 px with 2 px strokes and accessible names. Label destructive actions and exits in text. Retain the local sun/moon choice. No external quote service.

V-123 and V-512 verify every token, type size and layout row below in Day and Midnight. Use 4, 8, 12, 16, 24 and 32 px spacing. Radii are 8 px for controls, 14 for bubbles and cards, 22 for sheets. Shadows belong only on floating layers. Use 20 px form gutters, 12 px chat gutters on phones and 24 px from 640 px, with a 300 px docked panel from 960 px.

| Token | Role | Day | Midnight |
| --- | --- | --- | --- |
| bg | Page | #FFF5E1 | #0F172A |
| surface / surface2 | Cards, composer / quiet fill | #FFFCF4 / #F8ECD3 | #19223C / #222C4A |
| header | App bar | #E0BBE4 | #2E2A6B |
| ink / muted | Text / secondary text | #35263F / #5F4F69 | #EEF0FB / #B7BFDB |
| line / strong | Dividers / control borders | #E3D3BC / #8A7692 | #313C60 / #7481AE |
| primary / onp | Main action / its label | #5F3F73 / #FFF9EE | #D9C2EE / #1B1233 |
| me / them | My bubble / others | #FAD9E3 / #DCE8F8 | #442F4A / #233353 (translucent) |
| focus | Focus ring | #2F4FB5 | #9DB4FF |
| ok / warn / err | State colours | #1F603D / #754D00 / #9E2438 | #8FD6AC / #F2C76B / #FFA3AE |

| Text role | Approved measure |
| --- | --- |
| Display (serif) | fluid 28 to 42 px |
| Title (serif) | fluid 22 to 28 px |
| Body and messages | 16 to 17 px, line height 1.55 |
| Label / helper | 14 / 13 px |
| Timestamp | 12 px, the smallest size |

| Width | Required arrangement |
| --- | --- |
| 320 to 639 px | One column. Two-row header: title, Lock and Quick Exit, then status and tools. Dialogs are bottom sheets. |
| 640 to 959 px | One-row header. Centred dialogs. Wider chat padding. |
| 960 px and up | Room panel docks beside chat, messages keep a 760 px reading measure, lobby splits into two columns. |

| Screens | Phone | Larger | Keyboard and zoom |
| --- | --- | --- | --- |
| Login, register, forgot, reset, locked | Single 440 px column, centred | Same column, centred on paper background | Scrolls, content top-aligns below 480 px height |
| Lobby | Quote, create, join stacked | Two columns from 960 px | Scrolls |
| Waiting | Status, countdown, actions | Same, centred | Scrolls |
| Chat | Messages scroll, composer fixed at bottom | Docked room panel from 960 px | Composer stays above keyboard and safe area |
| Room, export, media preview | Bottom sheet, up to 92% height | Centred dialog, 480 px | Sheet body scrolls |
| Settings, offline, errors | Single column | Single column | Scrolls |

V-511 and FT-23 check public placement in both themes. Keep Contact Aman Sharma and the mailto link amansharmama06@gmail.com below login, register, forgot, reset and their result forms. In Settings use the About and contact card. No footer on chat, lobby, waiting, locked, offline or error screens. The link is a 44 px target above the safe area and scrolls on short screens.

| Component | Group | Owner and case | Integration obligation |
| --- | --- | --- | --- |
| AppHeader | Shell | P05-M01-T01<br>V-511 | Show tools for the current role and retain immediate privacy actions. |
| ConnectionBanner | Shell | P03-M03-T02<br>V-332 | Reflect loss and recovery without exposing private content. |
| Toast | Shell | P01-M02-T03<br>V-123 | Use short, noncritical confirmations above the composer. |
| Sheet/Dialog | Shell | P05-M02-T01<br>V-521 | Offer visible Close. Keep focus inside, then restore it on dismissal. |
| TextField | Forms | P01-M02-T03<br>V-123 | Associate each label, hint and validation message with the field. |
| PasswordField | Forms | P02-M01-T02<br>V-212 | Name each visibility toggle and preserve spaces, paste and autocomplete. |
| Button | Forms | P01-M02-T03<br>V-123 | Show the disabled reason and prevent duplicate submissions. |
| Switch | Forms | P05-M01-T02<br>V-512 | Expose the actual preference and keyboard focus. |
| Checkbox | Forms | P04-M02-T02<br>V-422 | Match the visual tick to the accessible checked state. |
| QuoteCard | Lobby and room | P03-M01-T01<br>V-311 | Use a local affirmation. No remote request. |
| PhraseCard | Lobby and room | P03-M01-T01<br>V-311 | Restrict copying to the current owner and clear the old phrase on renewal. |
| WaitingStatus | Lobby and room | P03-M01-T03<br>V-313 | Show the original countdown and warn with 30 seconds left. |
| JoinRequestCard | Lobby and room | P03-M01-T03<br>V-313 | Show only pending decisions to the owner. Clear stale cards. |
| RoomPanel | Lobby and room | P03-M02-T01<br>V-321 | Hide owner tools from members and update authority after transfer. |
| ConfirmDialog | Lobby and room | P03-M02-T01<br>V-321 | Cancel without mutation. Confirm once against current authority. |
| MessageList | Chat | P03-M03-T03<br>V-333 | Preserve sequence and reading position on incoming events. |
| MessageBubble | Chat | P03-M03-T01<br>V-331 | Render mine and theirs as text, including restored messages. |
| DeliveryStatus | Chat | P03-M03-T01<br>V-331 | Distinguish pending and mixed delivery without implying a read. |
| DateDivider | Chat | P03-M03-T03<br>V-333 | Keep date boundaries consistent after recovery. |
| SystemNotice | Chat | P04-M02-T02<br>V-422 | Show each eligible export notice once. |
| Composer | Chat | P03-M03-T01<br>V-331 | Handle IME, line breaks, blank input and the code-point limit. |
| JumpToNew | Chat | P03-M03-T03<br>V-333 | Offer a return to new messages without forcing scroll. |
| Search | Chat | P03-M03-T03<br>V-333 | Search retained text locally. Clear results with room state. |
| AttachmentPreview | Media | P04-M01-T02<br>V-412 | Show one valid selection and release it on cancel. |
| UploadProgress | Media | P04-M01-T02<br>V-412 | Show in-flight progress and a recoverable error. |
| MediaItem | Media | P04-M01-T03<br>V-413 | Fetch on demand. Respect blur, access loss and expiry. |
| VoiceRecorder | Media | P04-M02-T01<br>V-421 | Handle denial and cancellation. Stop every microphone track. |
| VoicePlayer | Media | P04-M02-T01<br>V-421 | Play on request or explain unsupported playback. |
| ExportDialog | Media | P04-M02-T02<br>V-422 | Disable unavailable export and require informed confirmation. |
| ExportView | Media | P04-M02-T02<br>V-422 | Include local text and media placeholders. Remove the temporary view. |
| EmptyState | States | P05-M01-T01<br>V-511 | Explain the empty state without fabricated entries. |
| Skeleton | States | P05-M01-T01<br>V-511 | Show no private fragments. Replace stalled loading with a message. |
| ErrorPage | States | P05-M01-T01<br>V-511 | Use safe copy, the appropriate retry and no internal data. |
| OfflinePage | States | P06-M01-T01<br>V-611 | Cold start reveals no protected content. Retry rechecks the session. |
| LockScreen | States | P02-M02-T03<br>V-223 | Remove private DOM. Retain unlock, logout and Quick Exit. |

| Component and variants | Hover, focus, pressed and selection | Disabled, loading and error | Task and case |
| --- | --- | --- | --- |
| Button. primary, secondary, link, destructive. | Brighter / 3 px ring / 1 px down. n/a. | Disabled — Grey fill, reason nearby. Loading — Spinner plus verb. Error — Message beside it | P01-M02-T03<br>V-123 |
| Icon button. header, composer. | Tint / ring / 1 px down. Filled surface (pressed). | Disabled — 45% opacity. Loading — n/a. Error — n/a | P01-M02-T03<br>V-123 |
| Text field. email, password (show/hide), phrase, alias. | Ring on wrapper. n/a. | Disabled — Reason shown. Loading — n/a. Error — 2 px border, icon and text | P01-M02-T03<br>V-123 |
| Message bubble. mine, theirs. | n/a. n/a. | Disabled — n/a. Loading — Sending. Error — Not delivered + Retry | P03-M03-T01<br>V-331 |
| Media item. photo, video, voice. | Ring. Revealed. | Disabled — Expired, not kept. Loading — Progress. Error — Retry download | P04-M01-T03<br>V-413 |
| Banner. info, success, warning, error. | n/a. n/a. | Disabled — n/a. Loading — n/a. Error — n/a | P05-M01-T01<br>V-511 |
| Sheet / dialog. bottom sheet under 640 px, centred above. | Visible Close. n/a. | Disabled — n/a. Loading — Buttons locked. Error — Inline banner | P05-M02-T01<br>V-521 |
| Switch, checkbox. effects, hidden media. | Ring. Position or tick. | Disabled — Reason shown. Loading — n/a. Error — n/a | P05-M01-T02<br>V-512 |
| Skeleton. lobby, chat restore. | n/a. n/a. | Disabled — n/a. Loading — Soft pulse. Error — Falls back to message | P05-M01-T01<br>V-511 |
| Toast. short confirmations. | Above composer. n/a. | Disabled — n/a. Loading — n/a. Error — Not used for critical errors | P01-M02-T03<br>V-123 |

### Interaction and privacy checks

| Interaction | Behavior to demonstrate | Task and case |
| --- | --- | --- |
| Send | Enter sends and Shift+Enter adds a line. Show a Unicode code-point counter near 2,000. Count each part of multi-code-point emoji. Disable Send over 2,000 or for blank text. The server validates too (MSG-01). | P03-M03-T01<br>V-331 |
| Delivery | Sending, Sent, Delivered, Not delivered to all, Not delivered. Keep Sent while any receipt is pending. A leaver without a receipt loses that copy and counts as Not delivered. Mixed final results mean Not delivered to all. A receipt does not prove reading. | P03-M03-T01<br>V-331 |
| Commands | /party-mode and /private-mode act for the owner and are never sent as messages | P03-M02-T01<br>V-321 |
| Scrolling | New messages never pull a reader away, a New messages button appears | P03-M03-T03<br>V-333 |
| Media | Download or Play on request only. Images and video start blurred. Tap, click or use the keyboard to toggle reveal. | P04-M01-T03<br>V-413 |
| Confirmations | Remove, transfer, new phrase, close, leave and export ask first | P05-M01-T01<br>V-511 |
| Offline | Only an authorised open chat stays visible with an Offline banner, until lock or loss of access. Pause sends and export. Never queue sends. Keep the draft only in memory while unlocked. | P03-M03-T02<br>V-332 |

| Case | Behavior to demonstrate | Task and case |
| --- | --- | --- |
| 400 validation | Under the field, with the fix | P01-M02-T01<br>V-121 |
| 401 session required | Login with a short explanation after revocation or expiry. Clear chat, pending marker, media and microphone. | P02-M02-T01<br>V-221 |
| 403 forbidden, 404 not found | Plain page with no room or message detail | P05-M01-T01<br>V-511 |
| 429 rate limit | Inline, with the retry delay | P02-M02-T02<br>V-222 |
| 500, 503, server starting | Page with Retry, no chat content | P05-M01-T01<br>V-511 |
| Loading | Skeletons for lobby and chat restore, spinners inside buttons, determinate bar for upload | P05-M01-T01<br>V-511 |

| Area | Behavior to demonstrate | Task and case |
| --- | --- | --- |
| New password | Register and reset require at least 15 Unicode code points and at most 72 UTF-8 bytes. Never trim or truncate. Explain short, over-byte, common (local blocklist) and mismatch errors separately. Allow paste, use new-password, disable spellcheck and name each toggle. Clear failed passwords. Read and remove the reset fragment. | P02-M01-T02<br>V-212 |
| Rate limits | Show the server retryAfter value, times in the prototype are examples. Login 5 per 15 min per email/IP pair (50 per IP per 15 min), unlock 5 per 15 min per session, registration 5 per hour per IP, forgot 3 per hour per email, 10 per IP, phrase 5 per user and 20 per IP per 10 min. Show the account delay below separately. | P02-M02-T02<br>V-222 |
| Lock and expiry | Warn without blocking 20 s before idle lock. At 120 s or on 423, remove protected content, release media and stop the microphone. Stay locked when unverifiable or throttled. At expiry (12 h maximum) or reset clear local recovery, disconnect and show Login. | P02-M02-T03<br>V-223 |
| Quick Exit and logout | Hide immediately, stop the microphone, clear protected storage and object URLs, mark logout pending, send keepalive logout and replace the page with Wikipedia without waiting. Exit leaves the room and cancels a pending join. Finish pending logout before protected views. An already invalid session counts as done. | P02-M02-T04<br>V-224 |
| Pending approval | One pending request blocks Create and a second Join. Keep Cancel, Log out, Lock and Quick Exit. Warn with 30 s left. After refresh or Lock, check status once unlocked. PENDING keeps the original two-minute expiry. ACCEPTED requires current membership. Explain refusal, expiry, cancellation or missing status and return to Lobby. Final results last up to 15 minutes in server RAM. | P03-M01-T03<br>V-313 |
| Errors | 403 and 404 are generic and reveal no room. A CSRF failure retries once after /me, then shows the security-check page. 401 clears to login. 503 means retry later. Never show input echoes or stack traces. | P05-M01-T01<br>V-511 |
| Offline and reconnect | On cold start show Retry without protected content. On reconnect, check pending logout, expiry, lock and current access before recovery. Restore retained messages once in order and disclose missed messages. Reconnect and heartbeats never count as activity. | P03-M03-T02<br>V-332 |
| Media | Images up to 5 MB, video up to 10 MB and 30 s, voice up to 5 MB and 2 min. Browser checks duration. Server checks bytes, type and signature. Strip image metadata and disclose retained video metadata. Unsent files expire in 2 min, sent in 5. Only current, listed, unlocked recipients download. Track downloads separately. | P04-M01-T02<br>V-412 |
| PDF export | Disable when empty or offline. Disclose the persistent copy and bypassable notice here and in privacy text. After confirmation wait for export:start acknowledgement of the named room notice. Export local messages only. Replace hidden images unless explicitly included. Always use placeholders for undownloaded images, voice and video. | P04-M02-T02<br>V-422 |
| Privacy wording | Server can read messages, no end-to-end encryption, copies, screenshots and browser history are not erased, blur is not access control. | P05-M01-T01<br>V-511 |

| State | Behavior to demonstrate | Task and case |
| --- | --- | --- |
| Session | Active, locked, revoked or expired (server) Clear on Logout, reset, 12-hour expiry. | P02-M02-T01<br>V-221 |
| Room and member | Server memory, 15-minute seat Clear on Leave, removal, close, restart. | P03-M02-T02<br>V-322 |
| Chat text | sessionStorage, latest 200 or about 1 MB Clear on Logout, reset, session expiry, replacement, leave, Quick Exit, removal, closure, room loss. | P03-M03-T03<br>V-333 |
| Pending join | Request ID only in the browser Clear on Result handled, logout, reset, expiry of session or Quick Exit. | P03-M01-T03<br>V-313 |
| Theme and effects | localStorage Clear on User choice. | P05-M01-T02<br>V-512 |
| Draft, unsent file, recording | Memory only Clear on Refresh, lock, leave. | P03-M03-T03<br>V-333 |

V-423 and FT-23 cover every motion row. Only a fresh message containing exactly one trigger runs its effect. Heart or face blowing a kiss produces hearts, angry or unamused face produces shake, loudly crying face or broken heart produces grey rain, sparkles or face with tears of joy produces sparkles. Match the exact PRD UI-03 sequences. Disable all when effects are off. Lock, Quick Exit, theme and screen changes are immediate.

| Interaction | Motion | Time | Reduced motion |
| --- | --- | --- | --- |
| Press, hover | 1 px move, brightness | 120 ms | None |
| Switch, reveal photo | Slide, blur clears | 200 to 280 ms | Instant |
| Sheet or dialog | Rise and fade | 280 ms, cubic-bezier(.2,.8,.2,1) | Instant |
| Loading | Spinner, skeleton pulse, recording dot | Looping | Still |
| Hearts and sparkles | Float upward once | Under 3 s | Three still icons |
| Grey rain, screen shake | Falling lines, two short shakes | Under 3 s | Still tint, no shake |

<a id="section-09"></a>

## 09  Security controls, risks and defensive tests

Security §§4–17 supply the required behavior. The primary task builds or enforces it. The gate checks the integrated behavior. Use the listed evidence case and its expected result in the risk or supplementary case table. Only local or expressly authorized fixtures with fictional accounts and content are in scope. No application tests have been run.

### 4. React frontend security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-FE-01<br>G4 | Render message text, aliases and restored data as React text nodes only. Validate restored sessionStorage against a schema before use. | R-15<br>P03-M03-T03<br>SEC-T-15 |
| SEC-FE-02<br>G1 | Ban dangerouslySetInnerHTML, innerHTML, eval, new Function and string timers by lint rule. Do not auto-link message text in the MVP. Navigation targets are fixed constants, never taken from user input. | R-15<br>P01-M02-T03<br>SEC-T-15 |
| SEC-FE-03<br>G1 | The client bundle holds no secret. Only non-sensitive values may use a VITE_ prefix, shared/ holds schemas and limits only. | R-28<br>P01-M01-T01<br>SEC-T-28 |
| SEC-FE-04<br>G2 | Route guards and hidden controls are convenience only, the server enforces every permission. CSRF token and user state live in memory, never localStorage. | Baseline control<br>P02-M02-T01<br>SEC-T-36 |
| SEC-FE-05<br>G4 | On lock, expiry, logout, removal or replacement, remove protected content from the DOM, release media and stop the microphone. | R-07<br>P02-M02-T03<br>SEC-T-07 |
| SEC-FE-06<br>G4 | Show touch Quick Exit on Lobby, Waiting, Settings, Chat and Locked. Esc works through overlays outside IME composition. Keep a visible Close. Follow the cleanup order without waiting. | R-26<br>P02-M02-T04<br>SEC-T-26 |
| SEC-FE-07<br>G2 | Password fields use type=password with correct autocomplete values, allow paste, keep values out of logs and storage, and clear after failure. Read the reset token from the fragment, then remove it. | Baseline control<br>P02-M01-T02<br>SEC-T-36 |
| SEC-FE-08<br>G5 | Errors and announcements on locked or public screens carry no chat content. Media previews use object URLs that are revoked on removal, videos do not autoplay. | Baseline control<br>P04-M01-T03<br>SEC-T-37 |

### 5. Node.js and Express security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-API-01<br>G1 | Use Helmet: nosniff, frame-ancestors 'none', Referrer-Policy no-referrer, Cross-Origin-Resource-Policy same-origin, HSTS on HTTPS, disable X-Powered-By. | R-30<br>P01-M02-T02<br>SEC-T-30 |
| SEC-API-02<br>G1 | CSP: default-src, script-src, style-src, connect-src, font-src 'self'; img-src and media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'. No unsafe-inline or unsafe-eval script. Verify PDF export under this policy before release. | R-15<br>P01-M02-T02<br>SEC-T-15 |
| SEC-API-03<br>G7 | Every internet-facing deployment is HTTPS and WSS only. Plain HTTP is for localhost development. | R-30<br>P07-M02-T01<br>SEC-T-30 |
| SEC-API-04<br>G2 | Require an exact APP_ORIGIN match for state-changing requests, WebSocket upgrades and polling POST. Reject any supplied mismatch. A same-origin REST GET may omit Origin. A polling GET may omit it only with Sec-Fetch-Site: same-origin. No cross-origin CORS. Use ORIGIN_FORBIDDEN (DR-02, DR-07). | R-06, R-30<br>P01-M02-T02<br>SEC-T-06, SEC-T-30 |
| SEC-API-05<br>G7 | TRUST_PROXY equals the exact hop count (0 locally). Never use trust proxy = true. | R-30<br>P07-M02-T01<br>SEC-T-30, SEC-T-41 |
| SEC-API-06<br>G1 | JSON body and socket message limit 16 KB, uploads bounded per section 11, set request, header and keep-alive timeouts. | Baseline control<br>P01-M02-T02<br>SEC-T-38 |
| SEC-API-07<br>G1 | Validate every body, parameter, upload field and payload with strict shared Zod schemas. Reject unknown fields, unknown query parameters and client-supplied identity. No type coercion. | R-16<br>P01-M02-T01<br>SEC-T-16 |
| SEC-API-08<br>G2 | Only documented method and path pairs exist. Guard order: request ID, headers, method-specific Origin, cookie, rate limit, session, lock, CSRF, body and schema, controller, error handler. | Baseline control<br>P02-M02-T01<br>SEC-T-38 |
| SEC-API-09<br>G2 | Apply global and route limits from section 14, keys are built by the server. | Baseline control<br>P02-M01-T02<br>SEC-T-38 |
| SEC-API-10<br>G7 | Bound database and SMTP operations with timeouts, on SIGTERM refuse new work and close within 10 seconds. | Baseline control<br>P07-M01-T02<br>SEC-T-38 |

### 6. MongoDB and Mongoose security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-DB-01<br>G2 | Only users, sessions and passwordresettokens exist. The application database user has read/write on that one database. | R-14<br>P02-M01-T01<br>SEC-T-14 |
| SEC-DB-02<br>G2 | MongoDB credentials come from the environment. Hosted databases use TLS and a narrow IP access list, local MongoDB binds to loopback. | R-14<br>P02-M01-T01<br>SEC-T-14 |
| SEC-DB-03<br>G2 | Schemas use strict: 'throw', fields are assigned individually, no client object is passed to a model. | R-13<br>P02-M01-T01<br>SEC-T-13 |
| SEC-DB-04<br>G2 | Enable sanitizeFilter and strictQuery globally. Only server-built operators may use mongoose.trusted(). Reject client query objects. | R-13<br>P02-M01-T01<br>SEC-T-13 |
| SEC-DB-05<br>G2 | Unique indexes on email and tokenHash, TTL and userId indexes, startup fails if index creation fails, single-use and uniqueness rely on atomic operations. | Baseline control<br>P02-M01-T01<br>SEC-T-39 |
| SEC-DB-06<br>G2 | Store only bcrypt hashes and SHA-256 of session IDs and reset tokens. passwordHash is select: false, serializers return id and email only. | R-14<br>P02-M01-T01<br>SEC-T-14 |
| SEC-DB-07<br>G2 | Check expiresAt and usedAt in code, never rely on TTL timing. | Baseline control<br>P02-M01-T01<br>SEC-T-39 |
| SEC-DB-08<br>G7 | Back up account data only, encrypted or access-restricted. After a restore, delete all sessions and reset tokens. Chat is never backed up. | Baseline control<br>P07-M01-T02<br>SEC-T-39 |

### 7. Authentication and password security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-AUTH-01<br>G2 | Email: trimmed, lower case, valid, at most 254. Registration creates no session. | Baseline control<br>P02-M01-T02<br>SEC-T-36 |
| SEC-AUTH-02<br>G2 | Login failures and forgot replies are identical for known and unknown accounts, run a dummy bcrypt compare for unknown emails. | R-02<br>P02-M02-T02<br>SEC-T-02 |
| SEC-AUTH-03<br>G2 | Hash with bcrypt cost 12 using the asynchronous API. | R-01<br>P02-M01-T02<br>SEC-T-01 |
| SEC-AUTH-04<br>G2 | Registration and reset require 15 or more Unicode code points and at most 72 UTF-8 bytes (SD-10). Never trim or truncate. Apply the local common-password blocklist and identify the failed rule. | Baseline control<br>P02-M01-T02<br>SEC-T-36 |
| SEC-AUTH-05<br>G2 | Allow 5 login failures per email/IP pair and 50 per IP per 15 minutes. Unlock allows 5 per session per 15 minutes. After 10 failed logins per email in 15 minutes across all IPs, delay further attempts by 1, 2, 4 … seconds up to 30 seconds. No permanent lockout. | R-01<br>P02-M02-T02<br>SEC-T-01 |
| SEC-AUTH-06<br>G2 | Reset token: 32 random bytes, hash only, 30 minutes, single use, newer request cancels older. | R-03<br>P02-M03-T01<br>SEC-T-03 |
| SEC-AUTH-07<br>G2 | Reset revokes gates, deletes sessions before and after updating the hash, disconnects sockets, removes the seat and cancels pending requests. After login inserts a session or unlock updates it, re-read passwordHash. If it differs from the hash checked, delete the session and return 401 without setting a cookie. | R-03, R-04<br>P02-M03-T01<br>SEC-T-03, SEC-T-04 |
| SEC-AUTH-08<br>G2 | Forgot returns 202 before database writes and mail. Mail holds only the reset link and plain guidance. Log an SMTP error code only. Require TLS for non-local SMTP. | R-02<br>P02-M03-T01<br>SEC-T-02 |

### 8. Session, cookie and CSRF security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-SES-01<br>G2 | Session IDs are 32 bytes from crypto.randomBytes, a new one at every login, server lookup by SHA-256. | R-05<br>P02-M02-T01<br>SEC-T-05 |
| SEC-SES-02<br>G2 | Cookie __Host-pd_sid: HttpOnly, Secure, SameSite=Lax, Path=/, no Domain, 12-hour maximum. Local HTTP uses pd_sid without Secure. | R-05<br>P02-M02-T01<br>SEC-T-05 |
| SEC-SES-03<br>G2 | CSRF token is an HMAC bound to the session ID with SESSION_SECRET (use a purpose label), sent in X-CSRF-Token and compared in constant time after a length check. | R-06<br>P02-M02-T01<br>SEC-T-06 |
| SEC-SES-04<br>G2 | Server locks after 120 s without accepted activity. Allow manual Lock including on Waiting. Unlock requires the account password. | R-07<br>P02-M02-T03<br>SEC-T-07 |
| SEC-SES-05<br>G2 | Logout, reset and expiry revoke sessions and disconnect sockets. Expiry never extends. Clear protected content on expiry and retain the 15-minute seat hold. Reset and logout remove the seat. | R-05<br>P02-M02-T04<br>SEC-T-05 |
| SEC-SES-06<br>G4 | Only genuine input, recording or playback counts. Heartbeats, receipts, reconnects, warnings and /me do not. Warn without blocking 20 s before idle lock. Never extend a deadline. | R-07<br>P02-M02-T03<br>SEC-T-07 |
| SEC-SES-07<br>G3 | Several login sessions are allowed (SD-04), one active socket per user, newest wins. Logout removes the seat (SD-03). | Baseline control<br>P03-M01-T01<br>SEC-T-40 |
| SEC-SES-08<br>G2 | If session state cannot be verified, refuse protected actions with SERVICE_UNAVAILABLE (SD-08). | R-31<br>P02-M02-T01<br>SEC-T-31 |

### 9. Socket.IO and real-time security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-RT-01<br>G3 | Keep secure polling fallback. Exact APP_ORIGIN on upgrade and polling POST. Polling GET may omit Origin only with Sec-Fetch-Site: same-origin. Reject any mismatch. Check valid unlocked session before joining channels. | R-06<br>P02-M03-T02<br>SEC-T-06 |
| SEC-RT-02<br>G3 | Every event and every server emit checks the session gate (revoked, locked, expired) and current membership. | R-08<br>P02-M03-T02<br>SEC-T-08 |
| SEC-RT-03<br>G3 | Identity is socket.data.userId from the session. Room and role come from server memory. | R-08<br>P02-M03-T02<br>SEC-T-08 |
| SEC-RT-04<br>G3 | Strict payload schema per event, 16 KB limit, safe acknowledgement handling, idempotent repeats, no offline emit buffering, Socket.IO state recovery stays off. | Baseline control<br>P02-M03-T02<br>SEC-T-40 |
| SEC-RT-05<br>G3 | Keep the 300-socket cap. Configurable limits per minute are 30 handshakes/IP, 30 room actions/user and 1,000 receipt and download acknowledgements combined/user. Disconnect on repeated violations. | R-20<br>P02-M03-T02<br>SEC-T-20 |
| SEC-RT-06<br>G3 | A replaced socket gets session:replaced and is ignored, reconnect and resume never bypass lock or membership. | R-25<br>P03-M01-T01<br>SEC-T-25, SEC-T-40 |

### 10. Room access and owner authorization

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-ROOM-01<br>G3 | Phrase: four words with crypto.randomInt from the 7,772-word list, collision check, shown once. | R-10<br>P03-M01-T01<br>SEC-T-10 |
| SEC-ROOM-02<br>G3 | Store HMAC-SHA-256 of the normalised phrase with PHRASE_HASH_SECRET in RAM only, never log or persist the phrase. | R-10<br>P03-M01-T01<br>SEC-T-10 |
| SEC-ROOM-03<br>G3 | Separate counters: 5 phrase attempts per user and 20 per IP per 10 minutes. | R-10<br>P03-M01-T02<br>SEC-T-10 |
| SEC-ROOM-04<br>G3 | One pending request per user and five per room for 2 minutes. Warn without blocking 30 s before expiry. Never restart or extend. Distinguish REQUEST_LIMIT from RATE_LIMITED. | R-11<br>P03-M01-T02<br>SEC-T-11 |
| SEC-ROOM-05<br>G3 | Owner approval gives entry, every owner action compares the session user with ownerId. No global administrator role. | R-09<br>P03-M02-T01<br>SEC-T-09 |
| SEC-ROOM-06<br>G3 | Membership changes are synchronous, capacity, alias, ban and expiry are rechecked at acceptance. Reject an alias collision with ALIAS_TAKEN. | R-11<br>P03-M01-T03<br>SEC-T-11 |
| SEC-ROOM-07<br>G3 | Preserve original expiry through refresh, disconnect or lock. Recover only after authentication and unlock. Hold results in RAM up to 15 minutes. Open Chat only for current membership. | R-12<br>P03-M01-T03<br>SEC-T-12 |
| SEC-ROOM-08<br>G3 | Trim to check 2–24 code points. Require room uniqueness by NFKC and case folding. Reject controls, unsafe invisible characters, bidi overrides and isolates, and lone surrogates. Preserve valid Indic and emoji joiners and valid emoji tag sequences. Look-alike letters can still mislead. Show that an alias cannot prove identity. | R-32<br>P03-M01-T01<br>SEC-T-32 |
| SEC-ROOM-09<br>G3 | No room list. Removal bans for room life. Keep one owner until empty. On leave, logout, reset, Quick Exit or 15-minute seat expiry transfer pending requests with ownership. Choose the longest-standing connected and unlocked active member, otherwise the longest-standing remaining member. | R-09<br>P03-M02-T02<br>SEC-T-09, SEC-T-40 |

### 11. Message, media and privacy security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-MSG-01<br>G4 | Nonblank text of 1–2,000 Unicode code points on both sides. Count every part of composite emoji. Reject lone surrogates and command strings. Show the counter near the limit. | R-22<br>P03-M03-T01<br>SEC-T-22 |
| SEC-MSG-02<br>G4 | Dedupe by room, sender and message UUID for 10 minutes, per-recipient status with server aggregation. A leaver before acknowledgement counts as Not delivered for that recipient only. | R-22<br>P03-M03-T01<br>SEC-T-22 |
| SEC-MSG-03<br>G4 | Queue at most 50 messages and 5 minutes per recipient, clear text when resolved, sweep at least every 5 seconds and check deadlines on read. | R-22<br>P03-M03-T02<br>SEC-T-22 |
| SEC-MSG-04<br>G4 | Only a listed recipient can acknowledge receipt or download. | R-22<br>P03-M03-T01<br>SEC-T-22 |
| SEC-MSG-05<br>G5 | Allow JPEG, PNG, WebP (5 MB), MP4 and WebM video (10 MB), voice (5 MB), verify signature, kind and byte size on the server, 30 s and 2 min limits are browser checks only. | R-17<br>P04-M01-T01<br>SEC-T-17 |
| SEC-MSG-06<br>G5 | Require Content-Length, reserve budget before reading, 2 concurrent uploads, 20 MB per recipient and 256 MB server-wide, release in finally. | R-18<br>P04-M01-T01<br>SEC-T-18 |
| SEC-MSG-07<br>G5 | Media is served only to a listed, current, unlocked recipient, on request, within 5 minutes, unsent files last 2 minutes. | R-19<br>P04-M01-T03<br>SEC-T-19 |
| SEC-MSG-08<br>G4 | No message or media in database, logs, disk or caches, clean up on expiry, leave, closure and session actions. | R-23<br>P03-M03-T03<br>SEC-T-23 |
| SEC-MSG-09<br>G5 | Disable export offline or empty. Warn of a permanent copy and a bypassable notice. Await export:start acknowledgement of the named room notice before local generation. Default hidden media off. | R-27<br>P04-M02-T02<br>SEC-T-27 |
| SEC-MSG-10<br>G5 | Re-encode images to strip metadata, say that video metadata is not removed, blur is not access control, screenshots and copies cannot be deleted. | R-17<br>P04-M01-T02<br>SEC-T-17, SEC-T-37 |

### 12. PWA, browser storage and cache security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-PWA-01<br>G6 | Service worker precaches versioned static files only, no runtime caching, /api and /socket.io excluded from fallback. | R-24<br>P06-M01-T01<br>SEC-T-24 |
| SEC-PWA-02<br>G2 | API and media responses send Cache-Control: no-store. | R-24<br>P01-M02-T02<br>SEC-T-24 |
| SEC-PWA-03<br>G4 | sessionStorage holds text recovery (200 messages or about 1 MB) and a join requestId only, no media, password, phrase or token. | R-24<br>P03-M03-T03<br>SEC-T-24 |
| SEC-PWA-04<br>G4 | Stored state never grants access, the server snapshot replaces it. | R-24<br>P03-M03-T03<br>SEC-T-24 |
| SEC-PWA-05<br>G4 | Clear room data on logout, leave, Quick Exit, removal, closure, room loss, expiry and tab replacement. | R-24<br>P03-M03-T03<br>SEC-T-24 |
| SEC-PWA-06<br>G6 | User-controlled update with documented forced refresh for urgent fixes. No private chat cache, offline sending or queued sends. Only an authorised open chat may remain visible offline until lock or loss of access. | R-25<br>P06-M01-T01<br>SEC-T-25 |

### 13. Input validation, Unicode checks and error responses

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-VAL-01<br>G1 | One strict schema per REST body and socket event, shared by client and server, validation errors list path and rule, never input. | R-16<br>P01-M02-T01<br>SEC-T-16 |
| SEC-VAL-02<br>G1 | One error envelope and code catalogue, no stack traces, secrets or database internals in any response. | R-16<br>P01-M02-T01<br>SEC-T-16 |
| SEC-VAL-03<br>G2 | Plan shared Zod validation checks with accepted and rejected Unicode samples (DR-01, SEC-T-34, BT-01 and BT-16). | R-34<br>P01-M02-T01<br>SEC-T-34 |

### 14. Availability and resource abuse prevention

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-AVL-01<br>G3 | Enforce request, socket, event and connection limits, refuse rather than queue without bound. | R-20<br>P02-M03-T02<br>SEC-T-20 |
| SEC-AVL-02<br>G5 | All queues, buffers, maps and records are bounded and expire. | R-18<br>P04-M01-T01<br>SEC-T-18 |
| SEC-AVL-03<br>G7 | Database, SMTP, network and host failures fail closed and leave clients on a safe screen. | R-31<br>P07-M01-T02<br>SEC-T-31 |
| SEC-AVL-04<br>G2 | Cap asynchronous bcrypt work at 4 running and 20 waiting by default. Reject excess safely. Tune by measurement. | R-33<br>P02-M01-T02<br>SEC-T-33 |

### 15. Secrets, configuration and environment security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-CFG-01<br>G1 | Keep the variable inventory in section 15, secrets only in server environment or host secret store. | R-28<br>P01-M01-T02<br>SEC-T-28 |
| SEC-CFG-02<br>G1 | .env is ignored, .env.example holds placeholders, secret scanning runs before merge. | R-28<br>P01-M01-T02<br>SEC-T-28 |
| SEC-CFG-03<br>G1 | Startup validates all values for the mode and exits naming the variable, never its value. | R-28<br>P01-M01-T02<br>SEC-T-28 |
| SEC-CFG-04<br>G1 | No secret, token, password or real credential in code, documents, screenshots, fixtures or logs. | R-28<br>P01-M01-T02<br>SEC-T-28 |
| SEC-CFG-05<br>G1 | Development services listen on loopback by default. | R-35<br>P01-M01-T02<br>SEC-T-35 |

### 16. Dependency and software supply chain security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-DEP-01<br>G1 | Commit the lockfile, install with npm ci, pin the Node.js version. | R-21, R-29<br>P01-M01-T01<br>SEC-T-21, SEC-T-29 |
| SEC-DEP-02<br>G1 | Enforce the patched version floors in section 16. | R-21, R-35<br>P01-M01-T01<br>SEC-T-21, SEC-T-35 |
| SEC-DEP-03<br>G1 | Record why each dependency is needed, check exact name, maintenance, install scripts and advisories before adding. | R-29<br>P01-M01-T01<br>SEC-T-29 |
| SEC-DEP-04<br>G1 | CI runs dependency audit and secret scan, high or critical findings block, others are recorded with an owner and date. | R-29<br>P01-M03-T01<br>SEC-T-29 |
| SEC-DEP-05<br>G7 | CI token has least privilege, actions pinned, deployment started by hand. | R-29<br>P07-M01-T01<br>SEC-T-29 |

### 17. Deployment and operational security

| Control and gate | Required behavior | Risk, task and evidence |
| --- | --- | --- |
| SEC-OPS-01<br>G7 | TLS endpoint forwards WebSockets and does not cache, buffer to disk or log bodies. | R-30<br>P07-M02-T01<br>SEC-T-30 |
| SEC-OPS-02<br>G7 | Non-root process, only HTTP, HTTPS and restricted administration ports open, where the host is controlled. | Baseline control<br>P07-M02-T01<br>SEC-T-41 |
| SEC-OPS-03<br>G7 | Where controllable, disable memory snapshots and swap, otherwise record the limitation. | Baseline control<br>P07-M02-T01<br>SEC-T-41 |
| SEC-OPS-04<br>G4 | Log event names, codes, timings and random request IDs only, monitor counts, memory and errors. | R-23<br>P01-M02-T02<br>SEC-T-23 |
| SEC-OPS-05<br>G7 | Health endpoints reveal status only. Keep an incident plan: contain, rotate secrets, revoke sessions, patch, record, notify affected users. | R-31<br>P07-M01-T02<br>SEC-T-31 |

### Threat register and planned tests

The two likelihood and severity entries are design ratings from Security §3. The following table links each risk to its corresponding SEC-T case, control mapping, expected result and corrective action. Use the control table for preventive measures and the actual risk card in Security §§4–16 for its full rationale. Any departure from the expected result blocks the affected gate.

| Risk, L / S, rating, gate and task | Defensive test setup and exercise | Expected evidence | Remediation and exposure |
| --- | --- | --- | --- |
| R-01 Online password guessing and credential stuffing<br>High / High, Critical<br>G2 / I<br>P02-M02-T02<br>SEC-T-01 | Seeded fictional account, fake clock. Run 20 parallel failures for a login pair, then for an unlock session. Isolate the IP cap. Fail 10 times across IPs for one email in 15 min and measure subsequent delays. | At most 5 comparisons per pair or unlock session per window. Check the 50/IP limit and 429 with retryAfter. The cross-IP delay doubles from 1 s after 10 failures to 30 s maximum. No lockout or account disclosure. | Make point consumption atomic before bcrypt, keep the parallel case as a regression test.<br>Residual — Leaked passwords can still work. Distributed attempts can consume capacity. |
| R-02 Account enumeration<br>Medium / Medium, Medium<br>G2 / I<br>P02-M02-T02<br>SEC-T-02 | One existing and one unknown fictional email. Compare bodies, statuses and repeated timing samples for login and forgot. | Same body and status, no consistent, clearly separable timing difference. | Move account-dependent work after the response or add the missing dummy work, sample again.<br>Residual — Accepted: registration reveals that an email is taken (no email verification). |
| R-03 Password-reset token abuse<br>Low / Critical, Medium<br>G2 / IB<br>P02-M03-T01<br>SEC-T-03 | Local test-mail inbox, fake clock. Use a link twice, use at 30 minutes, use an older link after a new request, send two consume calls together, send a forged Host header. | Exactly one use succeeds, others get INVALID_TOKEN, link host always equals APP_ORIGIN, no token in logs. | Fix the conditional update or link builder, add each case as a regression test.<br>Residual — Anyone controlling the mailbox controls the account. |
| R-04 Login or unlock racing a password reset<br>Low / High, Medium<br>G2 / I<br>P02-M03-T01<br>SEC-T-04 | Test build that can pause after the bcrypt compare. Pause login and unlock separately after comparison. Race reset before the write and between write and re-read. Check both session deletions and the cookie. | Both stale operations return 401 without a cookie. No stale session or access remains. Unchanged valid credentials still work. | Correct post-write checks and repeat both interleavings.<br>Residual — Verify under concurrency. |
| R-05 Session theft, fixation and stale sessions<br>Low / Critical, Medium<br>G2 / IB<br>P02-M02-T01<br>SEC-T-05 | Two browser contexts, TTL monitor not yet run. Replay a cookie after logout, reset and 12 hours, present a self-chosen ID before login. | All replays get 401, login never adopts a supplied ID. | Fix the gate or expiry check, rerun BT-03 and BT-04.<br>Residual — Malware or an unlocked device can use a live session. |
| R-06 Cross-site request forgery and WebSocket hijacking<br>Medium / High, High<br>G2, G3 / I<br>P02-M03-T02<br>SEC-T-06 | A second local origin serving a test page. Try correct, absent and wrong Origin on mutation, same-origin REST GET, upgrade and polling POST/GET. Vary Sec-Fetch-Site for polling GET. Test cross-origin forms and incorrect or missing CSRF on protected changes. | Refuse hostile cases with 403 or connect_error. Allow same-origin REST GET without Origin and the defined polling GET exception. Keep all session and lock checks. AT-21 and BT-06 cover both transports. | Correct the allow-list or middleware order, add the negative case.<br>Residual — A successful XSS bypasses these controls. |
| R-07 Idle lock bypass and unattended screen<br>Medium / High, High<br>G2, G4 / UB<br>P02-M02-T03<br>SEC-T-07 | Fake clock, client with timers stopped. Check warnings in normal operation, then silence input with timers stopped. Use pings, late reports, refresh and Back. Manually lock Waiting and unlock. | Warnings occur at 20 s and 30 s remaining without changing deadlines. Locked calls return 423 SESSION_LOCKED. No messages or protected DOM. Recover Waiting at original expiry or show the result. | Gate every emit, rerun AT-10, AT-18, BT-04.<br>Residual — A modified client can send false activity, up to about 15 seconds extra server time, recovery text stays in sessionStorage. |
| R-08 Cross-room access and forged identity<br>Medium / Critical, High<br>G3, G4, G5 / I<br>P03-M02-T03<br>SEC-T-08 | Two rooms, three fictional users. For every client event and GET /api/media/:id, replay IDs belonging to the other room. | Every attempt refused, no effect or data in the other room. | Add the missing server check and one regression test per event.<br>Residual — Implementation defects, covered by negative tests for every event. |
| R-09 Owner privilege abuse or bypass<br>Medium / High, High<br>G3 / I<br>P03-M02-T01<br>SEC-T-09 | Owner and member sockets. Try owner events as a member and former owner. Race manual transfer with close. Test leave, logout, reset, Quick Exit and seat expiry with locked, disconnected and active members. | Unauthorised calls return FORBIDDEN without change. On transfer follow SEC-ROOM-09, send pending requests to the new owner and keep one owner unless empty. | Move the check into the service, rerun AT-06, BT-12.<br>Residual — A legitimate owner can act unfairly, there is no global moderator by design. |
| R-10 Secret Phrase guessing and leakage<br>Low / High, Medium<br>G3 / I<br>P03-M01-T02<br>SEC-T-10 | Cleared counters, several fictional users. Run BT-07a and 07b separately, search logs and database for the phrase. | 6th user attempt and 21st IP attempt get RATE_LIMITED with retryAfter, no plaintext phrase found. | Separate counter keys or remove the log field, rerun BT-07, BT-18.<br>Residual — A leaked phrase works until regenerated, aliases do not prove identity. |
| R-11 Join-request flooding and capacity races<br>Medium / Medium, Medium<br>G3 / UI<br>P03-M01-T03<br>SEC-T-11 | Six users, fake clock. Run BT-07c and 07d, 50 concurrent accepts at capacity 2 and 10, accept at 119.999 s and 120 s. | Sixth gets REQUEST_LIMIT. Capacity never exceeded. At deadline refuse with REQUEST_GONE. Reject an alias taken before acceptance with ALIAS_TAKEN. | Remove awaits from the mutation block, keep the race as a repeated test.<br>Residual — A hostile person can create another account, regenerate the phrase. |
| R-12 Join recovery grants stale access<br>Low / High, Medium<br>G3 / IB<br>P03-M01-T03<br>SEC-T-12 | Accepted requester kept disconnected. Lock while pending. Restore status before and after expiry. Accept offline, then remove, expire the seat or close before resume. | No stale access. For ended membership return membershipValid false and no messages. Otherwise restore Waiting with original expiry or show the final result. | Check live membership in resume and status, rerun BT-09.<br>Residual — A restart loses results, the user is told the request is unavailable. |
| R-13 NoSQL injection, unsafe queries and filter errors<br>Medium / High, High<br>G2 / I<br>P02-M01-T01<br>SEC-T-13 | Local test database. Send objects and $-keys in every auth field, run a valid reset with sanitising enabled. | VALIDATION_ERROR for hostile input, the valid reset succeeds. | Tighten the schema or wrap the trusted operator, keep both tests.<br>Residual — Future library defects, watch advisories. |
| R-14 Database exposure or credential leak<br>Medium / Critical, High<br>G2, G7 / R<br>P02-M01-T01<br>SEC-T-14 | Non-production cluster. Review roles and network rules, try an administrative command with the app credential, scan the repository. | Command refused, TLS in use, no secret in history. | Rotate the credential, narrow access, record the incident.<br>Residual — A host without fixed outbound IPs may force a wide access list, record it. |
| R-15 Cross-site scripting and unsafe rendering<br>Low / Critical, Medium<br>G1, G4, G6 / B<br>P03-M03-T03<br>SEC-T-15 | List of markup and script strings. Send as message and alias, refresh, export, inspect the DOM, search source for banned sinks. | Shown literally, no execution, no CSP violation from app code. | Replace the sink, add a lint rule and a browser test.<br>Residual — A compromised dependency runs inside the origin. |
| R-16 Malformed payloads, mass assignment and error leakage<br>High / Medium, High<br>G1 / UI<br>P01-M02-T01<br>SEC-T-16 | Fuzz table per schema. Send wrong types, extra fields, deep objects, 17 KB payloads and events without acks. | VALIDATION_ERROR or clean disconnect, process stays up, no stack trace. | Add strictness or handler wrapping, add the input to fixtures.<br>Residual — Library parsing defects. |
| R-17 Malicious or disguised upload<br>Medium / High, High<br>G5 / I<br>P04-M01-T01<br>SEC-T-17 | Fixtures at limit and limit+1, renamed files, small file with huge dimensions. Upload each as each kind. | 413 or 415 for invalid, only allowed signatures staged, client fails safely on unrenderable images. | Tighten allow-list or client dimension handling, add the fixture.<br>Residual — A valid container can still exploit a decoder, duration and audio-only unverified, decompression-heavy images possible. |
| R-18 Upload parser crash and memory exhaustion<br>High / High, Critical<br>G5 / IL<br>P04-M01-T01<br>SEC-T-18 | Memory monitor, small budget such as 11 MB. Abort mid-upload, send hostile field names, lie about length, upload in parallel. | Process stays up, 411, 413, 429 or MEDIA_BUSY, mediaBytes returns to zero. | Upgrade or configure the parser, fix release paths, rerun.<br>Residual — New parser defects, the 256 MB budget excludes temporary buffers. |
| R-19 Media access by wrong person or after expiry<br>Medium / High, High<br>G5 / I<br>P04-M01-T03<br>SEC-T-19 | Sender, recipient, late joiner, outsider. Request the ID as each, then after lock, removal and 5 minutes. | Bytes only to an eligible recipient, otherwise 404, 410 or 423. | Add the missing check, rerun BT-14.<br>Residual — Recipients keep copies they downloaded. |
| R-20 Real-time flooding and connection exhaustion<br>High / Medium, High<br>G3, G4, G7 / IL<br>P02-M03-T02<br>SEC-T-20 | Local load script. Burst events, exceed the socket cap and frame size. Isolate 30 handshakes per IP, 30 room actions per user and 1,000 mixed acknowledgements per user in one minute. | RATE_LIMITED, SERVICE_UNAVAILABLE or disconnect, memory and latency recover. | Add or adjust the limiter, record measured values.<br>Residual — Network-level attacks exceed application controls. |
| R-21 Transport and runtime denial of service or code execution<br>High / Critical, Critical<br>G1, G7 / R<br>P01-M01-T01<br>SEC-T-21 | Installed lockfile. Run node --version, npm ls for named packages and npm audit, CI fails below a floor. | All copies at or above floor, no unresolved high or critical finding. | Update or override the lockfile and rerun tests.<br>Residual — Unpublished vulnerabilities. |
| R-22 Message replay, duplication and retention overrun<br>Medium / Medium, Medium<br>G4 / UI<br>P03-M03-T01<br>SEC-T-22 | Fake clock. Resend an ID, reuse another user's ID, forge receipts, send 51 messages, wait 5 and 10 minutes. | One message per ID and sender. At most 50 queued. Clear text by deadline. A departing recipient before acknowledgement counts as Not delivered for that recipient. Keep other copies. | Scope the key or deadline check, rerun BT-10, BT-11.<br>Residual — Freed memory is not forensically erased, restart loses messages. |
| R-23 Private content persisted on server or in logs<br>Medium / Critical, High<br>G1, G4, G7 / IR<br>P06-M02-T01<br>SEC-T-23 | Unique marker strings and files. Run all journeys including failures, then search database, logs, temp and upload folders. | Zero matches apart from allowed email and hashes in MongoDB. | Remove the sink, purge test logs, add the marker scan to CI.<br>Residual — Swap, memory snapshots and provider logging may be outside control, record them. |
| R-24 Browser cache and storage leakage<br>Medium / High, High<br>G4, G6 / B<br>P06-M01-T01<br>SEC-T-24 | Browser with developer tools. After each exit event inspect Cache Storage, sessionStorage, IndexedDB, Back navigation and object URLs. | No cached chat or media. Allow only the stated text recovery until clearing. Cold offline shows no protected data. Authorised open chat shows Offline until lock. No queued sends. | Add the cleanup to exitService, rerun AT-09, AT-14.<br>Residual — Restored or duplicated tabs may keep sessionStorage, developer tools can read it while locked, screenshots and downloads persist. |
| R-25 Stale client after update, restart or second tab<br>Medium / Medium, Medium<br>G6 / B<br>P06-M01-T01<br>SEC-T-25 | Two tabs, two builds. Open a second tab, restart the server, deploy a new build. | Old tab cleared and silent, restart shows "This page has closed". | Fix lifecycle handling, rerun AT-15.<br>Residual — A user can delay an update, document a forced-refresh step for urgent fixes. |
| R-26 Quick Exit failure<br>Medium / High, High<br>G4 / DB<br>P02-M02-T04<br>SEC-T-26 | Real Android and iOS devices, offline mode. Use touch and Esc in all five locations, with dialogs, IME, a pending join and offline. Press Back and reopen. | Outside composition, hide immediately and replace the page. No protected Back view. Waiting request cancelled and cookie refused after logout. Composing Esc does nothing. | Reorder cleanup, rerun AT-11 on devices.<br>Residual — Earlier browser history, installed-app behaviour and an offline session remain until idle lock. |
| R-27 PDF export exposes or misrepresents content<br>Medium / Medium, Medium<br>G5 / B<br>P04-M02-T02<br>SEC-T-27 | Room with revealed, unrevealed and undownloaded media. Test both options with Hindi and emoji. Block the acknowledgement. Try empty and offline export. Inspect placeholders and filename. | State persistence and bypass. No notice or file offline or empty. No file without acknowledgement. Check real placeholders, Hindi and emoji in Journal_Memory.pdf. | Fix the export view, rerun AT-13.<br>Residual — Modified clients and screenshots bypass notice. |
| R-28 Secrets or configuration mistakes<br>Medium / Critical, High<br>G1, G7 / R<br>P01-M01-T02<br>SEC-T-28 | Test environments with bad values. Start with each invalid value, scan the built bundle and git history. | Startup exits naming the variable, no secret found. | Rotate anything exposed, remove it and add a check.<br>Residual — Host administrators can read environment values. |
| R-29 Supply-chain compromise<br>Medium / Critical, High<br>G1, G7 / R<br>P01-M03-T01<br>SEC-T-29 | CI run on a throwaway branch. Add a known-vulnerable version and a fake secret. | Pipeline fails for both. | Remove or upgrade, rotate secrets if anything ran.<br>Residual — Compromise not yet publicly reported. |
| R-30 Transport, proxy and header misconfiguration<br>Medium / High, High<br>G1, G7 / IR<br>P01-M02-T02<br>SEC-T-30 | Deployment-like local proxy. Spoof X-Forwarded-For, request over HTTP, review headers and CSP reports. | Limits keyed to the real client, HTTP redirected or refused, expected headers. | Correct hop count or policy, retest.<br>Residual — The hosting provider terminates TLS and can see traffic. |
| R-31 Database, mail or host failure<br>High / Medium, High<br>G2, G7 / I<br>P07-M01-T02<br>SEC-T-31 | Stop database and mail service, kill the server. Attempt login, unlock, send and reset during each failure. | SERVICE_UNAVAILABLE or neutral 202, clients reach a safe screen. | Fix timeout or fallback, rerun BT-20.<br>Residual — No availability promise, RAM content is lost by design. |
| R-32 Look-alike aliases and social engineering<br>Medium / High, High<br>G3 / UB<br>P03-M01-T01<br>SEC-T-32 | Aliases with zero-width and similar letters. Try duplicate keys, similar letters, lone surrogates, bidi and unsafe invisible characters, valid Indic and emoji joiners and valid emoji tags. Repeat checks at acceptance. | Refuse unsafe input and duplicate keys. Preserve valid joiners and tags. Warn that aliases cannot verify identity. Visually similar letters may still pass. | Correct the filter or warning and retest valid and invalid contexts.<br>Residual — An alias never verifies identity. |
| R-33 Password-hashing resource exhaustion<br>Medium / Medium, Medium<br>G2, G7 / IL<br>P02-M01-T02<br>SEC-T-33 | Local load script. Run 100 concurrent logins while measuring message latency. | At default settings at most 4 jobs run and 20 wait. Refuse overflow cleanly and record chat latency against target. | Tune the concurrency cap, never lower cost below 12.<br>Residual — A widely distributed attack can still degrade service. |
| R-34 Unicode validation gaps across shared schemas<br>High / High, Critical<br>G2, G3 / U<br>P01-M02-T01<br>SEC-T-34 | Shared schema package. Parse Moon, River, Hindi, valid emoji tags and joiners, BEL, U+202E, U+2066, U+200B, U+200E, U+2060, a lone surrogate, spaced and hyphenated phrases and 2,000/2,001-code-point messages. | Accept ordinary names, valid joiners and tag sequences and equivalent phrases. Reject unsafe invisibles, controls, overrides, isolates and lone surrogates. Both sides count code points identically. | Correct the shared rule for the failing sample. Retain positive and negative cases.<br>Residual — Look-alike letters remain possible (R-32). |
| R-35 Exposed development server during phone testing<br>Medium / Critical, High<br>G1, G6 / DR<br>P01-M01-T02<br>SEC-T-35 | Developer machine and a second device. Check listening addresses in normal development, check installed Vite version. | Only loopback listens by default, version at or above floor. | Change host setting, upgrade, stop the exposed server.<br>Residual — Other devices on the same trusted network can still reach the test app. |

### Additional security tests

| Test and gate | Exercise | Expected result | Task and type |
| --- | --- | --- | --- |
| SEC-T-36 G2 | Inspect storage and paste. Register and reset at 14/15 code points and 72/73 UTF-8 bytes. Check local blocklist, unchanged spaces, no truncation and field errors. Verify fragment removal. | No token or password in storage, boundaries exact, fragment removed. | P02-M01-T02<br>B |
| SEC-T-37 G5 | Upload a photo with GPS data, preview video, lock during preview, inspect notifications and errors. | GPS removed, video notice shown, object URLs revoked, no content in errors. | P04-M01-T02<br>DB |
| SEC-T-38 G7 | Call undocumented methods, send slow headers, exceed each REST limit, send SIGTERM during traffic. | 404 or refusal, slow connections time out, 429 with retryAfter, exit within 10 s. | P07-M01-T02<br>I |
| SEC-T-39 G7 | Parallel registration with case variants, expired token before TTL runs, restore a backup into a test database. | One account, expired token refused, restored sessions and tokens deleted before use. | P07-M01-T02<br>IR |
| SEC-T-40 G3 | Two logins and two tabs, repeat every event, reconnect a replaced, locked and removed client. Include manual transfer and the owner seat hold. | One active socket, repeats harmless, no permission gained, exactly one owner. | P03-M02-T02<br>I |
| SEC-T-41 G7 | Review process user, open ports, swap and snapshot settings on the chosen host. | Settings match, or each gap is recorded as a limitation. | P07-M02-T01<br>R |

For SEC-T-36–41 use the same root-cause, regression and rerun protocol as the risk cases. G7 host evidence cannot be manufactured from a local proxy. No open high-severity exposure may be waived by calling it a limitation.

<a id="section-10"></a>

## 10  Acceptance and regression cases

Run these as planned checks, with the positive and refusal cases defined by each associated task. Types can be combined, for example IB denotes integration and browser. Each source test is listed once here or in the security and load sections. A primary task owns the result. Dependent tasks rerun it on affected paths.

### Acceptance tests from PRD §13 and TRD §18

| Test, task and type | Stimulus | Product acceptance | Technical cross-check |
| --- | --- | --- | --- |
| AT-01 Account<br>P02-M02-T02 / IB | Register, log in, log out, reuse cookie, try 14 and 15 code points, over 72 UTF-8 bytes, a blocklisted password and leading or trailing spaces | Old session refused, AUTH-01 password rules hold with no trimming | Register and reset at 14/15 code points, 72/73 UTF-8 bytes, common and space-padded inputs. Enforce AUTH-01 without trimming or truncation. Log in, log out and verify old cookie gets 401. |
| AT-02 Reset<br>P02-M03-T01 / IB | Use a link twice and one after 30 minutes | Only first valid use works, old sessions end | Test reuse, 30-minute expiry and concurrent consumption. Pause login and unlock after comparison and race reset. Verify both deletions and post-write recheck. A changed hash deletes the session, returns 401 and sets no cookie (SEC-T-04). |
| AT-03 Approval<br>P03-M01-T03 / IB | Join with a correct phrase, reject, then accept a new request | No content before acceptance, two people can finish joining within two minutes | No content or member list before acceptance, reject and expiry work, two people can finish joining within two minutes. Check valid Indic and emoji sequences, unsafe aliases and an alias taken at acceptance (ALIAS_TAKEN). |
| AT-04 Isolation<br>P03-M02-T03 / I | Send forged events and media IDs from another account | All refused | Forged room, member, message and media requests are all refused |
| AT-05 Capacity<br>P03-M01-T03 / I | Many simultaneous join requests and acceptances at limits 2 and 10 | At most 5 pending per room, the 6th gets REQUEST_LIMIT, capacity never exceeded. Use distinct users across enough IP addresses, or raised test-only phrase limits, so RATE_LIMITED does not mask the result | 50 simultaneous join requests leave at most 5 pending and the 6th gets REQUEST_LIMIT, concurrent acceptances never exceed 2 or 10 members. Use distinct users across enough IP addresses, or raised test-only phrase limits, so RATE_LIMITED does not mask the result |
| AT-06 Owner rights<br>P03-M02-T02 / IB | Member calls owner events, owner leaves | Calls refused, one new owner, chosen by the ROOM-13 order (including locked and disconnected members) | Reject member owner calls. Check manual transfer, reset and every §10 trigger. Prefer the longest-standing connected and unlocked member, then longest-standing remaining. Confirm one owner or empty-room destruction. |
| AT-07 Reconnect<br>P03-M03-T02 / IB | Disconnect for 1 and 6 minutes, send 51 messages, a recipient leaves before acknowledging | Retention follows MSG-05 with disclosure, MSG-03 per-recipient states hold | Messages return within 5 minutes, not after 6, the 51st drops the 1st, with notice, a recipient leaving before acknowledging is Not delivered while others keep their states |
| AT-08 Duplicates<br>P03-M03-T01 / I | Drop acknowledgement and retry | One message only | Lost acknowledgement plus retry shows one message |
| AT-09 Refresh<br>P03-M03-T03 / B | Refresh, then leave | Text returns, media does not, leave clears all | Text returns, downloaded media does not, leave empties storage |
| AT-10 Lock<br>P02-M02-T03 / UB | Idle, background, refresh | Chat stays locked until password, the 20-second warning appears and does not extend the timer | Verify the non-blocking 20 s warning, unchanged deadline, background and refresh protection. Password required on lock. |
| AT-11 Quick Exit<br>P02-M02-T04 / BD | Touch, Esc, offline, from lobby, waiting, Settings, chat and lock screens | Meets AUTH-11 and AUTH-12, a pending request is cancelled | Touch and Esc on Lobby, Waiting, Settings, Chat and Locked, including overlays and IME. Verify request cancellation, logout, Wikipedia, Back and pending offline cleanup (AUTH-11–12). |
| AT-12 Media<br>P04-M01-T02 / IBD | Boundary sizes, over-limit and disguised files | Only valid files delivered | Each limit passes at the boundary and fails 1 byte over, disguised files fail, GPS removed from images, voice plays across Android and iOS or shows a message |
| AT-13 Export<br>P04-M02-T02 / BD | Try export on an empty chat, export with hidden media, inspect dialog text | Disabled when empty, warning, bypass limitation, room notice, placeholders | Disable offline or empty. Check persistent-copy and bypass notices, named room acknowledgement before generation, real placeholders, optional downloaded images, Hindi and emoji. No detection guarantee. |
| AT-14 Privacy<br>P06-M02-T01 / IR | Inspect database, logs, disk and caches | No chat content | Unique test strings and files are absent from database, logs, disk and Cache Storage |
| AT-15 Restart<br>P07-M01-T02 / IB | Restart during a chat | Meets NFR-06 | Clients show closure, clear storage and reach the lobby |
| AT-16 Load<br>P06-M02-T02 / L | Run A (50 rooms of 2) and, separately, run B (10 rooms of 10), 30 minutes each, with media | Both runs meet targets, memory bounded | Run A and, separately, run B pass |
| AT-17 Mobile and access<br>P06-M01-T02 / BD | Keyboard, screen reader, 320 px, installed PWA | Core journeys usable | Core journeys pass at 320 px, by keyboard, screen reader and installed app |
| AT-18 Server idle lock<br>P02-M02-T03 / UI | Close the client or stop timers, send pings and reconnect | Access refused after 120 seconds from the last accepted activity report | With the client closed or timers stopped, access is refused after 120 seconds from the last accepted activity report, pings and reconnects do not extend it, reported input does |
| AT-19 On-request media<br>P04-M01-T03 / IB | Observe traffic before and after tapping Download | Meets MED-14 and MED-08 | No bytes transfer before the tap, status is separate from delivery, expiry returns 410 and shows the expired state, blur is on |
| AT-20 Email<br>P02-M03-T01 / I | Reset with local test mail, force an SMTP failure | Mail arrives, failure reveals nothing | Reset mail arrives in local test mail over the SMTP settings, SMTP failure reveals nothing |
| AT-21 Abuse<br>P06-M02-T01 / I | Exceed the phrase limit for one user (6th attempt) and, separately, for one IP across several users (21st attempt), exceed other limits, send bad Origin, token and schema, repeat failed logins for one email from several IPs, exceed the configurable handshake, room-action, acknowledgement and bcrypt limits, test Origin rules (polling GET with and without Origin and Sec-Fetch-Site, wrong Origin, upgrade and polling POST) | RATE_LIMITED with retryAfter for phrase limits, other limits and refusals apply, login delay grows to at most 30 s with no lockout, Origin rules in TRD 3.D hold | Verify 429 or RATE_LIMITED on excess work. Isolate phrase attempt 6/user and 21/IP with retryAfter. Test cross-IP login delay after failure 10, doubling to 30 s without lockout, and all four configurable limits. Reject bad schema, CSRF and mismatched Origin. Check same-origin REST GET without Origin, polling GET with exact Origin or missing Origin with and without Sec-Fetch-Site: same-origin, and exact, absent and wrong Origin on mutation, polling POST and upgrade (SEC-T-06). |
| AT-22 Interface<br>P05-M02-T02 / B | Themes, effects, reduced motion, search, quote, update prompt | Behave as specified | Themes, effects, reduced motion, search, quote and update prompt behave as specified |
| AT-23 Join recovery<br>P03-M01-T03 / IB | Refresh and lock while waiting, try a second request and room creation, cover every result and a server restart, use manual Lock while waiting, let a request reach its last 30 seconds | Meets ROOM-17, blocked actions refused, Cancel and Logout work, the original expiry is kept and the warning does not extend it | Refresh and lock while pending, accepted, rejected, expired, cancelled, invalid membership and server restart each behave as in 9.3, no status while locked, no duplicate request or room creation while pending, Cancel and Logout work, other users’ status unavailable. Use manual Lock and check original expiry, 30 s warning and unchanged deadline. |
| AT-24 Free local setup<br>P01-M01-T02 / R | Follow the setup guide on a clean computer without Docker | Meets NFR-09 | On a clean computer without Docker, the setup guide runs the app and tests with a free database option and local test mail |
| AT-25 Text length<br>P03-M03-T01 / UIB | For English, Hindi and emoji: send exactly 2,000 and then 2,001 code points, through the app and directly to the server | 2,000 accepted and 2,001 rejected by frontend and backend, multi-code-point emoji count each code point | For English, Hindi and emoji: send exactly 2,000 and then 2,001 code points, through the app and directly to the server. 2,000 accepted and 2,001 rejected by frontend and backend, multi-code-point emoji count each code point |

### Flow §19 acceptance paths

Keep the original audience and path codes. V indicates a visitor, U a signed-in user, M a member and O an owner. H, A and F denote happy, alternative and failure paths. Every path remains Planned.

| Test, task and type | Actions | Observed result required | Source links |
| --- | --- | --- | --- |
| FT-01 / V / H<br>P02-M02-T02 / IB | Register, log in, log out and reuse cookie. Include padded passwords. | Lobby appears, old cookie refused | AUTH-01–05, AT-01 |
| FT-02 / V / F<br>P02-M01-T02 / IB | Try 14/15 code points, 72/73 UTF-8 bytes, common passwords and duplicate email. Fail login per pair, per IP and across IPs. Exceed D-03 caps. | Explain password errors. Generic login error. Delay after 10 across IPs doubles from 1 s to 30 s maximum. No lockout. Refuse excess work. | AUTH-01, 13, AT-01, 21 |
| FT-03 / V / H/F<br>P02-M03-T01 / IB | Reset with S2 boundaries, reuse or expire token and race login and unlock. | One valid use. Both session deletions. Hash mismatch deletes session with 401 and no cookie. | AUTH-01, 06, 07, 09, AT-02, 20 |
| FT-04 / O / H<br>P03-M01-T01 / B | Create room and copy phrase | Owner alone in Chat, capacity 2 | ROOM-01, 02, AT-03 |
| FT-05 / M / H/F<br>P03-M01-T03 / IB | Join with valid Indic or emoji alias. Also try unsafe characters and a collision at acceptance. | No prior history. Reject unsafe input. Return ALIAS_TAKEN on collision. | ROOM-04, 05, 11, MSG-08, AT-03 |
| FT-06 / M / A<br>P03-M01-T03 / IB | Cancel, expire and reject requests, retry | Correct message, no content before approval | ROOM-06, AT-03, 05 |
| FT-07 / O, M / F<br>P03-M01-T03 / I | 50 concurrent joins at limits 2 and 10. Use distinct users across enough IP addresses, or raised test-only phrase limits, so RATE_LIMITED does not mask the result | Capacity never exceeded | ROOM-07, AT-05 |
| FT-08 / M / A<br>P03-M01-T03 / IB | Refresh, disconnect and use manual and idle lock while pending. Exercise all results, lost membership and restart. | Warn at 30 s left. Same deadline, correct result, no duplicate. | ROOM-06, 17, AUTH-09, UI-07, TR-29, AT-23 |
| FT-09 / O / H/A<br>P03-M02-T01 / B | Switch modes, new phrase, remove, transfer, close | Rules apply, one owner | ROOM-03, 08–10, 13, 14, AT-06 |
| FT-10 / M / F<br>P03-M02-T03 / I | Try owner calls and another room. Exercise missing, correct and wrong Origin on REST, upgrade and polling. | Refuse unauthorised access. Apply §4.1 GET exceptions only. | AUTH-04, ROOM-08, 11, AT-04, 06, 21 |
| FT-11 / O / A<br>P03-M02-T02 / IB | Disconnect or lock owner and return within or after 15 min. Repeat with leave, logout, reset and Quick Exit. | Keep seat during hold. Then prefer longest-standing connected and unlocked member, else longest-standing remaining. Pass requests or destroy empty room. | ROOM-13, 15, AT-06, 07 |
| FT-12 / O, M / H<br>P03-M03-T01 / IB | Exchange text, search, lose acknowledgement | Statuses correct, no duplicate | MSG-01-04, 12, AT-08, 22 |
| FT-13 / M / F<br>P03-M03-T02 / I | Away 1 and 6 minutes, send 51 messages, one recipient leaves before acknowledging | Bounded recovery, that recipient Not delivered, others unchanged | MSG-03, 05, 07, 09, AT-07 |
| FT-14 / M / A<br>P03-M03-T03 / B | Refresh, then leave | Text returns, leave clears storage | MSG-10, 11, ROOM-12, AT-09 |
| FT-15 / M / H/F<br>P04-M01-T02 / IB | Try 10 MB and 30 s video boundaries, oversized and disguised media and upload interruption. | Browser checks duration. Server checks size and signature. No partial message. | MED-01–03, 05, AT-12 |
| FT-16 / O, M / H/F<br>P04-M01-T03 / IB | Download, blur, expire, revoke access | No bytes before tap, expiry shown | MED-04, 08, 09, 14, MSG-06, AT-19 |
| FT-17 / M / H/F<br>P04-M02-T01 / D | Record, preview, cancel, send, deny permission | Controls work, microphone released | MED-06, 07, AT-12 |
| FT-18 / O, M / H/A<br>P04-M02-T02 / BD | Try empty, offline, cancel and confirm. Check warnings and Hindi and emoji output. | No event if blocked. Explain persistent copy and bypass. Acknowledge named notice first. Use §11 placeholders. | MED-10–13, AT-13 |
| FT-19 / O, M / A/F<br>P02-M02-T03 / UB | Idle, background, refresh and stop client timers. Use Lock. | 20 s warning never extends time. Lock cannot be bypassed. | AUTH-08–10, UI-07, TR-04, AT-10, 18 |
| FT-20 / U, O, M / H/F<br>P02-M02-T04 / BD | Touch and Esc on Lobby, Waiting, Settings, Chat and Locked. Try overlays, IME, offline and Back. | Ignore composing Esc. Otherwise hide and clear, cancel pending join, end session and replace page. Finish offline logout before display. | AUTH-11, 12, ROOM-17, AT-11 |
| FT-21 / O, M / F<br>P07-M01-T02 / I | Restart or allow server to sleep | Closure, cleared storage, Lobby | NFR-06, AT-15 |
| FT-22 / U / A<br>P06-M01-T01 / BD | Install, start offline, lose connection in Chat, lock, retry, update and wake server. | Only authorised open chat visible until lock. No queued sends. Check access before restore. | UI-09–12, MSG-04, 09, AT-14, 17, 22 |
| FT-23 / M / H/A<br>P05-M01-T02 / BD | Themes, effects, reduced motion, 320 px, keyboard, screen reader | Usable and accessible | UI-01–08, AT-17, 22 |
| FT-24 / O, M / F<br>P03-M02-T02 / IB | Open second tab, leave as owner, logout offline | Newest active, cleanup completes | ROOM-12, 13, 16, AUTH-05, 12 |
| FT-25 / U / F<br>P06-M02-T01 / R | Inspect database, logs and caches | No chat content | NFR-01, 02, 08, AT-14 |
| FT-26 / O, M / H/F<br>P06-M02-T02 / LD | Load run A: 50 rooms of 2 users (100 users), 30 minutes, browser support check | Targets measured, no lost or duplicate text | NFR-03-05, 07, AT-16, 17 |
| FT-27 / O / H<br>P06-M02-T02 / L | Load run B, separately: 10 rooms of 10 users (100 users), 30 minutes | Targets measured, no lost or duplicate text | NFR-03-05, AT-16 |
| FT-28 / U / F<br>P03-M01-T02 / IB | While pending, double tap, request another room, create a room, then Cancel, Lock, Logout or Quick Exit | Block duplicates. Lock preserves expiry. Cancel ends request. Exits also end session. | ROOM-06, 17, AUTH-09, 11, AT-11, 23 |
| FT-29 / U / F<br>P03-M01-T02 / I | A: one user makes a 6th phrase attempt, separately, several users on one IP make a 21st. B: after resetting limits, six different users each try once for the same room within 2 minutes | A: RATE_LIMITED with retryAfter. B: the 6th pending request gets REQUEST_LIMIT, not RATE_LIMITED | AUTH-13, ROOM-06, AT-05, 21 |
| FT-30 / U / H/F<br>P02-M03-T01 / I | Reset through local test mail, force SMTP failure | Mail arrives, neutral reply on failure | AUTH-06, TR-03, AT-20 |
| FT-31 / U / H<br>P01-M01-T02 / R | Set up on a clean computer without Docker | App and tests run with free services | NFR-09, TR-30, AT-24 |
| FT-32 / M / H/F<br>P03-M03-T01 / UB | For English, Hindi and emoji: send exactly 2,000 and then 2,001 code points, through the app and directly to the server | 2,000 accepted and 2,001 rejected by frontend and backend, multi-code-point emoji count each code point | MSG-01, TR-12, AT-25 |

### Schema §23 backend tests

| Test, task and type | Fixture or operation | Expected outcome | Failure and exit check |
| --- | --- | --- | --- |
| BT-01 Schema validation<br>P01-M02-T01 / U | Shared Zod schemas. Wrong type or field, 14/15 code points, 72/73 bytes, padded or common password, spaced and hyphenated phrase, alias lengths, controls, unsafe invisibles, bidi, lone surrogates and valid Indic and emoji sequences. | Preserve valid joins, tags and password spaces. Reject invalid input with VALIDATION_ERROR. Compare alias keys per SD-02. | Unknown or out-of-bound value accepted.<br>Require All rows of 9.1 covered |
| BT-02 Constraints and indexes<br>P02-M01-T01 / I | Parallel registration with case variants | One 201, rest EMAIL_IN_USE, indexes as in 6 | Two users or missing index.<br>Require Exact index list |
| BT-03 Session and TTL expiry<br>P02-M02-T01 / UI | Fake clock past 12 h and 120 s, TTL not yet run | 401 or 423, late report refused | Expired document grants access.<br>Require All refused independently of TTL |
| BT-04 Revocation and lock<br>P02-M02-T03 / I | Revoke or lock during activity, including manual Waiting lock, Quick Exit and expiry. | No further content. Lock preserves pending expiry. Exit cancels, revokes and clears. Expiry keeps the seat hold. | Any protected payload after gate change.<br>Require No leak in repeated runs |
| BT-05 Password reset<br>P02-M03-T01 / I | Reuse, 30 min, replaced link, mail failure, concurrent consume with sanitizeFilter, operator input and §9.1 failures. Pause login and unlock after compare and race reset through both deletions. | At most one valid use. Neutral forgot replies. Trusted expiry rejects stale tokens. No client operators. Changed hash deletes session and yields 401, no cookie. | Reuse, account disclosure or stale session survives.<br>Require All cases pass |
| BT-06 Authorization and isolation<br>P03-M02-T03 / I | Forge IDs and owner calls. Use correct, absent and wrong Origin on state changes, upgrade, polling POST, polling GET and same-origin GET /auth/me and /media/:id. Vary Sec-Fetch-Site on polling GET. | Keep isolation and session checks. Allow missing Origin on same-origin REST GET and only with same-origin fetch metadata on polling GET. Otherwise absent or mismatched Origin yields ORIGIN_FORBIDDEN. | Cross-room effect or incorrect Origin decision.<br>Require Zero successful forgeries |
| BT-07 Join limits and idempotency<br>P03-M01-T02 / UI | Each case starts with cleared limiter counters and no pending requests. 07a User limit: one user sends 5 well-formed wrong phrases (each JOIN_FAILED), then a 6th, the IP stays under 20. 07b IP limit: from one IP, 5 users send 4 wrong phrases each (20), then a fresh sixth user sends the 21st. 07c Pending cap: 6 different users, each under both phrase limits, request the same room with its valid phrase and distinct aliases. 07d Idempotency: a pending user repeats the request for the same room. | 07a: the 6th attempt returns RATE_LIMITED with retryAfter. 07b: the 21st attempt returns RATE_LIMITED with retryAfter, although that user is under the user limit. 07c: five become PENDING, the 6th returns REQUEST_LIMIT, not RATE_LIMITED. 07d: same requestId and expiresAt, no phrase attempt consumed. | RATE_LIMITED and REQUEST_LIMIT interchanged, one limit masking another, shared user and IP counters, a duplicate pending request.<br>Require 07a to 07d each pass on their own, in any order |
| BT-08 Join expiry and races<br>P03-M01-T03 / UI | Accept at 119.999 s and 120 s, 50 concurrent | Before succeeds, at deadline REQUEST_GONE | Capacity or pending cap exceeded.<br>Require INV-04 and INV-12 hold |
| BT-09 Join recovery<br>P03-M01-T03 / IB | Refresh, manual and idle lock, 30 s warning, each result, restart | Matches 13.3, original expiry | Status while locked or duplicate request.<br>Require Every row reproduced |
| BT-10 Queue and retention<br>P03-M03-T02 / UI | Away 1 and 6 min, 51 messages, leave | Bounded recovery and notices | Content after 5 min or queue above 50.<br>Require Statuses match 14.2 |
| BT-11 Duplicates<br>P03-M03-T01 / I | Lost ack and resend | Same seq, one message | Second bubble.<br>Require One message per ID |
| BT-12 Lifecycle and ownership<br>P03-M02-T02 / I | Modes, transfer, removal, leave, logout, reset, Quick Exit and 15 min locked or disconnected. Vary connection, lock and seniority. | One owner by §8.2, pending requests carried over or empty room destroyed. Removed user refused. | Ownerless or stale room.<br>Require INV-01, 05, 08 hold |
| BT-13 Upload reservation and budget<br>P04-M01-T01 / I | Parallel uploads, abort, lock midway | MEDIA_BUSY, bytes released | mediaBytes drifts.<br>Require Returns to zero |
| BT-14 Media boundaries and access<br>P04-M01-T03 / I | Each limit, limit+1, disguised file, outsider. Pair with FT-15 for 10 MB and 30 s video (duration browser only). | Only valid, 404 or 410 | Bytes to non-recipient.<br>Require All boundaries exact |
| BT-15 Export notice<br>P04-M02-T02 / IB | Repeat requestId, second export within 30 s. Exercise empty, offline, confirmation and delayed acknowledgement with FT-18. | One named notice before generation. Limit distinct requests. No event offline or empty. Verify warnings and placeholders with FT-18. | Duplicate notice.<br>Require As specified |
| BT-16 Unicode text<br>P03-M03-T01 / UB | Shared Zod text and UI counter with English, Hindi and composite emoji at 2,000 and 2,001 code points, blank text and lone surrogate (SEC-T-34) | Accept 2,000. Reject 2,001, blank and lone surrogate. Count each code point. | Client and server differ.<br>Require Identical results |
| BT-17 Rate limits<br>P02-M01-T02 / IL | Separate keys for each limit. Fail 10 times per email across IPs within 15 min. Exercise 30 handshakes/IP, 30 room actions/user and 1,000 mixed acknowledgements/user each minute and 4 bcrypt jobs plus 20 waiting. | Delay further logins by 1, 2, 4 … s up to 30 s without lockout. Refuse excess work safely. Use 429 or RATE_LIMITED with retryAfter for caller limits. | Cross-key effect.<br>Require All limits in 17 |
| BT-18 Privacy inspection<br>P06-M02-T01 / IR | Unique strings and files | Absent from DB, logs, disk, caches | Any match.<br>Require Zero matches |
| BT-19 Error catalog<br>P05-M01-T01 / IB | Trigger every code | Envelope, status and code as in 18 | Stack trace or echo.<br>Require All codes covered |
| BT-20 Restart and failure<br>P07-M01-T02 / I | Restart, database down | Closure, fail closed | Content recovered or access granted.<br>Require All clients reach Lobby or lock |

<a id="section-11"></a>

## 11  Operational handoff and first coding brief

### Privacy and operational limitations

| Risk and planning impact | Mitigation and fallback | Owner and evidence |
| --- | --- | --- |
| Single-process interruption. Sleep or restart destroys rooms, join state, media and queues. | Observe restart as loss, clear client state and explain closure. A surviving account or session grants no room membership. Do not promise uptime or recover lost conversations. | V-712, BT-20 |
| Honest privacy boundary. Server RAM, device tools and browser history remain accessible in some circumstances. | Explain server readability and the absence of end-to-end encryption. Recovery text remains while locked. Browser restore or tab duplication may copy it. Disclose screenshots, downloads, persistent PDF copies, false activity and bypassable notices. | V-511, AT-14 |
| No persistent storage or network at Quick Exit. A blocked browser store may prevent the marker surviving a closed page. | Hide and clear immediately, attempt logout and preserve the available pending state. Test the combined offline, storage-denied and page-close case. Do not claim revocation without evidence. Escalate any failure of AUTH-12 before release. | V-224, SEC-T-26 |
| Look-alike identities, room removal and modified clients. | Show identity caution. Preserve contextual Unicode. A removed person may register another account. Recommend owner regeneration after removal. Do not silently regenerate or create an administrator role. | V-311, SEC-T-32 |
| Memory and network constraints on a proposed host. | Measure upload overhead separately. Bound all retained maps and explicitly exercise exhaustion. Review swap, snapshots and proxy disk behavior. Document uncontrollable limitations. Do not assume a free plan can sustain the load. | V-622, SEC-T-18 |
| Limited codec and export portability. | Probe Android and iOS media combinations, GPS removal and video disclosure. Exercise CSP, fonts and long PDF blocks. Expose supported errors. Escalate an incompatibility before choosing any substitute. | V-421, V-422 |
| Performance and operating dependencies are unknown. | Keep OD-01–03 open until needed. Record verified versions, cost, hardware, egress and terms. Keep mail local if restrictions prevent real SMTP. No target sign-off based only on local data. | V-721, SEC-T-41 |

### Conditional deployment review

The release owner selects the environment and authorizes any external checks before they occur. Record hostname, network boundary, certificate handling, exact trusted hops, single-process behavior, restart policy and resource headroom. Check TLS redirection, WebSocket and polling POST/GET, multipart size, disk buffering, logs, cache directives, forwarded addresses and header preservation.

Confirm non-root execution where controlled, restricted administrative access, narrow database network access, least-privilege credentials, index creation, account backup and restore. Verify real mail sender, STARTTLS or implicit TLS, port reachability and SPF, DKIM and DMARC where applicable. No email API substitution without an owner decision.

Monitor only health/readiness, counts, memory, timings, codes and random request IDs. Never include aliases, chat text, cookies, email, private URLs, tokens, bodies or filenames. On exposure contain, preserve safe evidence, rotate secrets, invalidate sessions and tokens, patch, add regression coverage and coordinate notifications. A rollback must not reinstate revoked credentials.

The handoff includes candidate hash, configuration names and owner, platform constraints, rollback target, activation and stop criteria, G7 evidence and residual-risk sign-off. An approved manual release is separate from preparation. After smoke checks repeat the supported core suite on the approved deployment. No scheduled or automatic release.

### First coding handoff for Codex

Wait for a separate coding instruction. Then begin with P01-M01-T01 only. Read the eight inputs on the first page of the scope section, especially Security §§4–6, 13–16 and 21–23, Schema §§9–11, 18 and 20, TRD §§2–6 and 17 and the UI/UX design system. Record the real repository root, instructions, branch, baseline status and any pre-existing application files. Do not copy the mock application into production.

| P01 milestone | Deliverables and stop condition |
| --- | --- |
| P01-M01 | Reviewed package inventory, pinned workspace, initial lock and clean-install proof. Local database and mail, validated example configuration, loopback verification and setup notes. Stop on a conflicting existing repository, unverifiable dependency floor or secret exposure. |
| P01-M02 | Shared 13/17/12 transport roster, 27 error definitions, validation parity corpus, minimal HTTP and browser shells, safe headers, safe logging, approved primitives and no protected placeholder data. Exercise malformed input and unavailable database before connecting auth. |
| P01-M03 | Run the actual clean-install, lint, format, type, unit, integration, build, browser, coverage, dependency and secret checks defined in §03. Capture the G1 cases and evidence. Stop at the P01 handoff. Never proceed past a failed gate or start P02 under a P01-only instruction. |

### Transition checklist

| Boundary | Evidence required for the next handoff |
| --- | --- |
| P01 | G1 closes before durable account work. Deliver a clean local workspace and a content-free browser shell. |
| P02 | G2 closes only with the local reset race, denial, mail and database evidence. No conversation content yet. |
| P03 | Close G3 before message delivery and G4 before file handling. Exercise each change through the real local UI. |
| P04 | G5 requires media, export and cleanup evidence, including repeat runs. |
| P05 | Integrate all screens and review earlier gates. G6 remains open until the installed client is exercised. |
| P06 | Close G6 on the installed client, then finish regression and independent capacity checks before candidate freeze. |
| P07 | Local handoff may finish independently. G7 and publication remain conditional on a selected target, complete evidence and separate owner authority. |

At each boundary record the exact commit, changed modules, source IDs, task and subtask outcomes, real commands and dates, safe artifacts, gate decision, unresolved risks with owners, rollback reference and the next eligible task. State which scenarios were unavailable and why. Reopen dependencies touched by a change. A local candidate can be handed off with target checks explicitly blocked.

<a id="section-12"></a>

## 12  Coverage audit

These counts measure task and scope assignments. The 127 HTML views overlap the 16 screens. Each task remains open until the required evidence exists.

| Source group | Rows | Assigned | Interpretation |
| --- | --- | --- | --- |
| Tasks and local cases | 44 | 44 | Seven phases, 17 milestones and 132 ordered subtasks. Each task has a V case. |
| PRD requirements | 79 | 79 | 77 MVP rows and two deferred rows. Scope review only for MSG-13 and MSG-14. |
| TR / TD | 47 | 47 | 30 technical requirements and 17 decisions. TR-16 is deferred. |
| F confirmations | 12 | 12 | Preserve approved interaction rules. |
| Flow screens / edges / navigation | 70 | 70 | 16 screens, 37 edge cases and 17 map rows including the global exit. |
| Flow figures / TRD modules | 45 | 45 | 28 figure checks, nine browser and eight server responsibilities. |
| Prototype views | 127 | 127 | Distinct simulated picker keys. No claim of visual or functional testing. |
| UI components | 35 | 35 | Six groups. Sheet/Dialog is one inventory entry. Variants and interaction rows are additional checks. |
| Entities / fields / index rows | 41 | 41 | 17 stores, 17 durable fields and seven listed index entries. The RAM field ledger is separate. |
| Invariants / state changes | 59 | 59 | 12 invariants and eight state tables. Reject unlisted transitions. |
| REST / client / server | 42 | 42 | 13 REST operations, 17 client events and 12 server events. |
| Errors / race cases | 43 | 43 | 27 codes with failure handling and 16 concurrent or fault scenarios. |
| Security controls | 95 | 95 | Each links to a task, test and gate. Baseline controls need no invented risk. |
| Threats / gates | 42 | 42 | 35 risk cards and G1–G7. G7 remains conditional. |
| AT / FT / BT | 77 | 77 | 25 product, 32 flow and 20 backend cases including four BT-07 subcases. |
| SEC-T / load | 43 | 43 | 41 defensive cases and two independent 30-minute profiles. All planned. |
| Decisions / findings | 34 | 34 | Q1–9, D-01–05 and SD-01–10 retained. DR-01–07 reconciled. OD-01–03 stay open. |

The figure review covered TRD architecture and lifecycles, Flow 1–28, Schema relationships and sequences, both Security figures and three UI/UX figures. Use the originals for detail.

Open evidence includes package review, Quick Exit with storage denied, device codecs and accessibility, both load runs and host controls. No application test or release has taken place.
