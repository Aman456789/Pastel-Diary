# Pastel Diary change register

23 December 2026 · Documentation synchronization against PRD v1.4

**Scope.** The five Word revisions and one HTML copy reflect the correction list in Handoff (1), the answers in Handoff (2) and the remaining work in Handoff 5. Q9 approved the PRD 1.3, TRD 1.3 and Flow 1.2 design baseline subject to these corrections. The governing product document is the unchanged PRD 1.4. SD-01 through SD-10 retain option A. Hosting, mail provider and domain, budget and deadline decisions remain open under OD-01 through OD-03. The free-first constraint stands.

**How to read the status column.** “Matched” means the wording or contract was checked against the specified decision and related documents. “Rendered” means the affected Word layout was reviewed. “Planned” identifies an application or security check that has not been run. The HTML checks cover simulated states only. No application, device or security test result is claimed.

## Revised files and render record

| Document | Exact file | Pages | Word tables | Figures revised / total | Contents links verified |
|---|---|---:|---:|---:|---:|
| TRD | Pastel_Diary_TRD_v1.4.docx | 48 | 33 | 6 / 19 | 59 |
| Flow | Pastel_Diary_Application_Flow_v1.3.docx | 63 | 31 | 20 / 28 | 63 |
| Schema | Pastel_Diary_Backend_Schema_v1.1.docx | 52 | 92 | 8 / 20 | 93 |
| Security | Pastel_Diary_Security_Specification_v1.1.docx | 54 | 78 | 1 / 2 | 30 |
| UI/UX | Pastel_Diary_UIUX_Handoff_v1.1.docx | 20 | 21 | 1 / 3 | Heading-based navigation |
| **Word total** | **Five editable copies** | **237** | **255** | **36 / 72** | **245** |
| Prototype | Pastel_Diary_Security_States_v1.1.html | — | — | — | State checks only |

The unnumbered Schema and UI/UX sources use 1.1 for the revised copies. The HTML copy follows the UI/UX revision. Each Word copy retains its source structure and includes the new version and revision record. The checkpoint is `Pastel_Diary_Handoff_6.md`.

## Security design findings

Each row corresponds to Security Appendix A. Appendix B records D-01 through D-05. The status of the design correction is independent of the planned test.

| Document | Section | Requirement ID | Correction | Validation status |
|---|---|---|---|---|
| Security, Schema, TRD | Security §13 and R-34, Schema §§9.1 and 9.4, TRD §5.3 | DR-01 · D-04 · ROOM-04, ROOM-11, MSG-01 | Corrected the escaping finding. The original phrase splitter and text surrogate check already used single backslashes. Preserved both. Added the alias surrogate exclusion and context checks. The handoff’s 37 plain JavaScript checks used copied literals and re-created checks. They did not exercise the shared Zod schemas. | Source literals matched. SEC-T-34, BT-01 and BT-16 planned |
| Security, TRD, Schema | Security Fig. 2, TRD §§3.D and 9, Schema §11.1 | DR-02 · D-05 · AUTH-04 · SEC-RT-01 | Kept secure Socket.IO polling. Require exact Origin on WebSocket upgrade and polling POST. A polling GET may omit Origin only with `Sec-Fetch-Site: same-origin`. Reject any mismatch and retain session and lock checks. | Matched and rendered. SEC-T-06 planned |
| Security, TRD, Flow, Schema | R-04, TRD §§3.C–D and 12, Flow §4, Schema §§10.2, 10.7, 10.9, 19 and 22.1–2 | DR-03 · AUTH-07, AUTH-09 · SEC-AUTH-07 | Keep both session deletions around the password change. Login and unlock re-read passwordHash after writing the session. A mismatch deletes that session and returns 401 without a cookie. | Matched and rendered. SEC-T-04, AT-02, BT-05 and FT-03 planned |
| Security, TRD, Flow, Schema, UI/UX | New-password validation, registration and reset | DR-04 · D-02 · AUTH-01–02 · SD-10 · SEC-AUTH-04 | Require at least 15 Unicode code points and at most 72 UTF-8 bytes. No trimming or truncation. Apply the local common-password blocklist, distinguish errors and retain bcrypt cost 12. | Matched. SEC-T-36, AT-01 and BT-01 planned |
| Security, Schema, Flow, TRD | Schema §§4.3 and 10.9, Flow §4, TRD §12 | DR-05 · AUTH-06–07 · SEC-DB-04 | Keep atomic, single-use reset consumption. Use `expiresAt: mongoose.trusted({ $gt: now })` only for the server-built expiry comparison. Reject client query objects. Keep sanitisation and strict queries. | Literal and contract matched. SEC-T-13 and BT-05 planned |
| Security, TRD, Schema, Flow, UI/UX | Security §14, TRD §§9.4 and 12, Schema §17, Flow §4, UI/UX confirmed limits | DR-06 · D-03 · AUTH-13 | Record configurable per-minute limits of 30 handshakes per IP, 30 room actions per user and 1,000 receipt plus download acknowledgements combined per user. Default to four concurrent bcrypt jobs and 20 waiting. Tune by measurement. | Matched. SEC-T-20, SEC-T-33 and BT-17 planned |
| Security, TRD, Schema, Flow | Security Fig. 2, TRD §§3.D, 6.2, 8 and 8.2, Schema §§10, 10.4, 10.11 and 17, Flow §4 | DR-07 · SD-01 · AUTH-04 · SEC-API-04 | Same-origin REST GET may omit Origin. Require exact Origin on mutations. Reject any supplied mismatch with 403 ORIGIN_FORBIDDEN. Preserve protected POST CSRF and all applicable access checks. | Matched and rendered. SEC-T-06, AT-21, BT-06 and FT-10 planned |

## Technical requirements and application flow

| Document | Section | Requirement ID | Correction | Validation status |
|---|---|---|---|---|
| TRD | §§3, 5.3, 8.2 and 12 | AUTH-01, AUTH-07–09, AUTH-13 · D-01–03 | Aligned password, reset, session and error tables. Retained 5 login failures per email/IP pair, 50 per IP and 5 unlock failures per session per 15 minutes. After 10 failures per email across IPs in 15 minutes, delay subsequent login attempts by 1, 2, 4… seconds up to 30 seconds. No permanent lockout. | Matched. AT-01, AT-02 and AT-21 planned |
| TRD | §§5.3, 9.1 and 9.4, F6 | ROOM-04–07, ROOM-11 · AUTH-13 · C-06 · SD-02, SD-06 | Retained separate phrase limits of 5 per user and 20 per IP per 10 minutes. Check alias uniqueness again at approval. Added ALIAS_TAKEN to room:join-decide. Distinguish a pending-request cap from a rate refusal. | Matched and rendered. AT-03 and AT-21 planned |
| TRD | §§9.3, 10 and 11.4, F10, F15–16 | ROOM-06, ROOM-13, ROOM-15, ROOM-17 · AUTH-09, AUTH-11–12 | One pending request per user, five per room, two-minute deadline. Preserve the deadline through lock and recovery. Hold results in RAM for up to 15 minutes. Include reset among automatic transfer triggers and forward pending requests. | Matched and rendered. AT-06, AT-11 and AT-23 planned |
| TRD | §§11–14, F5 and F11 | AUTH-07–12 · MSG-03–05, MSG-09–11 · UI-07, UI-11 | Complete offline logout before restoring content. Verify expiry, lock and membership. Clear on revocation or expiry and release media. Show missed items on recovery. A leaver without acknowledgement counts as Not delivered for that recipient. | Matched and rendered. AT-07, AT-09–11 and AT-18 planned |
| TRD | §§5.3, 11, 13 and 18 | MSG-01 · MED-01–14 | Matched text counting, on-demand media, size and duration responsibilities. Block empty and offline export. Explain persistence and bypass. Wait for acknowledgement of the named notice and use the prescribed placeholders. | Matched. AT-12–13, AT-19 and AT-25 planned |
| TRD | §§18 and 20, contents and history | TR-01–30 · TD-01–17 · AT-01–25 · Q9 | Updated traceability, planned boundary and recovery cases, status labels and the revision entry. Reconciled REST errors with the Schema. | Rendered. All 59 contents destinations verified |
| Flow | §§1, 3–4 and 20.2, S1, S2, S4, S13 | AUTH-01, AUTH-04, AUTH-06–10, AUTH-13 · NFR-09 · Q9 | Matched password and login states, post-write checks, unlock and reset. Restored local or hosted MongoDB. Removed obsolete conflicts about lastSequence and an email API key. Retained provider-independent SMTP and local test mail. | Matched and rendered. FT-01–03 and FT-10 planned |
| Flow | §§3, 5, 6.1–3 and 18, S5, S7, S8, S9 | ROOM-04–07, ROOM-11, ROOM-17 · AUTH-09 · UI-07 | Show Cancel, Lock, Log out and Quick Exit on Waiting. Restore the original expiry or explain the server result. Enter Chat only with current membership. A same-room retry keeps the wait. Recheck owner, pending state, expiry, ban, capacity and alias. | Matched and rendered. FT-05 and FT-08 planned |
| Flow | §8.1 and §17.2, Fig. 14 | ROOM-12–15 | On leave, logout, reset, Quick Exit or seat expiry, choose the longest-standing connected and unlocked active member, otherwise the longest-standing remaining member. Preserve confirmed manual transfer, the 15-minute seat and pending cards. Destroy an empty room. | Matched and rendered. FT-11 planned |
| Flow | §§3.12 and 9–11, S12 | MED-01–05, MED-10–14 | Check 10 MB and 30 s video boundaries with browser duration checks. Explain PDF persistence and bypass before confirmation. Await the room notice acknowledgement, exclude hidden media by default and show placeholders in Journal_Memory.pdf. | Matched and rendered. FT-15 and FT-18 planned |
| Flow | §§4, 6.3, 12–14, 17–18, S5, S7, S8, S13, S14, S15, S16 | AUTH-08–12 · UI-07, UI-11 · MSG-04, MSG-09 | Warn with 20 s left before idle lock and 30 s before request expiry. Warnings never block, count as activity or extend either deadline. Quick Exit cancels a pending join and ends the session. Recheck access on reconnect. Never queue sends. | Matched and rendered. FT-19–20, FT-22, FT-24 and FT-28 planned |
| Flow | Wireframes, sequences, state charts, navigation, tests and audit | F-01–12 · FT-01–32 · Q6–9 | Revised Figs. 1–3, 5–12, 14, 17–19, 22–24 and 27–28. Kept caption numbering, corrected S7 recovery destinations and matched the test references and revision label. | All 28 captions verified. All 63 contents destinations verified |

## Backend schema and security controls

| Document | Section | Requirement ID | Correction | Validation status |
|---|---|---|---|---|
| Schema | §§1, 2.1, 4.3, 9.1 and 9.4 | SD-01–10 · AUTH-01, AUTH-06 · ROOM-04, ROOM-11 | Aligned the decisions table, trusted expiry, Unicode and password predicates. Keep the original separator and text expressions. Trim aliases to 2–24 code points and compare NFKC forms case-insensitively. Reject controls, lone surrogates, unsafe invisible and bidi override characters. Keep valid Indic and emoji joiners and valid emoji tag sequences. | Matched and rendered. BT-01 and BT-16 planned |
| Schema | §§10–12, 17–19, 22.1–2 | API-01–04, API-07, API-09, API-11 · AUTH-03–09, AUTH-13 | Synchronized REST access, method-specific Origin, errors, unlock and password rechecks. Preserved both reset session deletions, token expiry and locked-session rules. Matched the session diagram and concurrency table. | Matched and rendered. BT-04–06 and BT-17 planned |
| Schema | §§8.2, 11–13, 16, 22.3–4 and 22.8 | C-02–06, C-10 · ROOM-06–07, ROOM-13, ROOM-15, ROOM-17 · AUTH-11–12 | Aligned pending and terminal states, order of checks, ALIAS_TAKEN, manual Lock, logout and exit cancellation, seat hold, transfer order and result recovery. Retain original expiry and release protected state when access ends. | Matched and rendered. BT-07–09 and BT-12 planned |
| Schema | §§11.3, 14–16 and 23 | C-14–17 · MSG-01, MSG-03 · MED-02, MED-04, MED-10–14 | Separate receipt and download. A departed recipient without acknowledgement loses only that copy. Check text boundaries on both sides. Retain on-demand download, browser duration checks and server size and signature checks. Require named notice acknowledgement for eligible exports. | Matched. BT-14–16 planned |
| Schema | §§2.1, 12.1, 12.3, 22–24 and history | INV-01–12 · API-01–13 · C-01–17 · S-01–12 · BT-01–20 | Reconciled architecture, session, membership and five sequence figures. Updated planned cases, cross-references, coverage and revision labels. | Eight revised figures reviewed. All 93 contents destinations verified |
| Security | §§4–9, 14 and 18 | SEC-FE-05–07 · SEC-AUTH-04–05, SEC-AUTH-07 · SEC-SES-04–06 · SEC-RT-01 | Matched password and account delay controls, reset race, absolute expiry, idle lock, transport and volume controls in the repeated requirements, risk cards and test matrix. Kept account errors generic. | Matched. SEC-T-01, SEC-T-04, SEC-T-06–07, SEC-T-20, SEC-T-33 and SEC-T-36 planned |
| Security | §§10, 13 and 18 | SEC-ROOM-04, SEC-ROOM-07–09 · R-09, R-11–12, R-15, R-32, R-34 | Synchronized request and ownership controls. Distinguish unsafe input from the remaining look-alike risk. Replaced the erroneous escaping diagnosis with the actual source evidence and the outstanding shared-schema checks. | Matched. SEC-T-09, SEC-T-11–12, SEC-T-32, SEC-T-34 and SEC-T-40 planned |
| Security | §§4, 8, 11–12 and 18 | SEC-FE-06 · SEC-MSG-09 · R-25–27 · AUTH-11–12 · UI-11 | Matched pending logout, protected-screen cleanup, offline visibility and export notice controls. Separate a persistent file and the possibility of bypass from what the server can enforce. | Matched. SEC-T-25–27 planned |
| Security | §§18–23, Appendices A–B and history | R-01–35 · SEC-T-01–41 · DR-01–07 · D-01–05 · G1–G7 | Reconciled risk and control references, documented all seven design findings, recorded confirmed decisions and preserved all gates. Updated version, contents and revision entry. | 95 control IDs matched the traceability matrix. All 41 tests marked Planned. All 30 contents destinations verified |

## Developer handoff and prototype

| Document | Section | Requirement ID | Correction | Validation status |
|---|---|---|---|---|
| UI/UX | Typography and icons, screen inventory, navigation figure | UI-01–07, UI-09 · Q6, Q8 | Retained both themes, tokens, icons, motion, responsive rules and public contact details. Specified self-hosted Newsreader, Noto Sans and Noto Sans Devanagari. Added the missing touch exits and Waiting actions to navigation. | Rendered. Approved visual elements and contact details compared |
| UI/UX | Interaction rules, security screen states, confirmed decisions | AUTH-01, AUTH-07–13 · ROOM-06, ROOM-11, ROOM-13, ROOM-17 · D-01–05 | Matched password feedback, delay and alias errors. Show Quick Exit on Lobby, Waiting, Settings, Chat and Locked. Keep visible Close and ignore Esc during IME composition. Immediately hide content, stop capture, clear local data, mark logout pending, send logout and replace the page with Wikipedia. Lock preserves the pending request. | Matched and rendered. AT-11, FT-20 and SEC-T-26 planned |
| UI/UX | Privacy and device constraints, Back and refresh, state behaviour, accessibility | UI-07, UI-10–11 · AUTH-08–12 · MSG-04–05, MSG-09–11 · Q7 | Keep cold offline, locked and unauthorised views clear. Only a previously authorised open chat may remain visible offline until lock or loss of access. Complete pending logout and verify server state before recovery. No offline queue. Document the two warnings and the WCAG 2.2.1 security-timeout exception. | Matched and rendered. AT-10, AT-18 and AT-23 planned |
| UI/UX | Interaction rules, screen states and QA checklist | MSG-01, MSG-03 · MED-01–14 | Count every code point, including composite emoji, near 2,000. Show mixed delivery accurately. Retain 5 MB images, 10 MB and 30 s video, 5 MB and 2 min voice, on-request Download or Play, blur and cleanup. Disable empty and offline export and explain the named notice, bypass and placeholders. | Matched and rendered. AT-12–13, AT-19 and AT-25 planned |
| UI/UX | Security tests, change log, developer handoff | Q1–9 · OD-01–03 | Replaced outstanding questions with the confirmed decisions. Distinguish fictional examples and earlier prototype checks from application tests. Retain open provider, budget and deadline choices. | Rendered. Heading structure and links retained |
| Prototype | Picker and eight dependent boards | AUTH-01, AUTH-08–13 · ROOM-11, ROOM-17 · UI-07, UI-11 · MSG-01 · MED-10–11 | Corrected the obsolete 10-character rule. Added the missing error, delay, timeout, waiting Lock and touch exit states. Aligned counter, offline export and privacy messaging. Kept the supplied visual design and contact details. | Bundle and state checks completed. Browser appearance unverified |

## Validation record

- **Document integrity.** All five DOCX packages opened successfully. Compared package parts and counts of tables, figures, sections, bookmarks and hyperlinks against each source. Changes were confined to the main document and affected embedded figures. Rendered the five copies and inspected affected pages. The four contents lists have no unresolved page references.
- **Identifiers.** Checked 79 PRD requirement IDs across ROOM, AUTH, MSG, MED, UI and NFR. Checked the 25 AT, 30 TR, 17 TD, 12 F, 32 FT, 20 BT, 13 API, 17 client-event, 12 server-event, 12 invariant and 10 SD identifiers. Checked 35 risk IDs, 95 control IDs and 41 security test IDs. No unknown numbered references remained in the checked families.
- **Prototype scope.** Verified the shared 127-state inventory in the picker and eight dependent boards. Inspected 14 representative simulated states and compared styles, font declarations, media queries, animation definitions, icon view boxes and public contacts with the supplied copy. Chromium was unavailable for visual inspection of the revised HTML. No browser or device result is inferred.
- **Test status.** AT, FT, BT and SEC-T cases remain planned. The earlier 37-check evidence is attributed to the handoff. This register records document review only.

## Unchanged documents and source files

All 12 supplied originals matched their initial checksums after synchronization.

| Original | Disposition |
|---|---|
| Pastel_Diary_PRD_v1.4.docx | Complete governing document, unchanged |
| Pastel_Diary_Project_Brief.docx | Merged brief, unchanged |
| Pastel Diary.pdf | Historical reference, unchanged |
| Pastel_Diary_Handoff (1).md | Full correction plan, unchanged |
| Pastel_Diary_Handoff (2).md | Confirmed Q1–Q9, unchanged |
| Pastel_Diary_Handoff_5.md | Prior progress checkpoint, unchanged |
| Pastel_Diary_TRD_Final.docx | Original retained. Separate TRD 1.4 copy |
| Pastel_Diary_Application_Flow_Final.docx | Original retained. Separate Flow 1.3 copy |
| Pastel_Diary_Backend_Schema.docx | Original retained. Separate Schema 1.1 copy |
| security specification.docx | Original retained. Separate Security 1.1 copy |
| Pastel_Diary_uiux_security_update.docx | Original retained. Separate UI/UX 1.1 copy |
| Pastel_Diary_security_update.html | Original retained. Separate prototype 1.1 copy |

The historical PowerPoint was outside the supplied set and was left untouched. Documentation synchronization ends here.
