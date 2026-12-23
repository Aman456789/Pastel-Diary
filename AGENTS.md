# Pastel Diary — project instructions

These instructions apply at `C:\Pastel Diary\`. This file grants no coding or deployment permission.

## Read-only preflight

Start every session with a report. It **MUST** cover all three checks before any edits.

1. Actual root, Git status if available, user changes and loaded global, root and scoped instructions. Check applicable `AGENTS.md` and `AGENTS.override.md` files at every edit location. Preserve valid instructions.
2. Actual `documentation/` filenames with extensions, readable versions and missing inputs. Confirm names on disk, including any plan suffixes. Never create a copy to satisfy a missing reference. Check both plans for parity. Read the Security Specification before coding, especially the applicable controls, gate and §23. Read relevant source sections, tables and figures.
3. Authorized phase, milestone and task IDs, prerequisite results, gate, expected files and verification evidence. **Stop** if the owner has not authorized coding or a material dependency is unresolved. Only after initial coding approval begin with `P01-M01-T01`.

Run local commands from the root. Reuse `frontend/`, `backend/` and `documentation/`. DO NOT create duplicate `client/`, `server/` or `docs/` trees. Defer `shared/`, `e2e/`, `load/` and other proposed directories until authorized tasks require them.

## Source authority

Use the latest approved decision per domain. Design approval alone never authorizes coding. Preserve Q1–Q9, D-01–D-05, SD-01–SD-10 (option A) and DR-01–DR-07. For material conflicts affecting scope, security, storage, authorization or behavior, stop affected work. Cite both sections and IDs, explain impact and ask the owner once with a recommendation.

| Project-relative source | Authority and lookup |
|---|---|
| `documentation/Pastel_Diary_PRD_v1.4.docx` | Product behavior and priority §§4–9, acceptance §13, completion and decisions §§15–17. |
| `documentation/Pastel_Diary_TRD_v1.4.docx` | Stack and modules §§2–6, transport and lifecycle §§7–14, limits and tests §§15–20. Use corrected plan paths. |
| `documentation/Pastel_Diary_Application_Flow_v1.3.docx` | Roles, S1–S16 and journeys §§2–15. Edges, transitions, navigation and FT cases §§16–19. |
| `documentation/Pastel_Diary_Backend_Schema_v1.1.docx` | Defaults §1.7, entities, fields, indexes and invariants §§3–8, validation, contracts, cleanup, errors and races §§9–19, configuration and BT cases §§20–24. |
| `documentation/Pastel_Diary_Security_Specification_v1.1.docx` | Threats and mandatory controls §§3–17, tests, fixes and gates §§18–23, findings and decisions in Appendices A–B. |
| `documentation/Pastel_Diary_UIUX_v1.1.docx` | Local name for the approved UIUX_Handoff v1.1. Consult Design system and components, Responsive layout rules, Public contact details, Motion specification and Security UX rules. |
| `documentation/Pastel_Diary_Security_States_v1.1.html` | Visual comparison only. Simulated data and actions provide no security evidence. |
| `documentation/Pastel_Diary_Complete_Implementation_Plan.md` | Plan v1.0. Look up P01–P07 tasks, dependencies and exits here. Decisions and gates §§01–04, mappings §§05–10, handoff and audit §§11–12. |
| `documentation/Pastel_Diary_Complete_Implementation_Plan.docx` | Editable v1.0 review copy of the same plan. Check diagrams, tables and parity. |
| `documentation/Pastel_Diary_Change_Register.md` | Check corrections and decisions only. Adds no scope. |
| `documentation/Pastel Diary UIUX Images.pdf` | Supplementary visuals. Inspect only relevant pages when needed. |
| `documentation/Pastel_Diary_Project_Brief.docx` | Background only. Never restore superseded requirements. |
| `documentation/Pastel-Diary.pptx` | Historical presentation only. Never use it to establish current behavior or test results. |

## Task and approval boundaries

- Follow the 7 phases, 17 milestones, 44 tasks and 132 subtasks in dependency order. Implement only the authorized scope. Inspect actual code and dependencies. Trace each task’s A–C steps to requirement and SEC IDs, contracts, V and source tests, acceptance, evidence and recovery.
- Keep changes small. Preserve unrelated work. Follow Schema §§9–11 and 18 for all 13 REST routes, 17 client and 12 server events. DO NOT invent APIs, errors, roles or features. Reopen dependent checks after contract changes.
- Test with each change, review the diff, fix failures and rerun regressions. Never skip tasks silently. Avoid destructive Git operations. Commit or tag only when authorized, with IDs and a reversible checkpoint.
- Stay local and free-first with test mail and optional Docker. Before authorized installs verify current support, provenance, advisories and Security §16 floors. Commit reproducible lockfiles when authorized. Keep secrets in secure server configuration.
- DO NOT change scope or design, install tools, purchase, provision cloud services, configure real SMTP, domains or external infrastructure, or deploy without explicit approval. OD-01–OD-03 remain open.

## Security and privacy

- **Storage.** One Node process owns bounded RAM for rooms, joins, messages and attachments. MongoDB persists only User, Session and PasswordResetToken. Verify indexes at startup, reject expired records on access and sweep RAM within five seconds. Restart closes rooms. Never persist chat or media in server files, databases, logs or offline caches. Never log secrets or raw payloads. Disclose server readability. Never claim E2EE, zero trace, complete security or unmeasured capacity.
- **Access.** Use strict shared Zod schemas, `strictQuery` and `sanitizeFilter`. Reject client query objects. Derive identity, roles and recipients server-side. Check session, lock and applicable permissions on every REST action, handshake, event, emit and media transfer, including after awaits. Fail closed. Mutate room state synchronously. Allow multiple sessions but only the newest active socket.
- **Transport.** Require HTTPS/WSS outside HTTP localhost development. Keep secure polling. Require exact `APP_ORIGIN` on mutations, upgrades and polling POST. Allow missing Origin on same-origin REST GET and on polling GET only with `Sec-Fetch-Site: same-origin`. Reject mismatches. Enforce session-bound CSRF on protected POSTs. Hash fresh session IDs. Require HttpOnly, SameSite=Lax and Secure cookies (omit Secure only on HTTP localhost). Enforce 12-hour absolute expiry.
- **Credentials.** Registration and reset require ≥15 Unicode code points, ≤72 UTF-8 bytes, a local common-password blocklist and bcrypt cost 12. Never trim or truncate. Keep login errors generic and forgot responses neutral.
- **Reset.** Replace older tokens. Store only hashes. Consume once atomically within 30 minutes using `mongoose.trusted` only for the server-built expiry predicate. Revoke session gates, delete sessions, update password hash and delete sessions again. After login or unlock writes, re-read the hash. On mismatch delete that session and return 401 without setting a cookie.
- **Limits.** Enforce every independent counter in Schema §§10, 13, 17 and Security §14. After 10 login failures/email across IPs in 15 minutes, delay 1, 2, 4… seconds up to 30 without permanent lockout. Per minute default to 30 handshakes/IP, 30 room actions/user and 1,000 combined receipt/download acknowledgements/user. Bound bcrypt to four running and 20 queued. Enforce phrase limits separately, 5/user and 20/IP per 10 minutes.

## Room and content rules

- **Entry.** Show the four-word phrase once. Keep only its HMAC. Require owner approval. Check trimmed aliases at 2–24 code points with NFKC and case-folded room uniqueness. Reject controls, unsafe invisibles, bidi overrides/isolates and lone surrogates. Preserve valid Indic and emoji joiners and emoji tags. Atomically recheck owner, expiry, bans, alias and capacity (2 or 10 including held seats). Enforce owner-only controls. Ban removed members for the room lifetime. No global admin.
- **Waiting.** One pending join per user, five per room, two minutes. Warn with 30 seconds left. Lock, refresh and disconnect preserve expiry. Retain final results up to 15 minutes. Authenticate, unlock and try membership resume before join-status recovery. Only current membership grants entry.
- **Ownership.** Hold seats 15 minutes on disconnect, lock or session expiry. Logout and reset remove the seat and cancel requests. Preserve manual transfer. On owner departure transfer ownership and pending requests to the longest-standing connected, unlocked active member, otherwise the longest-standing remaining member. Destroy empty rooms.
- **Delivery.** Enforce nonblank text up to 2,000 Unicode code points on both sides. Render text only. Deduplicate by room, sender and message ID. No pre-join history. Replay in sequence, disclose gaps and bound queues to 50 items and five minutes per recipient. Count departures before receipt as undelivered. Track downloads separately.
- **Media.** Follow Schema §§9.2 and 15. Reserve RAM before reading (two concurrent uploads, 256 MB default total, 20 MB undownloaded per recipient). Verify authorization, type, signature and size server-side. Release reservations on every exit. Images and voice ≤5 MB, video ≤10 MB. Browser duration checks cover 30 s video and 120 s voice. Re-encode images, disclose retained video metadata, blur visuals and serve on eligible recipient request only. Expire staged files at two minutes and sent files at five. Stop microphones and revoke URLs on cleanup.
- **PDF.** Disable empty or offline export. Warn of permanent copies and bypassable notices. Confirm and await `export:start` acknowledgement of the named room notice before generation. Exclude hidden media by default. Follow MED-12–13 for placeholders, image consent and Hindi/emoji.

## Interface and privacy actions

- Preserve **A Bound Notebook**, roomier bubbles, Day/Midnight tokens, Lucide icons and approved motion. Self-host Newsreader, Noto Sans and Noto Sans Devanagari. Use reusable components and server-authoritative state. DO NOT ship prototype logic, inline shortcuts or weakened CSP. Keep “Contact Aman Sharma” and `amansharmama06@gmail.com` on account forms/results and in Settings.
- Cover S1–S16 and plan §08, including loading, skeleton, empty, processing, errors, permission denial, approval, warnings, lock, expiry, offline/reconnect, media and export. Preserve phone layouts from 320 px, tablet and desktop, safe areas, 44 px targets, keyboard support, focus return, labels, contrast and reduced motion.
- Warn 20 seconds before idle lock. Hide protected content at 120 seconds and recheck before foreground display. Enforce the independent server guard in Security §8 (locked flag or over 120 seconds since accepted activity). Only genuine input, recording and playback count. Neither warning blocks or extends time. Allow manual Lock on Waiting. Require password unlock.
- Keep touch Quick Exit on Lobby, Waiting, Settings, Chat and Locked. Capture Esc through overlays except during IME composition. Keep visible Close controls. Immediately hide content, stop capture, release URLs, clear chat and join markers, mark logout pending, attempt CSRF-protected keepalive logout and replace the page with Wikipedia without waiting. Cancel pending joins. After offline exit, finish pending logout before protected display (204 or already-invalid 401). Keep the barrier on network failure.
- Cache only versioned static assets. Never queue offline sends. Only authorized open chat stays visible offline until lock or access loss. Cold offline, locked, error and unauthorized views reveal nothing private. Limit `sessionStorage` to recovery text (latest 200 messages or about 1 MB) and pending request ID. Clear per Security §12. Reauthorize before restoring.

## Verification and gate ownership

Use Security §§18–23 and plan §04 for mandatory controls, test IDs, evidence and remediation. Gate by capability.

| Gate | Capability | Exit task |
|---|---|---|
| G1 | Foundation and environment | P01-M03-T01 |
| G2 | Database and authentication | P02-M03-T03 |
| G3 | Rooms and socket authorization | P03-M02-T03 |
| G4 | Messaging and expiration | P03-M03-T04 |
| G5 | Media and PDF | P04-M02-T03 |
| G6 | PWA and integrated frontend after P05 | P06-M01-T02 |
| G7 | Final testing on an approved target | P07-M02-T01 |

- Run applicable unit, integration, browser, negative security, boundary, race, resource and regression checks. Inspect logs, stores and caches. Test keyboard access, screen readers, responsive layouts and codecs on supported browsers and real Android and iOS devices. Repeat shared tests at integration. Never credit untested surfaces.
- Run LT-A (50 rooms of 2) and LT-B (10 rooms of 10) separately for 30 minutes each with 100 users. Measure plan §04 targets with isolated test settings. Never bypass production safeguards.

## Evidence, checkpoints and stopping

- Treat commands as proposed until scripts and tools exist. Separate current observations, planned, blocked, deferred and tested outcomes. Record IDs, actual commands or steps, date, commit, environment, expected and observed results and redacted evidence. For unavailable checks report attempts, blockers, residual risk and follow-up. Never invent paths, versions, results, compliance or deployment status.
- A failed quality or security gate, missing required evidence or open Critical/High finding blocks progression. Fix the cause, add regression coverage and rerun affected checks and gates. DO NOT weaken safeguards for passing tests. G7 grants no deployment approval.
- After each implementation milestone and before a detectable limit, update one concise progress Markdown in `documentation/`. Reuse the existing record if present. Include completed IDs, changed files, decisions, checks, evidence, blockers, gate status and exact next eligible task. At scope end report completed tasks, these items and open failures. **Stop and await owner approval for the next scope or phase.**
