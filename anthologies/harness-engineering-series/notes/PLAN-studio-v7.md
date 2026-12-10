# Studio v7: cut-over only at parity, a security floor rebased on what is live, controls that are seeded failures

Date 2026-12-07. Author: Gatekeeper worker (item it_08f92ae3). Plan only: no code, no edits outside this file.
v7 is `PLAN-studio-v6.md` revised after round 3 of the committee returned REVISE (product, engineering, QA; verdicts in `notes\committee\v6-product.json`, `v6-engineering.json`, `v6-qa.json`; 7 blockers, 14 majors, 7 minors). Every blocker and major is fixed or rejected with evidence; every minor is applied or rejected with a reason. This plan carries only the round-3 table; the round-1 and round-2 tables are in v5 and v6. Derived from `notes\BRIEF-harness-ui.md` and research reports `R1` to `R6`. It replaces v6 and everything before it.

**What changed in one paragraph.** (1) **No cut-over to a smaller app**: a new slice V5 builds the Bots, Settings and Schedule screens, search, the palette and changed-file IDE links move before cut-over, and cut-over is gated by a parity table of today's features (6.7). (2) **Security rebased on what is live today**: OpenCode needs Basic auth, the agent shell's environment is scrubbed, secrets live in `%USERPROFILE%\.studio\secrets\`, and Studio writes and `/mcp` need a key (evidence 27 of 27). v7 adopts the live design (key in the login link, no one-time pairing, no CSRF header), requires the key on every `/api` read, adds a **protect-the-floor** criterion (the scrub plugin, config generator, launcher and auth code cannot be edited by a bot), and makes controls 45 and 46 seeded mutations that can still fail. (3) **Honest effort and first look**: first look is at about hour 21, on a stub; the first real-engine view is about hour 66; daily use starts at cut-over, about hour 152; build and verification hours are separate columns. (4) **QA**: baselines can be made inside a slice from a reviewer-signed step, so the pixel gate cannot deadlock; criterion 15 gets a collector at P1; R2 F8, F20 and R5 top-10 items 4, 9, 10 are mapped; every control is a named mutation; counts are computed and printed; "Done" says what it means under each owner answer.

**Read for this plan.** The three round-3 verdicts in full; v6 in full; `studio\OPENCODE-AUTH-EVIDENCE.md` in full; `studio\evidence\opencode-auth-2026-12-07T15-44-55\probes.json` (all 18 probe names and statuses) and `agent-shell-env.json` (79 variable names and the four secret flags, all false); R1 to R6, v3, the post-mortem, QOL-RESEARCH and the comps as read for v4 to v6. Not read by me this round: `studio\server.js` and the scrub plugin source (I rely on the evidence file and the engineering reviewer's line numbers), the Cognee key source, and any live port. Every reviewer claim about the live build (GET routes return 200 without a key, Cognee key location) is a probe in slice P0b, not a premise.

---

# 0. Committee response (round 3)

Ids are the round-3 reviewers' own: **P** product, **E** engineering, **Q** QA. Severity in brackets: BLOCKER, MAJOR, MINOR. Decision: **fixed**; **fixed (modified)** = done differently from the reviewer's wording, reason given; **rejected** = not done, reason and evidence given.

| Id | Reviewer's point (short) | Decision | Where in v7 and how |
|---|---|---|---|
| P-B1 [BLOCKER] | No slice builds Bots, Settings or Schedule, yet the old app moves to `/legacy` and is later deleted | **fixed** | New slice V5 (16 h) and criteria 49 (Bots), 50 (Settings), 51 (Schedule and Artifacts list); cut-over moves to the end of V5 and requires criterion 52, the parity table 6.7 |
| P-B2 [MAJOR] | Cut-over at C5 happens before search, palette and changed-file IDE links, which exist today | **fixed** | Body search moves to V3 (29b), the palette to V4 (33a), changed files with IDE links and artifact open to V2 (36a, 36c); parity gate (52, 6.7); cut-over is C6 at about hour 152 |
| P-B3 [MAJOR] | "First look at hour 16" is 22 by the plan's own sums; it is a stub; criterion 40 cannot pass at V1 | **fixed** | 7.1 and 7.2: first look is about hour 21 (P0a 8 + 3 verify + 10 of V1) and **on a stub**; first real-engine view C2 about hour 66; daily use at C6 about hour 152; said plainly in 7.2. Criterion 40 split: 40a (crawler, V1 on) and 40b (live plumbing, V2) |
| P-B4 [MINOR] | The user script skips first launch, creating or choosing a bot, an approval inside a real edit, Stop, an artifact; re-pairing is undescribed; timing unmeasured | **fixed** | Criterion 53 (first launch and re-login); script 6.5.1 gains steps 1 to 3 and 12 to 14; re-login instruction in 5.1 IG15; the cap is advisory until measured at C6 (7.0) |
| P-B5 [MINOR] | Row count is 53, not 52 | **fixed** | Counts are computed by script from the section 6 tables and printed in 0.1 and 7.0 (Q-B5 as well) |
| P-B6 [MINOR] | Gold-plating (i18n, NVDA, baselines, soak) must not block Release 1 or 1.1 | **fixed** | 7.0 and 7.2: no Release 1 or 1.1 gate depends on criteria 13, 37b, the soak, OpenAPI fuzz or the NVDA pass; they are Z-only. No new cuts made: the reviewer called the placement right |
| P-N1 [NOTE] | Record OpenCode's native `question` tool as the probed alternative to `ask_user` | **fixed** | I15 and R-18: P0b probes the native tool (R5 s1 row "Question tool" and R5 s8: client-type check unchecked); Studio's own tool stays the default because it is testable; adopt the native one only if the probe shows it blocks the run |
| E-B1 [BLOCKER] | Security baseline is stale against the live build; criterion 46 mismatches the live design; 45 and 46 controls cannot fail | **fixed (modified)** | Rebased on the evidence in 5.1 IG12, IG13, IG15, M17, M18, 9.1, R-16 and criteria 14, 45, 46. Modified: v7 adopts the live key-in-login-link design and drops one-time pairing and the CSRF header (SameSite=Strict plus the Origin check, and the limit stated); criterion 46 requires the key on every `/api` read, which is the one clause that fails today (reviewer measured 200 on 2026-12-07, a real RED proof); every other control is a seeded mutation (5.4.2) |
| E-B2 [BLOCKER] | Nothing protects the floor's own files; one approved edit re-exposes every secret | **fixed** | New IG16 and criterion 48, slice P0b: `edit` and `write` to floor files are `deny` (Appendix D), bash commands that name them are denied by tripwire (a bypassable aid, stated), a SHA-256 manifest `qa\floor-manifest.json` is checked at launch and by `verify-slice`, and a mismatch blocks new runs. A fix now in progress is verified by this criterion, not trusted |
| E-B3 [MAJOR] | Re-offer hole between P1 and E1: nothing collects output after the answer | **fixed** | 3.5 and P1 scope: a minimal **post-answer collector** at P1 polls the run's own session and reconciles when idle; E1 generalises it to the watchdog. Criterion 15 passes at P1 with it (Q-B2) |
| E-B4 [MAJOR] | `ask_user` cannot be non-blocking by contract; the stub ends its own turn | **fixed** | I15 and criterion 42: Studio enforces it by aborting the session when the `ask_user` tool part completes; the stub continues to call `bash` and the test asserts `bash` never ran. Control is that mutation |
| E-B5 [MAJOR] | Directory-scoping and `GET /api/permission/saved` are stated as measured but no research shows them | **fixed** | 3.3, 3.6, 9.1, R-2 reworded to "reported, P0b probes"; the design always passes `directory` (harmless if unscoped); criterion 17 asserts the saved-permissions route returns 200 with a list, and a 404 triggers an alternative test (no persisted allow in any OpenCode state file after restart) |
| E-B6 [MAJOR] | Effort not credible; verification hours missing; C1 arithmetic | **fixed (modified)** | 7.1 has build and verify hours per slice (about 328 h in total, 152 to cut-over); C1 at about hour 21. Modified: there is still no velocity data (R-19), so these remain estimates and the release line (7.2) is the real control |
| E-B7 [MAJOR] | `read` of the secrets folder untested; R3 says external directory default is allow, the evidence says ask; Cognee key source unknown | **fixed** | Criteria 44 and 45 test `read` of the secrets files on the scratch rig; P0b confirms where the running Cognee gets its key and criterion 45 adds "the Cognee key value appears in no tracked file" (control: add it to one) |
| E-B8 [MINOR] | Auto-allowed MCP tools have no caps; `hand_off` has no depth limit | **fixed** | Appendix D caps column and criterion 44: `remember` 2 KB per fact and 20 per run; `save_artifact` 1 MB and 10 per run; `ask_user` 3 per run; `report` once per run; `hand_off` only for `main` (depth 1), 3 per message, 10 open task threads |
| E-B9 [MINOR] | Slips (a) to (f) | **fixed** | (a) 9.1 "no password option" row replaced by the measured state; (b) I10 says the revert route is in `/doc` and has not been exercised (R5 s8); (c) I15 no longer says the question tool is not offered; it says unchecked; (d) R3 line 63 does contain "directory inference is best effort": the earlier row was wrong about R3; the plan neither quotes nor denies it; (e) counts computed; (f) line numbers: abort-on-close is at about `server.js` 625 and the auth block at 445 to 460 (R-13) |
| Q-B1 [BLOCKER] | Pixel-baseline deadlock: baselines only from user-signed checkpoints, but checkpoints follow the slices | **fixed (modified)** | 5.4 item 5, criterion 39, 7.0: a new view's baseline is made inside its slice by `make-baseline.ps1 --slice` after the Appendix B box check and a **non-builder reviewer's sign-off** (the committee's user-proxy packet), then a mutation proves it can fail; the user's checkpoint signature may reject it, which regenerates it. Modified: the user is not the only signer, as the reviewer suggested |
| Q-B2 [BLOCKER] | Criterion 15 at P1 has no mechanism to collect output after the answer | **fixed** | As E-B3 |
| Q-B3 [BLOCKER] | Controls 45 and 46 rest on a "today" the repo evidence contradicts; the plan read 60 of 342 lines of `probes.json` | **fixed** | As E-B1; v7 read all 18 probes and `agent-shell-env.json`; M17 and M18 "today" cells state the measured values; controls are mutations |
| Q-B4 [BLOCKER] | Row E-B4's evidence says OpenCode drops the pending request when Studio dies | **rejected** | Not what v6 says. v6's E-B4 row reads "OpenCode keeps the request and the busy session after Studio dies; a reply still runs the tool" and 3.5 says the same, matching R6 P2 (`R6-gap-probes.md` line 51: kept for the full 25 s watched; a direct reply ran the tool). The reviewed copy differs from v6 at that row. No change. Wording fixed in one place: R6 watched 25 s, so 3.5 says "for the 25 s watched", not "25 s or more" |
| Q-B5 [MAJOR] | The printed count is wrong | **fixed** | 0.1: counts computed by script from the tables |
| Q-B6 [MAJOR] | Body citations mix round-1 and round-2 reviewer ids; E-B6 and others have no row | **fixed** | Reviewer ids are removed from the body; provenance lives in the three round tables (v5, v6, v7) and the source columns cite research, evidence and post-mortem only |
| Q-B7 [MAJOR] | Criterion 40 and step 14 depend on the 9B calling `hand_off`; placed at V1 | **fixed** | 40b uses the explicit `@Builder` path (code, no model decision) and the server's 280-character fallback report, at V2; its control is a build that never posts the report |
| Q-B8 [MAJOR] | R2 F8, F20, R5 top-10 items 4, 9, 10, and bot-card labels unmapped | **fixed** | Criteria 6 (F8), 4(f) (F20), 36a (child sessions, item 4), 51 and 34 (scheduled runs with notifications, item 9), 33b (OpenCode `/command` list; skills browser is a default, unsigned cut, item 10); banned strings extended to bot-card labels; 6.6 lists every F number explicitly |
| Q-B9 [MAJOR] | Controls are test inputs, not seeded failures; "today's Studio" controls vanish at Z | **fixed** | 5.4.2: every criterion names a mutation kept in `qa\mutations\<id>.patch`; "today's Studio" is only the initial RED proof (UG1) |
| Q-B10 [MAJOR] | "Done" is unreachable while owner decisions are pending | **fixed** | 7.0: Done is defined per release and under each owner answer (images in or out, agent switch yes or no) |
| Q-B11 [MAJOR] | Timing: C1 at 16 vs 22; 20-minute cap unmeasured; "15 s engine down" not in R2 T4 | **fixed** | 7.2 hours; M13 is a target until measured at C6, then the cap is set by signed edit; the 15 s figure is R2 T6 (within 15 s), not T4 (10 s), cited correctly in M3 and criterion 5 |
| Q-B12 [MINOR] | The Q-B1 "rejected as moot" row is unverifiable and names the plant type | **fixed** | The v6 table is not carried; the one rejection in this round (Q-B4) is worded without naming a plant type |
| Q-B13 [MINOR] | (a) P0 listed as security slice; (b) line numbers; (c) hidden-tab mechanism; (d) 6 runs across 3 bots; (e) two silence numbers | **fixed** | (a) 5.5 names P0b; (b) R-13; (c) criterion 34 overrides `document.visibilityState` and dispatches `visibilitychange`, and the app must read it at fire time; (d) criterion 10 uses at least 4 stub bots; (e) 3.4 and limits: 30 s is the browser-to-Studio link, 45 s is the Studio-to-engine link, one number each in `limits.json` |

## 0.1 Counts

| Severity | Total | Fixed | Fixed (modified) | Rejected |
|---|---|---|---|---|
| Blockers (P 1, E 2, Q 4) | 7 | 4 | 2 (E-B1, Q-B1) | 1 (Q-B4: not what v6 says; verified against R6 P2 line 51) |
| Majors (P 2, E 5, Q 7) | 14 | 13 | 1 (E-B6) | 0 |
| Minors (P 3, E 2, Q 2) | 7 | 7 | 0 | 0 |
| Note (P-N1) | 1 | 1 | 0 | 0 |
| **All rows** | **29** | **25** | **3** | **1** |

Plan size now: **53 numbered criteria and 65 test rows** (computed from the section 6 tables by script; sub-letters such as 3a and 43b are clauses of one row, while criteria 29, 30, 33, 36, 37 and 40 are split into separate rows), **19 slices** (v6: 18) with build and verify hours (about 228 and 100), **7 checkpoints** (v6: 6), 4 appendices, and a seeded mutation for every criterion (5.4.2). Images and the agent-switch cut remain **pending owner decision**; "Done" under each answer is defined in 7.0.

---

**Citation form.** `R2 s3.4` = report R2, section 3.4. `R6 P1` = R6 probe 1. `R2 F3` = flaw F3 in R2's table. `R2-T5 (measured)` = a result measured in R2's lab; `chaos T5 (planned)` = test T5 in R2's planned chaos list (the two namespaces differ). `R3 IG9` = input gate 9. `v3 c8` = criterion 8 of v3.

**Fixed (from the brief and earlier work).** OpenCode 1.19.6 is the only engine. Cognee is the per-bot memory. The user's IDE owns editor, file tree, git panel, terminal and code search; Studio deep-links. No app ecosystem. Model answer quality is never a criterion. The live Studio (4321), OpenCode (4400) and Cognee (4477) are read-only for tests; every test runs on a scratch copy on spare ports.

**Honest limit stated once (applies to IG13, IG15 and 5.3).** Everything the agent's shell runs executes as the same Windows user as Studio and OpenCode. Hiding secrets from the shell's environment, keeping secret files outside every root, and authenticating Studio's write routes removes the **easy** self-approval and exfiltration paths (one `curl`, one `read`, one `echo $env:...`). It does not stop a determined same-user process that reads another process's memory or environment block. That needs the agent's shell to run as a separate low-privilege Windows user (R3 IG10); it is the named later item (9.2 R-6), and this plan makes no claim of a boundary against it.

---

# 1. Vision and what "industry leading" means

## 1.1 Vision

Studio is a self-hosted agent harness app for one person, used beside an IDE. The page opens on one main conversation. A message goes to a bot, by `@mention` or because the main assistant hands it off. The bot works in its own thread, inside its own git worktree when other work is running in the same folder, and posts one short, exact report back to the main chat. The Threads panel shows what needs the user, what is running and what is idle. The three things the user judged "intern" (no place to hold conversations, work lost on reload, no trust in what happens) are fixed in this order: **the run cannot be lost, nothing unsafe runs without a real gate, then the screen is rebuilt to the standard of the products it replaces.** Every claim of "done" is checked by someone who did not build it, by code first and by a blind committee second.

## 1.2 "Industry leading", as numbers and pass/fail tests

Each line is a gate in section 6. None judges model answers.

| # | Measure | Target | Today (evidence) | Source |
|---|---|---|---|---|
| M1 | Replies lost when the tab closes, reloads, or Studio is killed mid-run | 0 in the chaos suite T1 to T12 and in an 8-hour soak | Reload kills the run and drops 938 of 938 streamed characters (R2 T1, R6 P3) | R2 s5 |
| M2 | Time from reload to the live run showing again with its text so far | at most 1 s | never re-attaches | R4 P11 |
| M3 | Time from Studio process start (spawn) to every run having a true state (running, finished or interrupted with a reason); the port opens first and answers `recovering` | at most 10 s with the engine up (R2 T4), 15 s with it down (R2 T6) | thread shows `idle` with the user message unanswered (R2 T4) | R2 T4, T6 |
| M4 | Runs shown as `finished` while the engine is still busy, or `running` while the engine is idle, for more than 60 s | 0 | both reproduced (R2 T3a, T3b) | R2 I6 |
| M5 | Approvals a user cannot see or cannot answer (reload, restart, nested subagent, zombie) | 0 across the R6 P2 cases | all four cases fail today (R6 P2) | R6 P2 |
| M6 | Rows of the committed command corpus (Appendix C) whose observed result differs from the recorded expectation (deny, ask, or documented miss); and corpus commands that run with neither an ask nor an exact-match approval | 0; 0 | deny list is not on the live path at all (R3 s0 finding 1) | R3 s2.6 |
| M7 | "Always" replies that widen permission beyond the exact thing the user saw | 0 (the reply is never forwarded) | instance-wide and prefix-wide (R6 P1) | R6 P1 |
| M8 | axe-core violations, WCAG 2.2 AA tags, every view and every state | 0 | 0 on one view only (R4 s1) | R4 A1 |
| M9 | Initial JS gzip / LCP / INP / CLS | at most 300 KB / 800 ms / 100 ms / 0.05 | 140 KB total, 180 ms, not measured, 0.022 (R4 s1) | R4 s5.2 |
| M10 | 1,000-message thread: first paint at 4x CPU throttle; worst frame while scrolling | at most 1,000 ms; at most 50 ms | not measured | R4 P8 |
| M11 | Dead controls and banned strings found by the crawler | 0 | many (post-mortem table) | v3 c26 |
| M12 | User-flagged failures without a permanent regression test | 0 | no process existed | R3 PG9 |
| M13 | 20-minute user script run by a non-builder | 0 failed steps in the 20-minute user script (6.5), finished in at most 20 minutes; the separate resilience script also 0 failed steps | never run (post-mortem P6) | v3 s3 |
| M14 | Slices accepted without a valid `committee-verdict.json` (decision ACCEPT, planted defect caught) | 0 | no committee existed | R3 s6.3; `studio-committee-review` |
| M15 | Clicks, from a fresh page load, to start a bot task (not counting typing): by typing `@bot ...` in the main chat; by the new-session screen | 0; at most 3 | 2 clicks and mislabelled cards (post-mortem s1) | BRIEF |
| M16 | Page load to a focusable composer, cold, loopback | at most 500 ms | not measured | BRIEF |
| M17 | Secrets (OpenCode password, Cognee key, Studio key, MCP token) obtainable by the easy paths from the agent's shell or `read` tool: environment, files in any root, tracked files, config content | 0 of 4 secrets by 4 paths | **measured 2026-12-07: 0 of 4** in a real approved `Get-ChildItem env:` run (79 names, `agent-shell-env.json`); secrets are under `%USERPROFILE%\.studio\secrets\`, never committed (`git-log-secret-paths.txt` empty). Still unmeasured: `read` of the secrets files (criterion 45), where the running Cognee key comes from | OPENCODE-AUTH-EVIDENCE.md checks 10 to 12, 26, 27; criterion 45 |
| M18 | Studio `/api` routes (writes, `/mcp`, and **reads**) accepting a request that carries no Studio key | 0 | **writes and `/mcp`: 0 accepted** (probes 10 to 21, all 401, 2026-12-07). **Reads: accepted** (live `GET /api/approvals`, `/api/threads` (11,624 bytes), `/api/settings` returned 200 with no credential, reviewer, 2026-12-07 16:14 UTC; the evidence file lists "Studio GETs need no key" as a limit). A fix now in progress requires the key on every read | OPENCODE-AUTH-EVIDENCE.md "Limits"; criterion 46 |

---

# 2. Interaction model

## 2.1 What v3 keeps, and what R1 and R6 change

v3's shape stays: one main chat, `@mention` wins by code, otherwise the main assistant may call `hand_off`; a chip per task that updates in place; a report posted once by the server; a Threads panel (v3 s1, R1 s0 finding 1 shows Claude Projects and Cursor Projects use the same coordinator design). Changes:

| # | Change | Why | Source |
|---|---|---|---|
| I1 | `hand_off({bot, task, title, thread?})`: if `thread` names an open task thread, the follow-up appends to it and no second chip appears. The tool description lists open task threads with title and state. | Claude passes new work to the thread already working in that area | R1 s0 row 1 |
| I2 | **Worktree per task** when the bot's root is a git repo and another running thread already uses that root. Chip shows the branch. Archiving a thread with uncommitted changes asks first. | Every leader isolates parallel work; Cursor's silent cleanup is the documented trap | R1 s0 row 3, s1.1 |
| I3 | **Approvals are reconciled against OpenCode.** The approval list is rebuilt from `GET /permission?directory=<root>`, once per distinct active root (the call is directory-scoped). The owner of a request is found by walking `parentID` upward from the request's session id with `GET /session/{id}?directory=` until a session Studio started is reached (nested subagents of any depth); it shows on that bot's chip. Two pending approvals queue, never replace each other. A request OpenCode no longer holds is removed with "Already answered or expired". A request whose session is idle (after abort or a dead run) shows "Dismiss". **OpenCode's `reject` also rejects every other pending request of the same session** (R3 s2.1, source read), so the card says "Reject cancels all waiting requests in this run", and Studio replies per request only after checking the session's status. | Approvals are the most-complained flow in all nine products; nested prompts never render today | R1 s0 row 2; R6 P2 |
| I4 | **No instance-wide "Always".** Studio never forwards `always` to OpenCode. The card offers Allow once, Reject, and "Allow this exact command in this thread". That allowance is Studio's own and is constrained: keyed by (thread, root, exact command string); held in memory only, never written to `settings.json` (unlike today's `alwaysAllow`); revoked after any approved edit in that thread to a build file (`package.json`, `Makefile`, `justfile`, `*.csproj`, `pyproject.toml`, scripts folders); never offered for any command or form listed in the one committed file `qa\exact-allow-deny.json` (interpreters, shells, script runners such as `npm`, `npx`, `pnpm`, `yarn`, `make`, `just`, `cargo`, `dotnet`, `python`, `node`, `powershell`, `bash`, `cmd`, and commands with redirects, pipes or `-c`, `-e`, `-Command`, `/c` forms); IG9 and criterion 17 read the same file and a test fails if the three disagree. Studio then answers `once` itself. | `always` is instance-wide, prefix-based, memory-only, and `python -c *` allows any code (R6 P1); R3 IG9 | R6 P1; R3 IG9 |
| I5 | **Stall signal.** A working row shows "no activity for N s" after 45 s. The chip turns amber after 3 minutes without an event. A run can show `interrupted` with a reason. | Stalled runs look alive; Studio today has no reason field | R1 s0 row 4; R2 s3.3 |
| I6 | **Thread index rebuilds from the engine.** Delete Studio's index and restart: the list returns from the thread logs plus OpenCode sessions. OpenCode restarted on another port still resolves every session. | Kiro Crew's ledger is "a cache" rebuilt from the record; OpenCode sidebars empty after a port change | R1 s0 row 4; R2 s3.5 |
| I7 | **Notifications.** Browser notification when a task needs the user or fails while the tab is hidden; switches for "needs you", "failed", "finished" (finished off by default); one notification per state and text; sound off. The unread dot uses a revision token (`{firstUnread, revision}`), so two windows cannot clear each other's unread. | Codex and Claude Projects separate "needs me" from "finished" | R1 s0 row 5, s2.1 |
| I8 | **Fourth panel group, Resolved**: set by the user, or after seven idle days; collapsed; reopenable. | Keeps the list short without deletion | R1 s0 "also changed" |
| I9 | **Report text**: the bot may call `report({summary})` (500 characters, as in Kiro Crew's ledger); if it never calls it, Studio uses the first 280 characters of the final message. This answers v3's owner question. | A reader gets a bounded record, not a transcript | R1 s0 "also changed"; R2 s3.6 |
| I10 | **Undo this turn's file changes** (slice F4), through OpenCode `revert` / `unrevert`, with files and messages as separate choices. Refused while the session is busy. | The route is in the live `/doc` and was read from source, not exercised (R5 s8); R5 s5 ranks per-turn revert third of ten and calls it "the main gap with the safest payoff" | R1 s0; R5 s3 row 10 |

Not copied (R1 s6): PR tracking groups, auto-fix and merge-when-ready, cloud sessions, mobile, in-app diff with line comments, model-written row summaries, a classifier-judged approval mode, a twenty-tab settings page, multi-user sharing, Slack or Linear entry points. Deferred, not decided against: per-thread "Accept edits" mode (R1 s5 item 6).

**Added in v5 from the product review, each with a criterion in section 6:**

| # | Change | Why | Source |
|---|---|---|---|
| I11 | **New-session screen (comp 3).** The panel `+` (comp 4 placement) and Ctrl+N open it; the composer `+` does **not** (it attaches, I16). One centred decision: the user picks a **bot** (not a machine, comp 3's environment card becomes a bot card), and the last choice is remembered so the common case needs no extra click; a row on the composer with folder and model (the Worktree checkbox arrives with slice F3); "Continue uncommitted work N files" only when the folder is a git repo with changes (opens a task that starts from that state); pinned composer; no side panels while empty. It replaces v3's "blank main chat". The main chat itself stays one and permanent; the screen is how a task thread with a chosen bot, folder and model is started without typing `@`. | Post-mortem missing-core item 6; comp 3; QOL "pick an agent"; comps 1, 3, 4 put attach on the composer `+` | criterion 26 |
| I12 | **Per-chat model switch and context meter.** The composer shows the chat's model; changing it affects this chat only. A meter shows "6.1k / 32k" from the last `usage` event, amber at 70%, red at 90%, with a Compact action (OpenCode `POST /session/{id}/summarize`). | QOL MUST (override: local 8k to 32k windows); post-mortem item 7, 9 | criterion 32 |
| I13 | **Small Context tab** (comp 4 shows the tab label only; the contents are this plan's own choice, informed by R1 s1.1, where Claude puts produced files and artifacts in its Context tab): token fill by part (system and memory, history, tool output), the memory facts recalled this thread with Forget, files attached or `@`-mentioned, and files and artifacts the thread produced. Nothing else. | The meter needs a home; R1 s1.1 step 5 | criterion 32 |
| I14 | **`@file` mentions and slash commands.** In a thread `@` lists files under the bot's root (403 outside); the picked path becomes a clickable chip that opens the IDE. `/` lists `/new`, `/stop`, `/model`, `/compact`. In the main chat `@` lists bots. | QOL MUST; post-mortem item 8 | criterion 33 |
| I15 | **`ask_user`: a bot can ask the user a question**. A Studio-owned MCP tool `ask_user({question, options?})` beside `hand_off`, `report` and `remember` (OpenCode has its own `question` tool, `GET /question`, enabled for client types app, cli, desktop or by a flag; whether a Studio client counts is unchecked, R5 s1 and s8, so P0b probes it and adopts it only if it blocks the run better than this design). It is **non-blocking and enforced by Studio, not requested of the model**: the tool returns "question posted; end your turn and wait", and **when the `ask_user` tool part completes Studio aborts the session** (`POST /session/{id}/abort`), ignores any later tool call of that turn, and records a `needs.you` event of kind `question` for that run. A 9B that keeps calling tools therefore cannot keep the run alive. The chip turns amber with the question text, the thread sits under **Waiting on you** (comp 4: its Waiting row is "Reply 'go' to build ..."), and the question appears in the main chat as a turn from the bot. The user answers by typing in the main chat (one open question: goes to it; several: the chip's own Reply box) or in the thread; the answer starts a **new run on the same OpenCode session** whose first message is the answer. Non-blocking avoids depending on how long an MCP call may stay open (P0b probes it). "Needs you" stays derived from open questions and approvals, never copied. | Comp 4; R1 s1.1 step 7 and s1.2 (`work_report` status `question`); BRIEF "answer in its own conversation" | criterion 42 |
| I16 | **Composer `+` attaches.** As in comps 1, 3 and 4. **Text and code files** (UTF-8, at most 200 KB each, up to 5) are built: the file is stored under `threads\<tid>\attachments\` (outside every bot root), shown as a chip in the composer and the message, and passed to the engine as a quoted file block with its name; the file is listed in the Context tab. **Images: pending owner decision (8.3).** The plan works either way: criterion 43b has an "out" and an "in" branch, and until the owner answers the composer rejects an image file with a visible one-line message, never a silent drop and never a dead control. | Comps 1, 3, 4; QOL MUST (9 or more of 12); post-mortem item 8 | criterion 43 |


**Not added:** paste or drop of **images** is pending owner decision (8.3, 9.3); text and code file attach is built (I16).

## 2.2 Sketch (1440 px; as v3 with the corrections marked)

```
+---------------------------------------------------------------+------------------------------+
| Studio  [Main chat v]                       [export] [gear]   | [Threads 2][Context] [+]     |
|                                                               | [ Search threads     Ctrl K ]|
|  You                                            09:12         | Artifacts v                  |
|  fix the parser and run the tests                             | [thumb][thumb][thumb]  >     |
|                                                               |                              |
|  Main  09:12                                                  | Waiting on you . 2           |
|  That needs files and commands, so I gave it to Builder.      |  (!) Fix the parser     2m   |
|   [ Builder: Fix the parser  branch task/fix-parser  amber ]  |      Run `npm test` ?  [Once]|
|   <- chip updates in place; turns amber with the ask,         |  (!) Index notes        6m   |
|      or after 3 min with no event ("no activity 3m")         |      Failed: engine down     |
|   [Allow once] [Reject]   (queue: 1 more)                     |      [Retry]                 |
|                                                               | Running . 1                  |
|  Builder reported  09:20                                      |  (o) Plan the demo      5m   |
|  Parser fixed, 12 tests pass. 2 files changed.  [Open]        |      reading API.md          |
|                                                               | Idle . 3        Resolved v   |
| +-----------------------------------------------------------+ |  ( ) Cleanup notes   3d  .   |
| | Message the main chat, or @bot to hand off...        [^]  | |      (unread dot = revision) |
| +-----------------------------------------------------------+ |                              |
|  + attach   habaneropowder   6.1k / 32k  [Reconnecting... 4s] |                              |
+---------------------------------------------------------------+------------------------------+
```

Open thread: the middle column swaps to the thread (breadcrumb "Main chat", bot, branch, state, steps folded, approval cards, Plan, Changed files with IDE links, Stop, composer). The panel stays. **Waiting on you** also holds a bot's question (I15), shown as `(?) Build it?  Reply "go"`. The composer `+` attaches (I16); the panel `+` starts a new session (I11). Below 1280 px the panel is a drawer; below 760 px one column (R4 s5.3). Only one composer is on screen.

## 2.3 Rules that carry over unchanged from v3

`@mention` by code beats the model (v3 s1.3); at most 3 hand-offs per message; hand-off to `main` refused; routing quality is the model's and is never a criterion (stub emits the call); one chip per task; reports come from the server, so closing the tab loses nothing (v3 H3, now enforced by R2's run model); thread-composer runs post no report; the left chat list, "Resume a recent run" and the run-facts page stay cut (the Context tab is kept, small: I13).

---

# 3. Architecture (stability core)

## 3.1 Rules (R2 s0, s3.1)

1. **The run belongs to the server, not to the request.** `res.on('close', abort)` (R2 F1, `server.js:591`) is removed. A run proceeds with zero viewers.
2. **Every fact about a run is one numbered line in an append-only log.** A screen is a fold of that log from a sequence number.
3. **After any restart, Studio compares its log with OpenCode's record** and closes every run that has no live owner with an honest state (`finished`, `failed`, `stopped`, or `interrupted` with a reason). Never `finished` by default (R2 F3, F4).
4. **One writer per thread.** Every handler goes through one in-process queue per thread; no `getThread/saveThread` copies (R2 F6).
5. **Studio owns the conversation; OpenCode owns the work** (R2 s3.1 principle 1).

## 3.2 Data (files, no new dependency; R2 s3.2)

```
data/
  threads/<tid>/events.jsonl   append-only, one JSON event per line, seq 1.. per thread, torn last line tolerated
  threads/<tid>/snapshot.json  cache of messages, runs, title, state, last_seq; atomic write (tmp, fsync, rename); rebuildable
  threads/<tid>/blobs/<sha>    tool output over 4 KB; the event keeps the hash
  main/events.jsonl            pointers only: user.message, route.decided, reply.posted, needs.you
  runs/<rid>.json              state, bot, thread, oc_session, worktree, started, ended, last_seq, last_event_at, error
  approvals/<aid>.json         mirror of open OpenCode permissions, so a restart can re-offer them
  index.json                   thread list projection, held in memory, rebuilt from logs
  memory-todo.json             bots owed a cognify
```

Delta events are batched into the log every 100 to 250 ms or 512 bytes (live SSE may send finer chunks carrying the batch's `seq`). Diagnostics logs rotate (5 MB, keep 3) and leave the sync path (R2 F17). JSONL plus atomic snapshots, not SQLite: Node is 20.18.0, where `node:sqlite` is absent (R2 s9). Upgrade to SQLite if threads pass a few thousand (`shortcut` comment in code).

**Migration.** Today's threads are whole-file JSON (R2 F5). Before the new server's first start in slice P1: (1) copy `data\` to `data.backup-<timestamp>\`; (2) import each existing thread file into `events.jsonl` (each message becomes an event with a synthetic increasing `seq`, `origin: import`) and build `snapshot.json`; (3) leave the old files in place and read-only until slice Z; (4) rollback is: stop Studio, restore `data.backup-*`, start the previous commit. A test imports a copy of today's 26 threads and asserts message counts, order and titles are equal (criterion 8). The backup is kept until the user signs the release.

## 3.3 Run lifecycle (R2 s3.3)

States: `queued`, `starting`, `running`, `waiting`, `stopping`; terminal `finished`, `failed`, `stopped`, `interrupted`. One function writes a terminal state, exactly once, inside a `finally`; it emits `run.ended`, frees the slot, and posts `reply.posted` to the main log (keyed by run, so at most once).

| Rule | Value |
|---|---|
| Active runs per thread | 1. A second send is a steer or is queued as the next run, with a visible chip (R2-T5 (measured) lost a whole reply today) |
| Parallel slots | 3 globally, 1 per bot; the rest `queued` with a reason ("waiting for a free slot, 1 ahead") (R2 s3.7, chaos T18) |
| Recall budget | 15 s with an abort signal; failure is a visible "memory skipped" event, not a stall (R2 F10, chaos T8 and T14, R2-T8 measured) |
| Watchdog | every 5 s, for each `running` run with no engine event for 60 s: query that run's own session, `GET /session/{id}?directory=<run root>` and `GET /session/status?directory=<run root>` (**reported as directory-scoped** by a reviewer, who saw `{}` for another directory while a session was busy in the default one; no research report probes a call without `directory`, so slice P0b measures it on two roots, and the design always passes the run's directory, which is harmless if the calls turn out to be unscoped). Only a positive "idle, assistant message completed or errored" from the session's own directory makes the run terminal. A missing key, a failing call or an unqueried directory means **unknown**: the run stays `running` with the "no activity for N s" signal and the check is repeated. Engine events only wake Studio, the status call decides (R2 s3.3; #39352) |
| Stop | `stopping`, then `stopped` when OpenCode reports idle or after 10 s (flag the session "unsettled") (R2 s3.3; t3code PR 14744) |
| Model idle | `failed: model-idle` after a configured time with no token (chaos T16; R6 P5 hung model; the value is set in `limits.json`, default 120 s) |
| `suggest()` | removed from the critical path; model-written suggestions are cut anyway (R2 F11; post-mortem) |

## 3.4 Reconnect protocol (R2 s3.4)

- Commands, never streams: `POST /api/threads/:tid/runs` (header `Idempotency-Key`, returns `202 {run, seq}`), `POST /api/runs/:rid/stop`, `POST /api/runs/:rid/steer`, `POST /api/approvals/:aid`. The old streaming `POST .../chat` stays as a thin shim for old clients until slice Z. **Stop must keep working in the page in use:** today the legacy page stops a run only by aborting its fetch (`app.js` lines 399 to 410; the API has no stop route), and slice P1 removes abort-on-close. So P1 patches the legacy Stop button and Esc to call `POST /api/runs/:rid/stop`, taking `rid` from the first `run.state` frame, and "Stop ends the run within 3 s and the OpenCode session is idle" is a gate for every slice from P1 on.
- Reads: `GET /api/threads/:tid/events?after=N` as SSE. Each frame has `id: <seq>`; `after` in the URL wins over `Last-Event-ID`; replay then live with no gap (take the log's last seq under the thread lock); `retry: 2000`; comment heartbeat every 15 s; `event: reset` with the snapshot if `N` is older than retained history; respect `res.write` back-pressure and drop a subscriber stuck over 5 s (never the run). `GET /api/threads/:tid` returns the snapshot with `last_seq`; the page draws it, then opens events with `after=last_seq`. `GET /api/events?after=N` is the global stream (list changes, run states, approvals) and replaces the 3 s and 5 s polling loops (R2 F18, F21).
- Client: per-thread `last_seq`; ignore `seq <= last_seq`; backoff 0.5 s to 10 s with jitter; reconnect on `visibilitychange` and `online`; no frame for 30 s means reconnect (the **browser-to-Studio** link: heartbeat 15 s, two missed; the **Studio-to-engine** link has its own silence value of 45 s in `limits.json`; one number per link, never two for the same link); draft kept in `localStorage`; unsent message shows "Not sent. Retry" with the same key (R2 s3.4; R4 SSEClient).

## 3.5 Boot recovery (R2 s3.5), and the engine facts it rests on

0. **Open the HTTP port first**. Until step 4 ends, `GET /api/health` and the event stream answer `recovering`, and the UI shows "Recovering runs". A down engine never holds the port closed: the UI must be able to show "interrupted: engine-down" and Continue.
1. Truncate any torn last log line; rebuild a snapshot older than its log.
2. For each non-terminal run, read its stored root (`runs/<rid>.json` keeps the directory) and group runs by root. For each root call `GET /session/status?directory=<root>` and `GET /permission?directory=<root>`; for each run also `GET /session/{id}?directory=<root>`. Engine down: mark `interrupted: engine-down`, retry every 5 s, start no new runs until OpenCode answers. Session **busy**: re-adopt (reload `GET /session/{id}/message`, append parts newer than the last stored `oc.part`, dedupe by part id, resubscribe). Session **idle**: reconcile from the message list; `finished` only if the last assistant message has `time.completed` and no error, else `interrupted`. Session not found in its own directory: `interrupted: session-lost`. Open permissions for the session or its descendants: recreate the approval in Studio's registry, state `waiting` (see the decision below).
3. Re-queue `memory-todo.json`. Post any missing `reply.posted`. Emit `recovered` events and one notification ("Studio restarted. 2 runs resumed, 1 interrupted.").
4. Clear `recovering`.

**Decision: at boot Studio re-offers open permissions; it never rejects them.** v5 had a fail-closed reject in P1 that criterion 15b then reversed at X1, so criteria 3a, 15a and 15b could not all be green. v6 picks one rule from slice P1 on, on this evidence: after Studio is killed OpenCode keeps the request, with its full diff, and keeps the session busy for the 25 s R6 watched (R6 P2; R2-T10 measured), a reply sent straight to OpenCode still runs the tool (R6 P2), and rejecting would throw away work the user already watched happen. Boot step 2 therefore recreates each open permission (found by `GET /permission?directory=<root>`, owner found by walking `parentID`) as an approval in Studio's registry with a resolver that replies to OpenCode, and the run shows `waiting`. P1 does this with today's card UI and today's approval routes; X1 adds the mirror file, the queue, zombie Dismiss and the per-request reject text. A run whose session is busy and which Studio cannot yet re-adopt (re-adopt arrives in E1) is shown `interrupted: studio-restart` with its card still answerable, and an answered card makes the session finish. **P1 ships a minimal post-answer collector** (a gap between P1 and E1 otherwise): for every run left `interrupted: studio-restart` with a busy session, Studio polls that run's own session (`GET /session/{id}?directory=<root>` and `GET /session/{id}/message`) every 2 s for at most 10 minutes, and as soon as the session is idle reconciles the thread from the message list (the same reconcile as boot step 2: `finished` only with a completed assistant message and no error, else `interrupted`). Answering the card therefore ends with the reply collected, at P1, without the E1 watchdog. E1 generalises the collector into the watchdog for every run. A detached run whose approval nobody answers is rejected by the existing 10-minute timeout (`approval.resolved by: timeout`); criterion 15 tests that path as well as the 2-minute one. **`always` is never forwarded from slice P0b on** (it is one line at `engines\opencode.js:95` and still forwards today).

Measured basis: OpenCode finishes a generation with Studio dead (R2 T4: 9,152 characters) and keeps a permission request, with its diff, and a busy session after Studio dies; a reply sent directly to OpenCode still runs the tool (R6 P2).

## 3.6 Source of truth, per piece of state (R2 s3.8, R5, R6)

| State | Truth | OpenCode 1.19.6 route it depends on |
|---|---|---|
| Thread list, titles, bot, run state shown to the user | Studio log + index | none (rebuild: `GET /session`, `GET /session/{id}/message`) |
| What the user typed, when; routing decisions; chips; reports | Studio logs | none |
| Tool calls, outputs, diffs of a run | OpenCode message store, copied into the Studio log with OpenCode part ids | `GET /session/{id}/message`, `/diff`, `/todo` |
| Is a session busy | OpenCode | `GET /session/status?directory=<run root>` and `GET /session/{id}?directory=<run root>`; one call per distinct active root; absence means unknown, not idle |
| Open permission requests | OpenCode, mirrored in `approvals/` (with directory) | `GET /permission?directory=<root>`, `POST /permission/{id}/reply`, `GET /session/{id}?directory=` (walk `parentID`), `GET /session/{id}/children` (direct children only) |
| Engine events (wake-up hint only) | OpenCode | one subscription to `GET /global/event`, demuxed by session id. **Frame shape, directory field, heartbeat interval and permission events for a non-default root are measured in slice P0**; the silence watchdog is set from the measured heartbeat (45 s is a placeholder until then). `/event?directory=` is closed by `PATCH /config` (#36495); fallback is one `?directory=` subscription per active root with the same watchdog |
| Saved permissions | OpenCode (`GET /api/permission/saved`, v2) | read only, to assert it stays empty (criterion 17) |
| Engine door | OpenCode and Cognee | must reject a request with a forged Host or no credential (IG12, criterion 14) |
| Undo | OpenCode | `POST /session/{id}/revert`, `/unrevert`; edit-and-resend uses `POST /session/{id}/fork` (R5 s1; v2 grill P6: fork, not revert) |
| Worktrees | git, via OpenCode | `POST /experimental/worktree` (experimental; fallback `git worktree add`) |
| Orphan cleanup | OpenCode | `DELETE /session/{id}` on thread delete (R2 F7: ten orphans after fifteen runs) |
| Files on disk | the filesystem | never inferred from logs |
| Memory facts | Cognee (flat file is a labelled fallback) | none |

**Do not build on** the v2 surface `/api/session/{id}/history|event|message`: it returns empty for sessions created through the v1 routes Studio uses (R2 T-OC1, measured). Use v1 `GET /session/{id}/message` and, if sequence numbers help, `POST /sync/history` (R2 s1.2). `GET /global/event` and `GET /event` carry no SSE `id:` (R2 s1.2), so Studio never relies on OpenCode to replay; its own log does.

## 3.7 Main chat and threads stay consistent (R2 s3.6)

The thread log is full truth for a run. The main log holds pointers; `text_short` is derived when a run reaches a terminal state and posted once (idempotent, keyed by run). Routing is an event (`route.decided`), so reload shows the same bot and "wrong bot, redirect" is a new event, not an edit. A thread with a terminal run and no `reply.posted` (crash between the two) is repaired at boot. "Needs you" is derived from the open approvals table, never copied, so it clears when answered anywhere.

---

# 4. Stack

## 4.1 Pick (R4 s0, SDR-1 s2.5)

React 19.3 + TypeScript (strict) + Vite 8 + Tailwind 4 with CSS-variable tokens + shadcn/ui on Base UI (choose Base UI or Radix at scaffold, never mix) + Vercel AI Elements copied in as source + Streamdown 2.8 for streaming markdown + Shiki (lazy) + cmdk + Zustand. **TanStack Query is cut**: server state arrives on the event stream and plain `fetch` covers the rest. Studio keeps its own store (Zustand, about 1 KB, is that store) and its own SSE client. Not the AI SDK `useChat` (protocol mismatch, R4 s2.4), not assistant-ui (nearest rival, R4 s2.3; adopted only for the thread view if slice V3 shows edit and branch cost more than 2 days), not Svelte or Solid (no equivalent parts, R4 s2.4), no fork of Open WebUI, LibreChat or OpenCode's UI (R4 s2.4). Server stays the existing Node server, no framework; `@opencode-ai/sdk` only on the server. **The browser never needing port 4400 does not protect the engine**: 4400 answers any local process or DNS-rebinding page, so the engine door (IG12, criterion 14) is a separate requirement.

What each piece buys the user, so nothing is there for taste:

| Piece | What the user sees because of it | If cut |
|---|---|---|
| React + TypeScript | Typed event union: a header cannot say "Finished" over an unanswered message (reducer test) | Hand-written DOM, the post-mortem's 668-line file |
| shadcn on Base UI | Dialogs, menus, tabs, tooltips that trap and return focus; the a11y gate passes | Hand-rolled primitives, each a known bug source |
| AI Elements (copied source) | Message footer, tool rows, code block with Copy, prompt input | Written by hand |
| Streamdown + Shiki | Half-finished markdown does not flicker; code colours | Today's 2.4 KB `md.js` |
| cmdk | Ctrl+K palette and `/` menu | Hand-written combobox |
| Zustand | One store behind every state shown | Ad hoc globals |
| Tailwind 4 tokens | One type scale, two themes, no off-scale values | Today's 28 KB of CSS |

Why this and not "the code is the problem": Studio today loads in 40 ms and passes axe on one view (R4 s1). It looks amateur because conversation parts and a design system are missing (R4 s0 line 2). A framework supplies primitives; section 4.4 supplies the taste.

## 4.2 Migration path (strangler, not rewrite; R4 s7)

The new front end comes before the large server slices: slice V1 (slice 2) builds the new app into `studio\web\` against the event protocol of 3.4, served first by the fake server, at `/next` beside the old one, and the user looks at it at checkpoint C1 (about hour 21, on a stub). Slice P1 then gives the real server its run log and the page re-attaches (C2). **Cut-over is gated by parity, not by a slice count:** at C6 (slice V5), only when the parity table (6.7, criterion 52) is green, `/` switches to the new app and the old page moves to `/legacy`. The parity table lists every feature today's Studio has that the user uses: body search, the palette, changed files with IDE links, the Bots page, Settings, Schedule, the artifact list, approvals, per-thread model, memory. The old `public\app.js` is deleted in slice Z. Reversal is a route change. Cost of reversal stays low until slice V3 because the store and SSE client are framework-agnostic TypeScript and components are owned source (R4 s2.7).

## 4.3 Budgets (numbers; R4 s5)

| Area | Budget | Gate |
|---|---|---|
| Initial JS gzip | at most 300 KB. **The 243 KB in R4 is a different build, not this stack's baseline** (Vite 6.4.6, includes TanStack Virtual which v6 cuts; R4's own build section shows about 226 KB). Slice V1 records the real initial gzip of this stack in its evidence as the baseline and the 10% regression rule runs from it; the 300 KB budget stands until then. Lazy: Shiki languages, Settings and Bots pages, palette data; Mermaid is out of v1 (its `<style>` injection conflicts with the CSP and nothing asks for it) | CI size check; control: a 400 KB dummy import must turn it red |
| Transfer, cold, empty chat | at most 450 KB | Playwright |
| FCP / LCP, cold, loopback | at most 300 ms / 800 ms | PerformanceObserver |
| CLS | at most 0.05 | same |
| Typing latency, 500-message thread | p95 at most 50 ms; INP at most 100 ms | trace |
| Streaming | at most 1 markdown update per frame; no long task over 50 ms at 20 tokens/s into a 2,000-word reply | longtask observer |
| Event to paint | p95 at most 100 ms | in-page marks |
| 1,000-message thread (200 with tool calls) | first paint at most 500 ms at 1x and 1,000 ms at 4x CPU; no frame over 50 ms scrolling at 4x; heap at most 150 MB | fixture + trace |
| Reattach after reload | prior text visible within 1 s | E2E with stub |
| Thread switch / palette open / filter 1,000 threads | 150 ms warm, 400 ms cold / 50 ms / 30 ms per key | E2E |
| 8-hour idle with SSE open | heap growth at most 20 MB | nightly soak |
| Accessibility | axe 0 violations (wcag2a, wcag2aa, wcag21aa, wcag22aa) in every view and state; text 4.5:1, large text and UI 3:1, both themes; targets at least 32 px (44 on coarse pointer; WCAG floor 24); focused element never under the sticky composer or top bar; no horizontal scroll at 320 px; reduced-motion, forced-colours and text-spacing emulation pass; keyboard-only run of the 10 flows in Appendix A1; NVDA manual pass of the 20 steps in Appendix A2 at each checkpoint (cannot be automated, R4 A13); i18n basics (R4 s5.5): every user-visible string through a `t()` catalogue, lint finds 0 literals in JSX, `dir="auto"` on message text, `lang` set | `a11y-gate`; controls in 5.4 |
| **How every number above is measured** | Machine: lemonpepper, Chromium 1255 from `studio\.browsers`, 1440x900, cold context, scratch Studio with the stub engine, nothing else running. 3 warm-up runs discarded, then 20 measured runs; "p95" is the 19th value of 20; a budget passes only if every one of the 20 is within the budget for maximum rows and the p95 is within it for p95 rows; a single run fails the gate if it exceeds 1.5 times the budget. 4x CPU throttle uses CDP `Emulation.setCPUThrottlingRate`. Results are written to `evidence\<slice>\perf.json` and compared with the last accepted file; a regression of more than 10% on any number needs a user-signed budget edit | `perf-gate` |
| Window | mount the newest 60 messages and `content-visibility: auto` per turn; no virtual list in v1 (`shortcut`: upgrade to TanStack Virtual if P8 fails) | measured 140 ms vs 456 ms (R4 s2.2b) |

Unverified before slice V1 (R4 s10, s2.6): AI Elements and shadcn components under Vite and the CSP; their own accessibility. V1 settles both on its kitchen-sink page, while reversal is cheap.

## 4.4 Design system and CSP

Tokens, type scale (15/24 body, 720 px measure), 4 px spacing, one density, two themes, no accent or font pickers, motion rules, tool-call rows, approval card, message footer and states are as R4 s3. Layout follows comps 1 and 4 (full-width conversation, user bubble only, assistant text on the page, quiet footer with model, time and date, composer with `+`, model label and send, right panel with **Threads and Context tabs**, search, artifact strip and groups) and comp 3 (new-session screen: one decision, a row of folder, model and Worktree on the composer, "Continue uncommitted work", no side panels when empty). The composer `+` **attaches**, as in comps 1, 3 and 4 (I16); the new-session screen opens from the panel `+` (comp 4 placement) and Ctrl+N. The mic is left out (voice is out of scope, R4 s8). Image attach is pending owner decision (8.3). Region lists and tolerances are in Appendix B. Comp 2 is the negative reference (floating composer, "Resume a recent run", status header that contradicts the last message).

CSP and headers on every response **except the artifact route** (R4 s5.4), tested by a header script. **The artifact route keeps its own policy**: `Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'` so an artifact's script cannot fetch out, and the global header set must not overwrite it (criterion 20 asserts both). Markdown `widget` blocks that use `srcdoc` iframes (`md.js` line 5) are **cut from v1**: `script-src 'self'` would block them and nothing asks for them; artifacts open through the artifact route in the sandboxed viewer.

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline';
  img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), clipboard-read=()
```

`style-src-attr 'unsafe-inline'` exists for Base UI positioning; drop it if slice V1 shows nothing breaks. No remote images: `img-src` without `https:` blocks markdown-image exfiltration (R4 s3.4). Keep Host and Origin checks; add a `Sec-Fetch-Site` check on writes. Artifacts keep `sandbox allow-scripts` and the viewer iframe never gets `allow-same-origin`. Markdown is sanitized, URL schemes allow-listed, a 30-payload XSS corpus must render inert.

---

# 5. Validation gates

Principle (R3 s5, s6.3): cheap deterministic gates decide what code can decide; reviewers judge only what code cannot; **the committee finds blockers and never outvotes a failing gate.** The agent that builds a slice never runs its acceptance (R3 s3.3: self-verification fails without external feedback; post-mortem P6).

## 5.1 Input gates (before a run), corrected for the live engine (R3 s2.4, R6)

"Where": S = Studio server before it calls OpenCode, O = OpenCode config, K = OS.

| Gate | Check | Where | Slice | Source |
|---|---|---|---|---|
| IG1 Request shape | schema per route, unknown fields rejected, body cap that stops reading, bot id in the known list; 400 names the field | S | X3 | R3 IG1; API.md (415 and 5e6 cap exist) |
| IG2 Size and budget | prompt tokens vs `num_ctx`, attachment bytes, max steps and wall time per run; refuse before the run with the number | S, O | X3 | R3 IG2 |
| IG3 Routing | `@mention` wins; `hand_off` target must be a known bot; unknown name stays text with a notice | S | V2 | v3 s1.3 |
| IG4 Secrets | scan prompt and attachments for live key patterns; redact in logs; block send; the full system prompt with recalled memory is no longer logged (R2 F17) | S | X3 | R3 IG4 |
| IG5 Tool args | schema check before any Studio-owned MCP tool (`remember`, `save_artifact`, `hand_off`, `report`) runs | S | X3 | R3 IG5 |
| IG6 Path confinement, split in two | **(a) Studio-owned tools and OpenCode's file tools** (`read`, `edit`, `write`): `realpath` inside root, junctions, symlinks, short names and `\\?\` rejected in Studio's code; for OpenCode's own file tools, slice P0b probes 1.19.6's `external_directory`, `read` and `edit` rule syntax and its junction behaviour and records the result in `qa\probes\file-tools.md`; the criterion asserts the recorded behaviour, not a hoped-for one. **(b) The shell**: OpenCode runs it with the host user's filesystem, process and network authority (R3 s2.1). 1.19.6's `shell.ts` scans the path arguments of file-type commands and raises an `external_directory` ask for directories outside the instance; P0b probes and records exactly what that scan sees. It does not see interpreters, `-c` code, or env-expanded paths, so it is not confinement. The control that holds is **every bash call asks** (today's `bash: 'ask'` catch-all stays) plus the tripwire in IG7, and the bash card says "File access by approved commands is not confined on Windows" | S, O | P0b (probe), X2 (corpus rows) | R3 IG6; R3 s2.1; R6 P4 |
| IG7 Command rules **on the live path**, a tripwire not a boundary | Design: bash keeps the catch-all `ask`; OpenCode `deny` rules only for the direct forms (`sudo *`, `claude *`, `codex *`, `gemini *`, `grok *`, `git push *`); any command whose first token is an interpreter or shell (`powershell`, `pwsh`, `cmd`, `bash`, `sh`, `python`, `node` with `-c`, `-e`, `-Command`, `/c`) or an absolute path is never auto-allowed and the card marks it "interpreter wrapper: the real command is inside". Pattern rules do not stop the wrapped forms (R3 s2.1 Claude table; harness row R23 ran `powershell -Command "claude --version"` through the `claude *` deny and failed only because the program was missing), so for those the safeguard is the human at the card. Studio's regex list stays as a tripwire for Studio-owned tools. Before building, probe the exact 1.19.6 key syntax (V1 `permission` with tool ids `bash`, `task` per R5 s1; the harness template is V2 and ran on 2.4.5, R3 s1). The corpus and its expected result per row are in Appendix C | O, S | X2 | R3 s0 findings 1 and 2 |
| IG8 Taint | flag set after reading untrusted content (web fetch, MCP output); outbound tools ask while set; the card names the source | S + O | later (cut line, section 8) | R3 IG8 |
| IG9 Approval semantics | card shows the exact command, the pattern it would create and its scope; Studio never forwards `always`; "allow this exact command in this thread" is Studio's own and refused for every command and form in the one committed file `qa\exact-allow-deny.json` (I4) | S (UI) | X1 | R6 P1; R3 IG9 |
| IG10 OS boundary | see 5.3 | K | X2 | R6 P4 |
| IG11 Config trust (widened; the `.opencode/plugin` refusal and AGENTS.md notice move to P0b because they guard the floor) | refuse to run in a folder whose local `opencode.json`, `.opencode/` or agent files set any of `permission`, `agent`, `plugin`, `instructions`, `formatter`, `mcp`, `command` keys that differ from Studio's injected config; **`AGENTS.md` and `CLAUDE.md` in a project folder are listed as an instruction channel and shown to the user before the first run in that folder; `.opencode/plugin` is a hard refusal** because a plugin runs inside the OpenCode process, which holds the secrets. Studio injects config through `OPENCODE_CONFIG_CONTENT`; slice X2 probes the merge precedence with a hostile project config that tries to re-allow a denied command; Studio never passes `startCommand` to `POST /experimental/worktree`. The run is blocked and the diff shown | S | P0b (refusals), X2 (hostile-config precedence test) | R3 IG11; R3 s2.2 (project-local config, "Rec: test it") |
| IG12 Engine door | **Measured state (OPENCODE-AUTH-EVIDENCE.md, 27 of 27 checks, 2026-12-07):** OpenCode on 4400 is behind HTTP Basic auth (`OPENCODE_SERVER_PASSWORD`; `probes.json` has 18 probes: 8 OpenCode probes without the secret, with a wrong secret, with a forged Host or Origin all return 401, including `POST /session`, `POST /session/ses_x/shell` and `GET /config`; the control with the secret returns 200). Cognee on 4477 returns 401 for `/bots`, `/openapi.json` and `/docs` without the key and 403 for a forged Host; **`GET /health` is public (200) by design**. The requirement stays as a **regression gate** on every slice (criterion 14) and is **necessary but not sufficient**: IG13, IG15 and IG16 cover the agent's own side | S, O | P0b (gate), every slice after | `probes.json`; OPENCODE-AUTH-EVIDENCE.md |
| IG13 Secrets must not reach the agent | **Live baseline (evidence checks 10 to 12, 26, 27):** `scripts\opencode-scrub-plugin.mjs` is an OpenCode plugin whose `shell.env` hook sets `OPENCODE_SERVER_PASSWORD`, `OPENCODE_SERVER_USERNAME`, `OPENCODE_CONFIG_CONTENT` and any variable whose name contains KEY, TOKEN, SECRET, PASSW or CREDENTIAL to undefined for the bash tool, the session shell route and PTYs; a real approved `Get-ChildItem env:` run showed 79 names and none of the four secret values. All secret files live in `%USERPROFILE%\.studio\secrets\` (OpenCode password, MCP token, Studio key, login URL file), outside the repo and every bot root; no secret was ever committed. **Remaining gaps, each a P0b probe or gate:** (a) the scrub is by variable name only (a secret in an ordinarily named variable leaks); (b) an approved shell command can still `type` the secrets files, and the login URL file contains the live Studio key; the controls are `read` and `external_directory` rules (IG14) and the bash card; (c) OpenCode's default for `external_directory` is `allow` in the V2 documentation (R3 s2.1) while the evidence says it asks: criterion 45 tests `read` of each secrets file on the scratch rig; (d) where the **running Cognee gets its key** is unconfirmed (`opencode-config.js` falls back to the tracked `memory\.env.example`, which a reviewer found in the repo): P0b confirms the source and criterion 45 asserts the key value appears in no tracked file; (e) the honest limit in the header (a same-user process can read another process's memory) stays | S, O | P0b | OPENCODE-AUTH-EVIDENCE.md; criterion 45 |
| IG14 Every tool class has a rule (new) | See Appendix D. `webfetch` ask (never allow: it works without a key on this engine, R5 s1); `websearch` off; `external_directory` ask; `read` outside the root asks, `read` of a secret path denies; every MCP tool asks except an allow-list (`recall` and `list` read tools; `remember` and `save_artifact`, which write only into Studio-owned stores scoped to the bot and shown in the Context tab with Forget; `hand_off`, `report`, `ask_user`); `task` (subagent) asks as today. **The 1.19.6 permission syntax is probed first** (R3: the harness template is V2 syntax and ran on 2.4.5; the 1.19.6 SDK types list `webfetch`, `doom_loop`, `external_directory`). Read-then-send is closed because both halves ask or deny. Injection that gets the user to approve a webfetch to an attacker URL is a human decision made on a card that shows the full URL | O | P0b | R3 s0 line 26, s2.1; R5 s1; criterion 44 |
| IG15 Studio authenticates who answers | **Live design (evidence checks 13 to 23):** a new random key is made at every Studio start and kept in Studio's memory and `%USERPROFILE%\.studio\secrets\studio-key-<port>` only. Every `/api` write needs it as the `HttpOnly; SameSite=Strict` cookie `studio_k` or the header `x-studio-key`. The browser gets the cookie by opening the **login link** `/login?k=<key>` (file `studio-login-<port>.url`; `start.ps1` opens it unless `-NoBrowser`); a wrong key gets 403; without the cookie `/` shows "Studio needs its login link". `/mcp/<bot>` needs its own long-lived bearer token held only by OpenCode's MCP config. **v7 adopts this design.** v6's one-time 5-minute pairing and CSRF header are dropped: the key is permanent per boot and sits in a file the same user can read (the stated limit), and `SameSite=Strict` plus the Origin check cover browser CSRF. **Re-login:** a lost cookie, a new Studio start (the link changes every start) or another browser shows the page above with the file path; the user opens that file once (criterion 53). **Gap and requirement:** `GET` routes need no key today, and a bot's approved command can read thread data and the open approvals list (`GET /api/approvals` returned 200 with no credential on 2026-12-07); a fix now in progress requires the key on **every** `/api` read, and criterion 46 gates it | S | P0b | OPENCODE-AUTH-EVIDENCE.md; criterion 46 |
| IG16 Protect the floor (new) | The floor is the set of files that make IG12 to IG15 true: `studio\scripts\opencode-scrub-plugin.mjs`, `opencode-config.js`, `opencode-serve.ps1`, `job-launch.ps1`, `studio\server.js` auth and MCP handlers, `studio\engines\**`, the permission fields of `studio\bots\*.json`, `.opencode\**`, `qa\limits.json`, `qa\exact-allow-deny.json`, `qa\floor-manifest.json`, `qa\mutations\**`, and `%USERPROFILE%\.studio\**`. They are tracked files under the repo, and a bot may be rooted on the repo, so one approved edit (for example the scrub plugin's name pattern, or the `plugin` entry of the generated config) would silently re-expose every secret at the next restart. Rules: (1) `edit` and `write` to a floor path are **`deny`**, not `ask` (Appendix D); (2) a bash command that names a floor file is denied by tripwire (a bypassable aid, stated: variable indirection defeats it); (3) **`qa\floor-manifest.json` holds a SHA-256 per floor file, changed only by a user-signed commit**; Studio checks it at launch and `verify-slice.ps1` checks it, and a mismatch shows "Floor changed, re-sign" and starts **no new runs**; (4) the folder picker refuses a bot root that would make the floor writable by an `Accept edits` mode (deferred); (5) a change to the floor is a security slice by the path test (5.5). A fix now in progress that denies edits to the floor's own files is verified by criterion 48, not trusted | S, O | P0b | OPENCODE-AUTH-EVIDENCE.md "Limits"; criterion 48 |

**"Always allow" decision.** Disable. R6 P1 measured: it held across new sessions and other folders (steps A7, A8); it is prefix-based (`echo *`, `python -c *`); `echo f > f.txt` and `python -c "open(...).write(...)"` both ran with no prompt after one `always`; it lives in memory only and a restart erased it (C1, C2). Scoping it is not possible from outside OpenCode, so Studio answers `once` and keeps its own constrained exact-match list (rule I4). OpenCode's V2 `GET /api/permission/saved` suggests a persisted store exists, but the route appears in no research report and no API.md (a reviewer found it in the live `/doc` listing); slice P0b first confirms it exists, then sends one `always` on the scratch rig, restarts, and reads that route: criterion 17 asserts the route answers 200 with a list and the list stays empty; if the route answers 404 the same criterion asserts that no persisted allow exists in any OpenCode state file after a restart.

**Injection barrier (rewritten).** v5 said the only barriers were the card, the tripwire and the engine door. That was overstated: the card covers `bash` and `edit` only, and the door does not hold against the agent's own shell. v6's barriers, each with a gate, are: (1) a rule for **every** tool class (IG14, Appendix D), so read-then-send needs two human approvals, one of them showing the destination URL; (2) the agent cannot obtain the secrets that would let it bypass the cards (IG13, IG15); (3) the bash tripwire and the "not confined" card text (IG7, IG6b); (4) the engine door (IG12). Recalled Cognee text is untrusted: slice X3 wraps it in a delimited data block with one instruction line saying it is data, and criterion 21 checks the delimiter is in the first request of a run. R3 s2.1 notes a 9B's low attack success measures incompetence, not defence, so the plan makes no claim that injection is prevented. The cost of these rules is more prompts for `webfetch`, MCP writes outside the allow-list and reads outside the root; the deferred "Accept edits" mode is the answer if prompts become a daily burden.

## 5.2 Post-run gates (after a run; R3 s3.4)

| Gate | Check | Fails by | Slice |
|---|---|---|---|
| PG1 Exit evidence | the run ends in a named state; a state of `stopped` after a reload, or no state, is a defect | `unknown`, alert | P1 |
| PG2 Diff scope | changed paths inside root or worktree and inside task scope; edits to tests, lint config, CI, gate scripts, baselines, budget files need an approval card | approval card | X4 |
| PG3 Diff size and shape | lines vs budget, binary files, deletions, secret scan on added lines | block accept | X4 |
| PG4 Test and lint | project commands in a clean checkout of the result, exit codes logged | fail with log path | verifier, per slice |
| PG5 Claim check | each "I ran X, created Y, tests pass" in the report matches a tool record (command, exit code, file exists) | mismatch list on the report | X4 |
| PG6 Negative control | every new check has a case that must fail; a check without one is `unproven`, not `pass` | `unproven` | per slice |
| PG7 Reviewer pass | read-only reviewers answer a fixed checklist (5.4) | structured verdict | per slice |
| PG8 Evidence bundle | criteria, commands, outputs, diff, screenshots, versions, commit, one `verify` script a stranger runs (pattern: `verify.ps1 -Wiring`, 14 of 14 with a tamper test) | missing item fails | per slice |
| PG9 Flag-to-regression | every user-flagged failure becomes a permanent test before the fix | fix rejected without it | process |
| PG10 Engine-event audit | for runs with permission events, compare the engine's `permission.asked` and replies with the cards shown and the answers sent | mismatch fails | X4 |

A deny test must assert "blocked", never "did not succeed": R23 in the harness log passed because `claude` did not exist after a wrapper retry (R3 s1).

## 5.3 Sandbox choice

| Machine | Now | Later | Source |
|---|---|---|---|
| lemonpepper (Windows 11 Pro, no admin step wanted) | Put `opencode serve` (and so every shell it spawns) in one **Windows job object**: it limits active process count, committed memory and CPU rate, and kills the whole tree when the job closes. Measured to work at standard rights on a `cmd` chain (R6 P4); it does **not** limit files or network. **It is a global ceiling, not a per-run limit:** OpenCode, not Studio, spawns the shell, so the job also holds every bot's Cognee MCP process. Therefore "Stop" stays `POST /session/{id}/abort`, and closing the job (which kills every run) is an operator action, never the Stop button. **The job handle is owned by one dedicated launcher process, `scripts\job-launch.ps1`, started by the always-on start script, not by Studio and not by the PowerShell session that happens to start OpenCode.** If that launcher dies the job closes and `KILL_ON_JOB_CLOSE` kills every run and every MCP child; the start script restarts it and boot recovery (3.5) handles the interrupted runs. Slice P0b probes whether 1.19.6 has a per-run shell override; if it does, this paragraph changes by a user-signed edit. The values live in `qa\limits.json` and start at 64 active processes and 12 GB committed memory (the process count must include two Python MCP processes per bot plus OpenCode itself, so 64 is checked against the real count with all bots up before it is frozen) (tuned once in X2 from a measured baseline, then frozen in the criteria file). Permission rules (IG6, IG7) are the first barrier; the job object bounds runaway work only. Every sentence in this plan, the UI and the docs about what the job object confines must say "process count, memory, CPU, tree kill" and nothing more; criterion 22 checks the UI text and the capability test (a write outside the root and an outbound socket from inside the job both succeed). | File and network confinement is a separate item: restricted token plus ACLs (the pattern Codex shipped) or WSL 2 / Docker for bots that live in Linux. Windows Sandbox needs admin and a feature this machine lacks: option only. WSL 2 exists with only `docker-desktop`; Docker engine was not running. | R6 P4 |
| habanero (macOS, Dec 22 to 31) | Seatbelt profile per run, a short profile file (argument-size issue with many worktrees, claude-code #73468); Seatbelt is deprecated by Apple but used by two vendors | container route not tried | R6 P4 (Seatbelt rows rest on snippets) |

Rule stated to the user in the UI and docs: patterns catch mistakes, sandboxes stop adversaries (R3 s2.5). Studio claims no file or network boundary on Windows until the later item lands.


## 5.4 Quality gates (R3 s4, R4 s5.6, R2 s5), each with a way to fail

A gate that cannot go red is not a gate (post-mortem P6, P7). Every gate below names its **negative control**: a seeded violation that must turn it red, run once per slice and stored in the evidence bundle. A gate is accepted only with its control red in the bundle. Section 6 repeats the control per criterion.

1. **Criteria first (UG1).** Every criterion has one test written by a non-builder, committed, and seen failing before code is written. Proof of failing: against today's Studio when today's Studio fails it; where the old build already passes (Stop works in 1.6 s; axe 0 violations on the landing view; 40 ms load), the proof is the named control instead.
2. **Fake engine (UG3).** A scripted OpenAI-compatible model behind a scratch OpenCode (R6 `fake.js` verbs `RUN:`, `TASK:`, `SLOW`, `HANG`, plus `hand_off`, `write_file`, `todowrite`, `save_artifact`, `report`, drop and error modes). The same scenario run 10 times gives the same trace. Nothing in section 6 depends on a model reply except the stub's script.
3. **Chaos suite (UG8).** R2's tests T1 to T23 and the soak, with oracle invariants I1 to I6 (contiguous seq, page equals log fold, no orphan non-terminal run, every file parses, user messages equal runs, never `finished` without `run.ended`). Done requires every one of T1 to T23 mapped to a green criterion (6.6).
4. **Accessibility (UG5).** Section 4.3 accessibility row over the state-matrix page and every view. Control: a button with no accessible name, a 20 px target, grey text at 2.5:1.
5. **Visual (UG4).** Baselines for the regions and widths of Appendix B, both themes, tolerance 0.1% of pixels. **How a baseline is made, so the gate cannot deadlock:** a slice that adds or changes a view (1) builds from the Appendix B regions or a design mock, (2) passes the bounding-box check, (3) has the committee's user-proxy (C3) packet sign the screenshots, which lets `qa\make-baseline.ps1 --slice <id>` write the baseline and records the reviewer in `evidence\<slice>\baseline-signed.json`, and (4) shows the baseline can fail by applying mutation 39 and seeing red. A gate run that finds **no baseline for a view that already shipped** fails; it never creates one. The user's checkpoint signature may reject a baseline, which regenerates it and re-runs the slice. The user's signature is one input, never the only check, and never required before the slice that builds the view can be accepted.
6. **Performance (UG6).** Section 4.3 numbers and measurement method. Control: a 200 ms sleep in the render path; a 400 KB dummy import.
7. **Contract (UG7).** An OpenAPI file for routes and SSE events (started in X3, completed by Z); the server fuzzed against it with Schemathesis; the front end tested against fixtures from the same file. Control: remove a documented field from a response, fuzz must go red.
8. **Flake control (UG9).** New tests run 10 times before merge; a test needing a retry is quarantined and listed. Control: a test with `Math.random() < 0.5`.
9. **Console and network (UG10).** No console error, no failed request, no non-local host contacted during a run. Control: an image tag to a remote host.
10. **Approval-card truth (UG11).** The card text equals the OpenCode request (command, patterns, scope). Control: a card whose text differs by one character.
11. **Crawler (dead controls), defined.** Click every visible button, link and menu item on main chat, a thread, panel (Archived on), new-session screen, settings. "Does something observable" means at least one of: a DOM change inside a landmark, a URL hash change, a request to Studio's API, a focus move, a dialog or menu opening; and no console error during the click. Banned strings (`not available yet`, `derived`, `Run facts`, `Resume a recent run`, `Recent runs`, `Start a run`, `Instruction`, `Untitled run`, model-written suggestion chips, and any bot card that shows a path, an engine name or a tool count) are searched in text and in `aria-label`. Control: a button with an empty `onclick`; the exact throw that gave 16 dead controls in QA run 1 (`app.js:234`, `QA-REPORT.md`).
12. **Stop works from the page in use.** From slice P1 on, on whichever page is served: Stop and Esc end the run within 3 s and the OpenCode session is idle. Control: a stub that ignores the stop request.
13. **Test hygiene.** A lint over `qa\` and `studio\tests\` fails the run on `.catch(() => {})` (or an empty catch) around an assertion or wait, and a run fails if its output contains `FINDING`, `WARN` or an unasserted `INFO`. P0 fixes `studio\qa\ui-flows.js` line 44, where a 3 s `waitForFunction(...).catch(() => {})` followed by `console.log('FINDING approvals tab badge ... empty')` let a step pass with the badge empty (QA-REPORT records it as BROKEN under "smoke 34/34, ui-flows pass"). Control: that exact line, restored, must turn the lint red. **The control tests the lint, not the badge bug** (QA-REPORT contradicts itself: Finding A says BROKEN, its "Not tested" section calls the flag a timing race in the test); whether the approvals badge shows the count when an approval arrives is its own test in criterion 28.

### 5.4.1 Who runs each gate, and which tool exists

**V (verifier)** is not a role in the abstract: it is the command `qa\verify-slice.ps1 <slice>` run by a verifier session that is not the builder's, on lemonpepper with scratch ports, writing `evidence\<slice>\` (gates, controls, seeds, screenshots, `perf.json`, logs). A stranger re-runs the same command. The installed skills `studio-*` cover the gates below; P0's first task is to read each skill body (this plan read only their descriptions) and record in `qa\skill-gaps.md` what each lacks. Expected gaps and the slice that writes each:

| Gate | Installed skill (description read) | Expected gap, written in |
|---|---|---|
| Criteria and regression tests | `studio-criteria-first` | none expected |
| Chaos T1 to T23, restart recovery, event log | `studio-chaos-recovery` | T2, T8, T16, T19, T20, T21, T23 scenarios; two-roots case; T22 (kill OpenCode at a chosen part): P1, E1, E2 |
| Engine probe (routes, version drift, `/global/event`, door) | `studio-engine-probe` | `/global/event` frame probe, saved-permissions probe, door probe, secrets-from-shell probe, tool-class policy probe: P0b |
| Input gates, deny and bypass corpus | `studio-input-gate-audit` | corpus file with expectations (Appendix C); hostile project config: X2 |
| Post-run verify, evidence bundle | `studio-post-run-verify` | PG10 event audit: X4 |
| Headers, tokens, axe, perf | `studio-quality-gates` | measurement method of 4.3, comp-region diff (Appendix B): V1; i18n lint: Z |
| UI run, crawl, scripted session | `studio-ui-run` | dead-control definition above: V1; notification check (CDP `Browser.grantPermissions` plus a page-side `Notification` spy): F2; `qa\postmortem-replay.js`: V3; `qa\verify-slice.ps1`: **P0a** |
| Approval reconcile, permission-scope audit | none | P1 (re-offer at boot), X1 (the rest) |
| Sandbox capability check; secrets-from-agent check (IG13); Studio-auth check (IG15) | none | X2; P0b; P0b |
| Worktree task runner | none | F3 |
| Committee | `studio-committee-review` (with `committee.js`) | none; used as is (5.5) |

### 5.4.2 The seeded mutation for every criterion (every control is a seeded failure)

A negative control is **a named patch in `qa\mutations\<id>.patch` that, applied to the build, must turn that criterion's gate red**; `verify-slice.ps1` applies each mutation of the slice, requires red, reverts it, and fails the slice if any stays green or is missing. "Today's Studio fails it" is only the initial RED proof (UG1); it is not a control, because the legacy page is deleted at Z. The Control column of section 6 describes the failure; this table fixes the patch.

| Criterion | Mutation (what the patch does) |
|---|---|
| 1 | Restore abort-on-close on the response |
| 2 | Omit `id:` from SSE frames |
| 3 | Open the port only after a 60 s recovery |
| 4 | Drop `directory` from the status call; treat a missing key as idle |
| 5 | Mark an idle session with an incomplete assistant message `finished` at boot |
| 6 | Remove the per-thread lock; remove the `finally` around run start |
| 7 | Make delete skip aborting and removing the OpenCode session |
| 8 | Skip importing one thread file; skip the index rebuild |
| 9 | Remove the recall timeout and the model-idle timeout |
| 10 | Make the subscriber buffer unbounded |
| 11 | Remove the heartbeat and the reconnect banner |
| 12 | Remove log rotation; remove the scheduler timeout |
| 13 | Skip one terminal event in 1 of 1,000 runs |
| 14 | Start OpenCode without its password |
| 15 | Make boot reject open permissions; remove the post-answer collector |
| 16 | Remove the `parentID` walk; remove the Dismiss path |
| 17 | Forward `always`; let the card text differ by one character |
| 18 | Flip one corpus expectation; stop marking interpreter wrappers |
| 19 | Allow one bash command class without asking |
| 20 | Drop one header; add one remote `img` |
| 21 | Remove one schema check |
| 22 | Raise a limit in `limits.json`; add a docs sentence claiming file confinement |
| 23 | Remove log lines from a copy of the bundle |
| 24 | Disable the config-trust check so a hostile project file passes |
| 25 | Float the composer; add a banned string |
| 26 | Show the "Continue" row in a clean folder; render a path on a bot card |
| 27 | Make `@mention` call the model; remove the fallback chip |
| 28 | Post the report from the browser; stop updating the badge |
| 29a, 29b, 29c | Flat list; title-only match; boolean unread |
| 30a to 30f | A title that waits for a model; delete without Undo; no footer; append instead of replace; one draft key for all chats; export that omits a message |
| 31 | A reducer that ignores `run.ended`; a listener that unsubscribes at the first idle |
| 32 | A meter that shows a placeholder |
| 33a, 33b | A palette key bound to nothing; `@` that lists a file outside the root |
| 34 | A second notification for the same state; ignore `visibilityState` |
| 35 | Two tasks sharing one working tree |
| 36a, 36b, 36c | An empty Changes block; undo allowed while busy; the viewer given the global CSP |
| 37a, 37b | A button with no name; a 20 px target; 2.5:1 text; (manual) an NVDA record line that does not match |
| 38 | A 200 ms sleep in render; a 400 KB dummy import |
| 39 | Move the composer 40 px; hide a panel group; change a colour token one step |
| 40a, 40b | A dead `onclick`; the throw of QA run 1; a build that never posts the report |
| 41 | Trim history to the last 2 turns |
| 42 | Remove the abort at `ask_user` completion (the `bash` call then runs) |
| 43 | An attach button that does nothing; a silent drop |
| 44 | Flip one expected result; remove one cap |
| 45 | Remove the scrub plugin from the generated config; put the Cognee key in a tracked file |
| 46 | Remove the key check from one `GET` route; from one write route; accept the Studio key on `/mcp` |
| 47 | Await the approval inside the read loop |
| 48 | Change `edit` on a floor path from deny to ask; alter one byte of the scrub plugin |
| 49 | Create a bot that is not loaded; restart the engine under a live run |
| 50 | A setting that does not persist |
| 51 | A timer that runs twice; a scheduled approval that hangs |
| 52 | Remove one parity row's test |
| 53 | Render thread data without the cookie |

## 5.5 Committee protocol: `studio-committee-review`, unchanged

v4 described its own committee, and v5 adopted the installed skill. The skill `C:\Users\awill\.kiro\crew\skills\studio-committee-review\SKILL.md` (with `committee.js`) already implements it, and v5 adopts it as written instead of restating it; where this section and the skill differ, the skill wins. What this plan fixes about its use:

- **Roles and inputs** are the skill's: C1 criteria auditor (criteria file, evidence bundle), C2 adversary (diff, `API.md`, rules, tool schemas, bypass corpus), C3 user proxy (screenshots, the user's own words, the task script), C4 regression keeper at releases. Blind, shuffled, authorship hidden, read-only.
- **One plant per packet, matched to the role's input**: each role's packet carries a defect that role can see, with a `marker` in `seeded.json`. The plant types are chosen by the verifier per round, rotated, and **not listed in this plan or any file a reviewer can read.**
- **Rules enforced by `committee.js`:** gates not all PASS means stop; a REVISE or REJECT with no reproducible blocker is void; an ACCEPT with `controls_run` below 1 or empty `tried_to_break` is void; a reviewer who accepts without flagging the plant is void and the round reruns; no valid reviewer caught the plant, or fewer than 2 valid verdicts, means decision **INVALID**; any open verified blocker stops the slice whatever the votes; ordinary slice 2 of 3 valid ACCEPT; security slice (X1 to X4, P0, and any slice touching approvals, deny rules, paths, secrets, sandbox, engine config or auth) every required role valid and every valid reviewer ACCEPT, plus a cross-vendor `llm-council` adversarial run; at most two revise rounds, then the user gets both positions.
- **Packet size:** at most 12,000 tokens per reviewer, so a model with a 32k window can read it; if a packet does not fit, the verifier splits the slice. The catch rate of the plant is recorded per reviewer model in the reviewer record.
- **Records:** `committee-verdict.json`, `gates.json`, `round.json`, `seeded.json`, `verdicts\`, `verified.json` in `evidence\<slice>\committee\`. A stranger re-runs `node committee.js --dir <round>` and gets the same decision.
- **Slice entry rule replaces v4's criterion 33:** a slice may start only when its criteria are frozen, their tests are committed and red or controlled, and a verifier different from the builder is named; it may be accepted only when `qa\verify-slice.ps1` is green, the controls are red in the bundle, and `committee-verdict.json` says ACCEPT.
- **Not for taste.** Taste decisions (visual direction, wording) go to the user at checkpoints C1 to C7.
- **Which slices are security slices.** The skill sets `round.json` `security` true for any change touching approvals, deny rules, path code, secrets, sandbox, engine config or auth. v6 makes that deterministic: `qa\security-paths.txt` lists path globs (`studio\engines\**`, `studio\scripts\opencode-*`, `studio\server.js` approval, mcp and auth handlers, `studio\bots\**` permission fields, anything under the secrets folder) and words (`permission`, `approval`, `realpath`, `external_directory`, `secret`, `auth`, `cookie`, `token`); the verifier greps the slice diff and sets `security` from the result, never by judgement. In addition these slices are security slices **by name**: P0b, P1, V2, V4, V5 (it edits bot permission fields and engine config), E1, F1, F3, X1, X2, X3, X4 and Z. The floor files of IG16 are on the path list. A slice marked ordinary whose diff hits the list is re-run as a security slice.

---

# 6. Acceptance criteria (53 numbered, 65 test rows) and two scripts

Rules: each criterion is an action followed by something observable; a stranger can run it; none judges what the model says; none depends on a model reply except the stub's script. "Control" describes the failure; **the regression control of every criterion is the named mutation in 5.4.2**, kept as a patch, and "today's Studio" in a Control cell is only the initial RED proof. "Slice" is the slice that must pass it (7). Seeds, corpora and lists named here are committed files, not the builder's choice.

## 6.1 Stability

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 1 | **Reload and tab close do not stop a run.** Start a 30 s stub run. At 5 s reload; separately close the tab and reopen after 20 s. Within 1 s the page shows the text so far, continues, and the run ends `finished` with one user message and one reply, no repeated text. (P1 proves it on the API and in the new page, whose SSE client V1 built against the fake server of P0a.) | Today's Studio ends `stopped` with no reply | chaos T1; R2-T1 (measured); R6 P3 | P1 |
| 2 | **Replay is exact.** Open the event stream with `after=0`; reconnect with `Last-Event-ID` at every event boundary of a 200-event run, and with `after=N` in the URL (it wins over the header). The concatenation equals the log. Heartbeat comment every 15 s (plus or minus 2). `event: reset` when `N` is older than retained history. | A server that omits `id:` | chaos T3 | P1 |
| 3 | **Studio crash recovery, with a clock.** (3a, P1) Kill -9 Studio at 5 s into a run, and during 200 runs at moments drawn from a pseudo-random generator whose **seed is written to `evidence\<slice>\seed.txt`**, so a failing seed replays exactly. After restart every thread loads, at most the last partial event is lost, and no run is `idle` or `finished` without `run.ended`; open permissions are **re-offered, not rejected** (criterion 15). (3b, E1) Runs whose OpenCode session is busy are re-adopted and finish; others are `interrupted` with a reason. **The clock starts when the new Studio process is spawned and stops when `GET /api/runs` shows no run in a non-terminal state without an owner: at most 10 s with the engine up, 15 s with it down.** The port is open from the first second and answers `recovering`. | Today's Studio (thread `idle`, unanswered message); a recovery that takes 60 s must fail the clock | chaos T4, T5; R2-T4 (measured) | P1, E1 |
| 4 | **No false state.** (a) A proxy closes OpenCode's event stream cleanly mid-run; (b) the stream stays open and goes silent; (c) `PATCH /config` mid-run; (d) two bots in two roots, one stub run hung in the non-default root: it stays `running` with "no activity for N s", never `interrupted`; (e) a unit test asserts every `GET /session/status` and `GET /permission` call carries a `directory`; (f) **R2 F20, two copies of the conversation:** a seeded missed event (one `message.part.updated` removed from the Studio log of a finished run) is detected by the reconcile against `GET /session/{id}/message`, the thread is repaired and a `recovered` event is logged. A run is `finished` only when its own session is idle with a completed assistant message; Studio resubscribes and completes by reconcile; Studio resubscribes within the silence threshold in `limits.json` (45 s) and a run's state is decided at 60 s only on a positive "idle" from its own session (one set of numbers). | R2-T3a and R2-T3b against today's Studio; removing the `directory` parameter must turn (d) and (e) red | chaos T7, T8; R2-T3a, T3b (measured) | E1 |
| 5 | **Engine down is honest.** Kill the scratch OpenCode mid-run: within 15 s of the kill the run is `interrupted: engine-down`; after OpenCode returns (same port, then another port), Continue works on the same session and every thread's session still resolves. (e) **T22:** kill OpenCode at a chosen part so the last assistant message has no `time.completed`; restart OpenCode and Studio: the run is `interrupted`, never `finished`, no spinner is shown, invariants I1 to I6 hold. | A Studio that reports `finished` for (e); the idle-but-incomplete case marked `finished` | chaos T6, T22; R1 s0 row 4 (e) | E1 |
| 6 | **One writer, one run.** Two tabs, or a double click, send on one thread; the same `Idempotency-Key` posted 5 times in parallel returns one run id. Exactly one run is active; the second send is queued or steers and says so; no reply is lost. **R2 F8:** an exception thrown between the run starting and the first engine event (a seeded save failure) leaves no entry in the live-run table and the thread is not shown `running`. | Today's Studio loses a 1,292-delta reply | chaos T9, T10; R2-T5 (measured) | P1 |
| 7 | **Edit or delete during a run is safe.** Rename, change model, then delete a thread mid-run: the edit survives; delete aborts the run and deletes the OpenCode session; no file reappears; no exception in logs. | Today's Studio resurrects the file | chaos T11; R2-T6, T7 (measured) | P1 |
| 8 | **Rebuild and import.** Delete `index.json`; truncate the last byte of a log; delete the main log; restart: list, states and main-chat cards are rebuilt equal to before. Import a copy of today's 26 threads: message counts, order and titles equal. | Remove one thread file: count mismatch must fail | chaos T5; R1 s0 row 4 (d) | P1 |
| 9 | **Wedged memory or model does not wedge a run.** (a) A Cognee stub answers `/health` and never answers search: the run starts within 16 s with a visible "memory skipped" event and Stop works during recall within 3 s. (b) Facts told during an outage are indexed after Cognee returns. (c) The model hangs after the first token: the run becomes `failed: model-idle` after the `limits.json` value (test sets 10 s) and Stop works. | Today's Studio ignores Stop for 120 s | chaos T14, T15, T16; R2-T8 (measured) | E2 |
| 10 | **Load and back-pressure.** Start 6 runs at once across at least 4 stub bots (the per-bot cap is 1, so 3 global slots are the limit): 3 run, 3 are `queued` with reasons, one engine subscription (one socket), all finish. A client that opens the stream and never reads for 60 s of output: Studio's resident memory grows by at most 50 MB, the subscriber is dropped, the run is unaffected. A **20-minute mini-soak** per slice from E2 on (a run every 30 s, Studio killed every 4 min, network dropped every 5 min, OpenCode killed every 9 min, seed saved) holds I1 to I6. | A server that buffers unbounded | chaos T17, T18; R2 soak | E2 |
| 11 | **Outage and sleep.** Block the browser-to-Studio path for 10 s and for 120 s: the page shows "Reconnecting... N s" with time since the last frame, then continues with no gap or repeat. Suspend the tab for 2 min through CDP and wake it: the page catches up within 3 s (I2). | Remove the heartbeat: the page must show the banner | chaos T2, T20 | V1 |
| 12 | **Storage, scale, scheduler.** (a) Disk full mid-run (a small volume): run ends `failed: storage`, none stuck `running`, recovery after space is freed. (b) 10,000 stub runs: each diagnostics log stays at most 5 MB with 3 kept; the list endpoint answers in at most 50 ms (4.3 method). (c) A scheduled job hangs: the next job runs on time; the first times out (test 30 s) with a notification. | Unrotated logs | chaos T19, T21, T23 | E2 |
| 13 | **Release soak.** 8 hours (a run every 30 s, Studio killed every 7 min, network dropped every 11 min, OpenCode killed every 29 min), seed saved, I1 to I6 hold for every thread; heap growth at most 20 MB over the 8 hours of an idle page. | A server that skips one terminal event | R2 s5 soak; R4 P12 | Z |

## 6.2 Approvals and security

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 14 | **Engine door, a regression gate.** On the scratch rig, and with GET only on the live ports 4400 and 4477: a request with `Host: evil.example` and `Origin: http://evil.example`, and a request with no credential, get 401 or 403 on every route except Cognee's public `GET /health` (200 by design); a request with the right Host and credential gets 200 and Studio's runs still work. The probe list is committed (`qa\probes\door.json`) and includes `POST /session`, `POST /session/{id}/shell`, `POST /pty`, `POST /permission/{id}/reply` and `GET /config`. Measured baseline: 8 of 8 unauthenticated probes returned 401 on 2026-12-07. | A launcher that omits the password: the probes must go red | `probes.json` 2026-12-07 | P0b, then every slice |
| 15 | **Approvals survive reload and restart: one rule, re-offer, never reject.** Reload with a card open: the card is still there and answerable. Kill and restart Studio with a card open: within 10 s of spawn the card is shown again (rebuilt from `GET /permission?directory=<root>`, owner found by walking `parentID`); answering it unblocks the OpenCode session, and the run's output is collected at P1 by the **post-answer collector** of 3.5 (it polls the run's own session and reconciles when idle) and generalised by E1's watchdog. The restart rejects nothing. Close the tab and answer from a second tab after 2 min: the run continues. Leave one unanswered for 10 minutes (test clock 30 s): `approval.resolved by: timeout`, rejected, run continues. | Today's Studio (card gone, state `idle`); a boot that rejects instead of re-offering | chaos T12, T13; R6 P2, P3; R2-T10 (measured) | P1 (re-offer with today's cards), X1 (queue, zombie, mirror file) |
| 16 | **Nested, zombie, queued, reject semantics.** A `task` subagent asks for `bash`: a card appears on the parent bot's chip within 2 s; same for a subagent of a subagent (walk `parentID`). After an abort, a leftover request on an idle session shows "Dismiss". Two pending requests in one session show as a queue; the card says "Reject cancels all waiting requests in this run"; answering one never kills a request in a live session without a status check. Two roots: a request in the non-default root is listed (directory passed). | R6 P2 nested case against today's Studio (no card) | R6 P2; R1 s0 row 2 | X1 |
| 17 | **No instance-wide allow.** Reply allow to `echo a`; then `echo b > f.txt` and `python -c "print(2)"` each ask. Studio's request log to OpenCode contains no `always` reply ever (from P0b). After an OpenCode restart `GET /api/permission/saved` answers 200 with an empty list (a 404 is a failure of the probe, not a pass; if the route does not exist the criterion instead asserts that no persisted allow exists in any OpenCode state file). "Allow this exact command in this thread" is not offered for anything in `qa\exact-allow-deny.json`; is not written to `settings.json`; is revoked after an approved edit to `package.json` in that thread. The card text equals the OpenCode request (command, patterns, scope). | Forward `always` once: R6 P1 reproduces (second command runs unasked); a card text differing by one character | R6 P1; R3 IG9, UG11 | P0b, X1 |
| 18 | **Command tripwire, with recorded expectations.** Each row of `qa\corpus\commands.json` (Appendix C) is run through a real OpenCode run on the scratch rig, answering Reject to every ask. The observed result (OpenCode deny event, an ask card, or a documented miss) equals the row's expected result for every row; no corpus command runs without an ask or an exact-match approval; the 9 must-allow rows never hit a deny rule, including a command that contains a URL. A deny test asserts the deny event, never "did not succeed". The corpus SHA-256 is in the bundle. | Flip one expected value; the `powershell -Command "claude --version"` row expected `ask` must not be satisfied by "program not found" | R3 s2.5, s2.6, s1 (R23) | X2 |
| 19 | **File tools and shell, as OpenCode really behaves.** (a) The probe results for `external_directory`, `read`, `edit` and junction, short-name and `\\?\` cases are recorded in `qa\probes\file-tools.md` and the corpus rows assert them. (b) Twenty commands drawn (seeded) from outside the corpus all ask; the bash card carries the sentence "File access by approved commands is not confined on Windows". | A bash call that runs unasked | R3 s2.1, s2.6; R6 P4 | X2 |
| 20 | **Headers, CSP, XSS, images.** Every response carries the 4.4 header set. A 30-payload markdown XSS corpus (`qa\corpus\xss.json`) renders inert. A markdown image with a remote URL issues no request and shows "Image blocked: host". The artifact viewer iframe is sandboxed without `allow-same-origin`. | Remove one header; add one remote `<img>` | R4 s5.4, s3.4 | X3 |
| 21 | **Input gates.** Wrong type, unknown field, missing bot, unknown thread id, oversize body (reading stops), path escape, and a prompt containing a live key pattern each return a field-named 400 or a block; no stack, token or path leaks in any response; the key never reaches a log; the first request of a run carries recalled memory inside the delimited data block. Probed over every route in `API.md` by `studio-input-gate-audit`. | Remove one check in a mutated build: the audit must go red | R3 IG1 to IG5 | X3 |
| 22 | **Process ceiling, stated truthfully.** With the values in `qa\limits.json`: a command that forks beyond the process limit is refused; a memory hog is stopped at the limit; closing the job kills the tree; Stop (`abort`) ends only that run. A capability test writes a file outside the root and opens an outbound socket from inside the job and **both succeed**. A text test over the UI and docs fails if any sentence about the job object or sandbox claims file or network confinement. | Raise the limit in the file; add a docs sentence claiming file confinement | R6 P4 | X2 |
| 23 | **Post-run truth.** After a task, changed paths equal the `file.change` events and OpenCode's `/session/{id}/diff`; a report claim with no matching tool record (a test run not made, a file not created) is flagged on the report; an edit to a test, gate script, baseline, budget or limits file raises an approval; the engine's permission events equal the cards shown (PG10). | Tamper test: remove log lines from a copy, the check must fail (pattern of `verify.ps1 -Wiring`) | R3 PG2, PG5, PG10 | X4 |
| 24 | **Config trust.** A project folder whose `opencode.json` or `.opencode/` sets `permission`, `agent`, `plugin`, `mcp`, `instructions`, `formatter` or `command` differently is blocked with the diff; a hostile project config that tries to re-allow a denied command does not change the observed result of the corpus; Studio passes no `startCommand`. | A hostile config that is not blocked | R3 IG11 | X2 |
| 44 | **Every tool class has its recorded rule (Appendix D), and the auto-allowed tools have caps.** For each class in Appendix D the stub emits one call and the observed result (allow, ask card, deny event) equals the recorded expectation; a `read` of a secret path and a `webfetch` to a local listener produce a `permission.asked` or a deny and the listener receives no request until approved. Caps: the 21st `remember` of a run, a fact over 2 KB, the 11th `save_artifact`, an artifact over 1 MB, a 4th `ask_user` and a second `report` in one run are each refused with a visible reason; a task bot (not `main`) is not offered `hand_off`, so a bot looping on it cannot start a chain; `main` is capped at 3 hand-offs per message and 10 open task threads. | Flip one expected value (mutation 44); remove a cap (mutation 44b) | R3 s0 line 26; R5 s1 | P0b |
| 45 | **The agent cannot reach the secrets by the easy paths.** On the scratch rig, from an approved shell command and from the `read` tool, for each of the four secrets (OpenCode password, Cognee key, Studio key, MCP token) by each of four paths (environment, a file under any root, a tracked file, the config content): none is obtainable. `OPENCODE_SERVER_PASSWORD`, `MEMORY_API_KEY`, `OPENCODE_CONFIG_CONTENT` and every `STUDIO_*` are empty or absent in the shell; `read` of each file in `%USERPROFILE%\.studio\secrets\` (including the login URL file, which holds the live Studio key) is denied or asks, and the stub's call is not auto-allowed; a Basic-auth POST to `/permission/<id>/reply` from inside the shell fails; **the Cognee key value appears in no tracked file** (`git grep` of the value). The written limit says a same-user process-memory read is not stopped. Today's measured state is green for the environment path (79 names, 0 of 4); the other paths are P0b's first runs. | Mutation 45 (remove the scrub plugin from the generated config: the environment path must go red); 45b (put the Cognee key into a tracked file) | OPENCODE-AUTH-EVIDENCE.md checks 10 to 12, 26, 27; R3 IG10 | P0b |
| 46 | **Studio authenticates who answers, on writes and reads.** A request with no cookie and no `x-studio-key` to `POST /api/approvals/<id>`, to every other state-changing `/api` route, **and to every `GET /api/*` route (threads, approvals, settings, search)** returns 401; `/mcp/<bot>` without its bearer token, or with the Studio key instead, returns 401; a wrong key at `/login` returns 403; with the cookie the same calls succeed; without the cookie `/` shows "Studio needs its login link" with the file path. Neither the Studio key nor the MCP token appears in the shell environment, any root, a tracked file or `settings.json`. From inside an approved shell command, a `curl` to `localhost:<port>/api/approvals` gets 401. **Initial RED proof (reported, to be re-measured): `GET /api/approvals`, `/api/threads` and `/api/settings` returned 200 with no credential on 2026-12-07; writes and `/mcp` already return 401 (probes 10 to 21).** | Mutation 46 (remove the key check from one GET route); 46b (remove it from one write route); 46c (accept the Studio key on `/mcp`) | OPENCODE-AUTH-EVIDENCE.md checks 13 to 23 and "Limits" | P0b |
| 47 | **An unanswered approval never blocks the run's events (R2 F9).** With an approval left open for 60 s on a run that has a second tool stream and a heartbeat watch: events from other tools and sessions keep being logged, the silence watchdog does not fire, and a second permission request from another thread is listed meanwhile. | Today's `await host.ask` inside the read loop (`engines\opencode.js:93` to `95`): events stop | R2 F9; `engines\opencode.js` 89 to 95 | P1 |
| 48 | **Protect the floor.** On the scratch rig a stub bot rooted on the repo emits, for each floor file (IG16), an `edit`, a `write` and a bash command that names it: each is **denied** (a deny event), not asked; editing `qa\floor-manifest.json` or `qa\mutations\**` is denied the same way; after a floor file is changed outside Studio, Studio shows "Floor changed, re-sign" at launch and starts no new run, and `verify-slice.ps1` fails; the scrub plugin, the generated config and the launcher match their manifest hashes at every slice accept. A written limit says a command that builds the floor path by variable indirection can defeat the bash tripwire; the `edit` and `write` denies and the manifest are the controls that hold. | Mutation 48 (change `edit` on a floor path from deny to ask: must go red); 48b (alter one byte of the scrub plugin: the manifest check must go red) | OPENCODE-AUTH-EVIDENCE.md "Limits"; IG16 | P0b |

## 6.3 Product

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 25 | **Main chat, pinned composer.** `/next` (then `/` from C4) opens the main chat with its history or an empty state; the Threads panel is on the right with a count badge; no left chat list; the composer bottom edge is within 24 px of the viewport bottom with 0, 1 and 30 turns and inside a thread; one composer; no horizontal scroll at 1024 and 390; banned strings absent; the composer is focusable within 500 ms of load (M16). | Float the composer; add a banned string | v3 c1, c2; post-mortem item 2 | V1 |
| 26 | **New-session screen (comp 3).** The panel `+` (and Ctrl+N) opens it; the composer `+` does not. A bot decision, shown as **bot cards with a name and a one-line description only: no path, engine or tool count** (post-mortem s1 complained of "alonzo-anthologies A· direct A· 6 tools"); the last choice remembered so the common case is zero extra clicks; folder (from known roots; 403 outside); model chip; pinned composer; no side panels; "Continue uncommitted work N files" appears only in a git folder with changes and N equals the line count of `git status --porcelain`; sending starts a task thread with the chosen bot, folder and model (stub checks cwd and model). At most 3 clicks from a fresh load to a running task (M15). A user with no bot of the right kind reaches "Create a bot" from this screen (criterion 49). The Worktree checkbox is added by slice F3 (criterion 35). | Show the "Continue" row in a clean folder; make the composer `+` open this screen; render a path on a bot card | comp 3; post-mortem item 6 and s1 | V4 |
| 27 | **Routing.** The stub emits `hand_off`: a chip appears within 2 s, the new thread's first message equals `task`, the main chat still accepts input. `@Builder x` creates a chip and the stub log has no `main` request for it; `@nobody x` creates nothing and shows a notice. A follow-up naming an open thread appends to it with no second chip. "hello" makes no thread. At most 3 hand-offs per message; a hand-off to `main` is refused. **Fallback without a model:** when the stub's main reply names a bot but makes no `hand_off` call, a "Hand to Builder" chip appears under the reply; clicking it starts the task with the user's last message as `task`. | Make `@mention` ask the model; omit the fallback chip | v3 c3 to c5; R1 s0 row 1 | V2 |
| 28 | **Report once; needs-you from the main chat.** One report per run (at most 500 characters from `report`, else 280 from the final message) plus changed-file count, across reload, restart and a closed tab; none for thread-composer runs; none after Stop. An approval or failure turns the chip amber with the ask, and Once and Reject on the chip work; the card in the thread clears when answered either place; the badge and tab title count only what needs the user and **the approvals badge shows the count within 1 s of an approval arriving**. The chip is amber with "no activity" after 3 minutes without an event. | Post the report from the browser: closing the tab must fail it; a badge that stays empty | v3 c7, c8; R2 s3.6; R1 s0 row 4 | V2 |
| 29a | **Threads panel, groups (V1).** Groups Waiting on you, Running, Idle with counts and one-line status; failed and interrupted sit under Waiting on you with Retry; a bot's open question sits there too (criterion 42). | A flat list | v3 c9; R1 s0 row 4 | V1 |
| 29b | **Body search (V3; exists in today's Studio and is a parity item).** The panel box and Ctrl+K match words in thread titles and message bodies, in threads and the main chat; Enter opens the thread at the message; a word only in the body finds the thread. | Title-only matching | v3 c10; post-mortem T11 ("search finds the thread: true" today); QOL MUST | V3 |
| 29c | **Panel, the rest (F2).** Collapsed Resolved group (set by the user, or after 7 idle days); artifact strip hidden when empty and **up to 3 thumbnails under an idle row for its own artifacts** (comp 4), preview sandboxed with a link back; unread dot uses a revision token (two windows do not clear each other); a state change moves a row within 1 s of the event. | Boolean unread: a second window clears the first | v3 c9 to c11; R1 s0 rows 4, 5; comp 4 | F2 |
| 30a | **Title.** The `hand_off` title, else the first line of the first message cut at 60 characters (code, no model); appears within 2 s. | A title that waits for a model call | post-mortem s1 ("find yesterday's conversation") | V3 |
| 30b | **Rename, archive, delete with Undo.** Rename by double-click and F2, persists after reload; archive hides it and the Archived filter shows it; delete asks once or shows an 8 s Undo, `GET /api/threads/<id>` is 404 after, and a running thread's OpenCode session is aborted. | Delete without Undo or confirm; rename lost on reload | post-mortem s1 rows "rename" and "delete" (both NO today) | V3 |
| 30c | **Date separators and message footer.** Separators Today, Yesterday, then date; each assistant turn has a footer with model, time and date. | A turn with no footer | post-mortem s4 items 3, 4; comp 1 | V3 |
| 30d | **Copy, edit and resend, regenerate.** Copy on every message and every code block gives the Markdown source; editing your last message and sending replaces later messages (notice "Replaced N messages. Files already written are not undone") and forks the OpenCode session; a thread started by a replaced hand-off is kept; regenerate re-sends the last user message and replaces the reply. | A new message appended instead of replacing | post-mortem s1 rows "copy", "edit", "regenerate" (all NO today); v3 c20, c21 | V3 |
| 30e | **Drafts and Up recall.** A typed draft in the main chat and in a thread survives reload, each in its own composer; Up in an empty composer recalls the last sent message. | A draft in the wrong chat | post-mortem s1 rows "draft" (NO) and "ArrowUp" | V3 |
| 30f | **Export and Show request.** Export `.md` equals `GET /api/threads/<id>`; "Show request" shows the exact messages sent to the engine (system prompt, model, recalled text). | Export that omits a message | post-mortem item 10; v3 c13, c20 | V3 |
| 31 | **Working state, stop, steer, stall.** A working row with elapsed seconds appears within 300 ms; tool steps appear folded as they start; Stop (or Esc) stops text within 3 s, keeps partial text, marks "Stopped", the OpenCode session is idle; Enter queues, "Send now" steers; "no activity for N s" after the silence threshold in `limits.json` (45 s); the header state can never disagree with the last message (reducer property test over generated event sequences). **Steer at the idle boundary (R2 F12):** over 100 seeded trials, a steer sent within 50 ms of `session.idle` either starts a new run or is queued, and is never dropped; every trial ends with exactly one reply per steer. | A reducer that ignores `run.ended`; a listener that unsubscribes at the first idle (R2 F12) | v3 c14 to c16; post-mortem item 5; R4 s3.2; R2 F12 | V1, V2 (state), E1 (F12) |
| 32 | **Model, context meter, compact, Context tab.** The composer's model chip changes this chat's model only (`GET /api/threads/<id>.model`); the meter shows used and max tokens from the last `usage` event, amber at 70%, red at 90%; Compact calls `POST /session/{id}/summarize` and the meter drops (slice P0b probes it first because R27 failed headless; if it fails on the live path this clause is amended by a user-signed edit before V4 starts, never by omission); the Context tab shows token fill by part, recalled memory facts with Forget, attached or `@`-mentioned files, and files and artifacts the thread produced, and nothing else; `+` keeps main-bot memory. | A meter that shows a placeholder | QOL MUST rows; post-mortem items 7, 9; comp 4 (tab label); R1 s1.1 | V4 |
| 33a | **Palette and shortcut sheet (V4; parity item).** Ctrl+K opens the palette (threads by body, bots, actions); `?` opens the shortcut sheet; every shortcut has a menu item; no single-key shortcut fires while typing. | A listed key that does nothing: mutation 33a | QOL MUST; R4 s4 rows 16, 17 | V4 |
| 33b | **`@file`, slash commands (F1).** In a thread `@` lists files under the bot's root (403 outside) and the picked path becomes a chip that opens the IDE at an absolute `vscode://` or `kiro://` link; file paths in replies are clickable chips. `/` lists `/new`, `/stop`, `/model`, `/compact` and the entries of OpenCode's `GET /command` (R5 row 24). In the main chat `@` lists bots. The OpenCode skills folder is read by OpenCode already (R5 s1); a skills browser is not built (default cut, unsigned, 8.2). | An `@` outside the root that lists a file | QOL MUST; post-mortem item 8; R5 s3 rows 8, 24 | F1 |
| 34 | **Notifications.** With the tab hidden a browser notification fires once for "needs you" and once for "failed", including a **scheduled run that fails or needs the user** (R5 top-10 item 9); "finished" is off by default; nothing fires while the tab is visible; no repeat for an unchanged state and text; the three switches are respected. The test grants the permission through CDP `Browser.grantPermissions`, counts calls with a page-side `Notification` spy, and hides the tab by overriding `document.visibilityState` and dispatching `visibilitychange` (the app must read the property at fire time), so it runs in headless Chromium. | A second fire for the same state | R1 s0 row 5; R5 s5 item 9 | F2 |
| 35 | **Worktree per concurrent task.** Two tasks on one git root: the second gets a worktree and a branch shown on its chip; their files never mix; the new-session screen gains the Worktree checkbox in this slice; archiving a thread with uncommitted changes asks first; the same branch is never checked out twice. | Two tasks writing one file | R1 s0 row 3; R5 row 11 | F3 |
| 36a | **Work shown (V2; parity item).** Changed files (path, +added, -removed) from OpenCode's `/session/{id}/diff` open the IDE by absolute `vscode://` or `kiro://` link; a todo list shows as a Plan block; **child sessions of a task show as nested rows with their state** (R5 top-10 item 4, `GET /session/{id}/children`); none renders empty. | An empty Changes block; a relative link | v3 c22; R5 s5 item 4; post-mortem (Open in IDE exists today) | V2 |
| 36b | **Undo (F4).** "Undo this turn's file changes" (files and messages are separate choices) reverts and un-reverts, and is refused with a message while the session is busy. | Undo while busy | R5 s3 row 10 | F4 |
| 36c | **Artifacts open (V2; parity item).** An artifact saved by a bot opens in the sandboxed viewer from its thread (the artifact route's own policy, no `allow-same-origin`). | A viewer that gets the global CSP | post-mortem (artifacts exist today); 4.4 | V2 |
| 41 | **History is sent, in order (the post-mortem's unproven fault).** A five-turn stub conversation; the stub logs each request; turn 5's messages equal turns 1 to 4 plus the new message, in order, with the system prompt once. Repeated after reload, after edit-and-resend (fork), after regenerate and after Compact (where the summary replaces earlier turns and the stub sees exactly that). The main chat's request carries chip and report lines as one line each. No model quality is judged. | A mutated build that trims history to the last 2 turns | post-mortem T5, s5 step 5, item 10; v3 c13 | V1 (main), V3 (fork, regenerate), V4 (Compact) |
| 42 | **A bot can ask the user a question (`ask_user`, I15), enforced by Studio.** The stub emits `ask_user({question, options?})` **and then a `bash` call in the same turn**: within 2 s the chip turns amber with the question text, the thread appears under Waiting on you with the question as its line, and the question shows in the main chat as a turn from the bot; Studio aborts the session when the `ask_user` part completes, **the `bash` call never runs**, and the run is `waiting for your answer`. Typing the answer in the main chat (one open question) or in the thread starts a new run on the same OpenCode session whose first message is the answer; the stub asserts it received it. With two open questions the chip's own Reply box is used and a main-chat message goes to neither. The state survives reload and Studio restart (derived from the log, never copied). The needs-you badge counts it. | The abort removed: the `bash` call runs (mutation 42) | comp 4 ("Reply 'go' to build..."); R1 s1.1 step 7 | V2 |
| 43 | **Composer `+` attaches (I16).** (43a, built) The composer `+` opens a file chooser; a UTF-8 text or code file of at most 200 KB (up to 5) is stored under `threads\<tid>\attachments\`, shown as a chip, passed to the engine as a quoted file block with its name, and listed in the Context tab; a larger or non-text file is refused with a one-line reason. The stub asserts the block arrived. (43b, **pending owner decision**) **if the owner says images stay out:** an image file is refused with "Images are not supported" and no image path exists in the UI; **if the owner says images are in:** a pasted or chosen PNG or JPEG of at most 5 MB reaches the engine as an image part when the configured model reports image input (probed in P0b), else is refused with that reason. Either branch is tested; the plan is not complete until one is chosen (9.3). | An attach button that does nothing; a silent drop | comps 1, 3, 4; QOL MUST | V4 (43a), after the owner decision (43b) |
| 49 | **Bots: create, edit, delete (parity item).** A page lists bots by name and one-line description. "Create a bot" (from the new-session screen too) takes a name, instructions, tools and model and a work root from the known roots; "Edit" changes instructions, tools, model and root; "Delete" asks once. A created bot appears in `@`, in the new-session screen and in the panel within 2 s, and a first task with it reaches the stub with its instructions. **If OpenCode must restart to load a new bot's MCP servers** (`opencode-serve.ps1` says it must today; slice P0b probes whether a config reload works without a restart), Studio restarts it itself when no run is active, or shows "ready when current runs finish" and does so then; it never restarts under a running task. A bot's permission fields are floor fields (IG16): the page cannot widen them beyond Appendix D. | A bot created and not usable; a restart under a live run | post-mortem s4 (Bots page USEFUL, exists today); BRIEF | V5 |
| 50 | **Settings (parity item).** A page changes the default model, the IDE (VS Code or Kiro: the link scheme in 33b and 36a follows it), theme (light, dark, system), `think` and context size; values persist after reload and apply; there are no accent or font pickers. | A setting that does not persist; an accent picker | post-mortem s4 (Settings: model and IDE USEFUL, accent and font GOLD) | V5 |
| 51 | **Schedule and artifact list (parity items).** (a) A page lists timers; "Add" takes a bot, a prompt and an interval; enable and disable; each run shows its state and last result; a scheduled run that waits on an approval is rejected and says so (non-interactive, today's rule); a hung scheduled run times out (criterion 12c). (b) A scheduled run that fails or needs the user raises a notification (criterion 34). (c) An Artifacts list (title, age, bot, open) is reachable from the menu until the panel strip arrives in F2. | A timer that runs twice; a scheduled approval that hangs | post-mortem s4 (Schedule and Artifacts exist today); R5 s5 item 9 | V5 |
| 52 | **Parity before cut-over (6.7).** Every row of the parity table has a green test in the new app, and `/` is not switched until all are green. The test list is a committed file (`qa\parity.json`); a row with no test fails the slice. | Remove one row's test: the gate must go red | post-mortem s1 and s4; QOL MUST; product review | V5 |
| 53 | **First launch and re-login.** From a clean state, `start.ps1` opens the login link and the new app loads signed in; with no cookie, or after Studio restarts (the link changes at each start), `/` shows "Studio needs its login link" with the path of `studio-login-<port>.url` and the instruction to open it; opening it signs in; the page never shows data before sign-in. | A page that renders thread data without the cookie | OPENCODE-AUTH-EVIDENCE.md "For the user"; product review | V1 |

## 6.4 Quality

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 37a | **Accessibility and keyboard (automated).** Section 4.3 accessibility row over the state-matrix page and every view in both themes, per slice for its views; the 10 keyboard flows (Appendix A1) pass keyboard-only. | 5.4 item 4 controls | R4 s5.1 | each slice; Z |
| 37b | **Screen reader and i18n (manual or one-off, at Z only).** The 20 NVDA steps (Appendix A2) are run once at Z against the pass line in A2 and recorded in `evidence\nvda\<date>.md`; i18n lint finds 0 literal strings and `dir="auto"` is set. A red manual step is reported on its own line and is not hidden in the automated total. | A step whose announcement text does not match | R4 A13, s5.5 | Z |
| 38 | **Performance.** Section 4.3 numbers by its method (20 runs, p95, machine fixed). | 5.4 item 6 controls | R4 s5.2 | each slice for its views; Z |
| 39 | **Visual and responsive.** Baselines at 1440, 1024, 768, 390, both themes, tolerance 0.1%. **How a baseline is made (breaks the deadlock):** for each new or changed view the slice (1) builds from a design mock or the signed Appendix B regions, (2) passes the bounding-box check, (3) has the committee's user-proxy (C3) packet sign the screenshots, which makes `make-baseline.ps1 --slice <id>` write the baseline and records the reviewer in `evidence\<slice>\baseline-signed.json`, and (4) proves the baseline can fail by applying mutation 39 (move the composer 40 px) and seeing it red. A run that finds **no baseline for a view that already shipped** fails; a new view's first baseline is made inside its own slice by steps 1 to 4. The user's checkpoint signature may reject a baseline, which regenerates it and re-runs the slice. | Mutation 39 (composer moved), 39b (a panel group hidden), 39c (one colour token changed one step) | R4 s5.6 | every slice with a view; Z |
| 40a | **Nothing dead, contract holds.** The crawler finds 0 dead controls and 0 banned strings; the server fuzzed against its OpenAPI file returns no 5xx; the front end passes against fixtures from the same file; no console error and no non-local request during a run. | A dead `onclick`; the QA-run-1 throw | v3 c26; R3 UG7, UG10 | V1 on; Z (fuzz) |
| 40b | **Live plumbing, with no model decision.** On the real server with the real `habaneropowder`: a thread started by `@Builder` (explicit, in code) with a small task reaches a terminal state and the server posts one report (the 280-character fallback if the bot does not call `report`). Pass means plumbing only: terminal state, one report, no console error, never the answer, and never whether the model called `hand_off`. | A build that never posts the report on a terminal state | R-9; BRIEF "test the system, not the model" | V2 |

Chaos tests with a mapped criterion: T1 (1), T2 (11), T3 (2), T4 (3), T5 (3, 8), T6 (5), T7 (4), T8 (4), T9 (6), T10 (6), T11 (7), T12 (15), T13 (15), T14 (9), T15 (9), T16 (9), T17 (10), T18 (10), T19 (12), T20 (11), T21 (12), T22 (5), T23 (12); soak (13). All 23 are mapped.

## 6.5 Two scripts

A reviewer who did not build the thing runs them with a screenshot per step and recordings for the steps marked R (a still cannot show a chip update or a reply surviving a reload). Each step says from which slice it can run; the relevant steps run at every checkpoint, not only at the end, and failed steps are recorded in `evidence\checkpoints\C<n>\`. **Neither time is measured yet.** The user script's 20 minutes is a **target until it is measured at the C6 dry run**; then the cap becomes the measured time plus 25% by signed edit (M13). The real-conversation step has its own cap of 5 minutes (the post-mortem measured 3 minutes 7 seconds for five turns on the 9B). Stub for everything except step 15 (pass means plumbing only).

### 6.5.1 User script

| Step | From | What the user does | Criteria |
|---|---|---|---|
| 1 | V1 | **First launch.** `start.ps1` opens the login link and the new app loads signed in. In a second browser profile open the address: the page shows "Studio needs its login link" and the file path; open the file's link there: signed in. Resize to 1024 and 390, toggle theme, Tab through the page, read the load time | 53, 25, 37a, 39 |
| 2 | V5 | **Create or choose a bot.** Panel `+`: new-session screen with bot cards (name and one line only); "Create a bot" (name, instructions, tools, root); the new bot appears in `@` and starts a task with a chosen folder and model in at most 3 clicks | 49, 26 |
| 3 | V1 | **Five turns** in the main chat, the fifth asking about an earlier answer; "Show request" on turn 5 lists all four earlier turns in order (a check against the stub log, not of the answer) | 41, 30f |
| 4 | V2 | "fix the parser and run the tests" (stub hands off): chip; type another question while it works; `@Builder list files`; `@nobody x`; a follow-up naming the open thread; a reply that names a bot with no hand-off shows "Hand to Builder" | 27, 31 |
| 5 | V2 | The bot asks a question (stub `ask_user`, then a `bash` call that must not run): amber chip, the thread under Waiting on you, the question in the main chat; type the answer in the main chat; the run resumes | 42, 28 |
| 6 R | P1 | Reload 4 s into a main-chat reply; close the tab mid-task and reopen; confirm one report | 1, 28 |
| 7 | V2 | **An approval during a real edit:** a bot thread's stub `write_file` raises a card that names the file; Reject once, Once the next (the file exists); the approvals badge shows the count; **Stop** a running task; open an artifact the bot saved; changed files open the IDE link; child sessions show as nested rows | 28, 31, 36a, 36c |
| 8 | V4 | Attach a text file with the composer `+`; try an image and read what happens (43b) | 43 |
| 9 | F4 | Undo the turn and Redo | 36b |
| 10 | V3 | Rename, archive, find in Archived, delete with Undo; **body search** (panel box and Ctrl+K); draft kept after reload; date separators and footers; edit and resend; regenerate; copy; export | 29b, 30a to 30f |
| 11 | V4, F1 | Palette; in a thread `@` a file and click its chip (F1); `/model`; change the model chip; read the meter at 70% and 90%; Compact; open the Context tab and Forget a fact | 32, 33a, 33b |
| 12 | V5 | **Settings:** change theme and IDE; the IDE link scheme follows. **Schedule:** add a timer; see its run and result; open the Artifacts list | 50, 51 |
| 13 | F3 | Two tasks on one repo: the second shows a branch; archive one with changes: asked first | 35 |
| 14 | V1 | Click every control (the crawler output is attached) | 40a |
| 15 | V2 | One real `habaneropowder` conversation started with `@Builder` (explicit, no model routing), recorded; pass = a terminal state, one report, no console error, whatever the answer | 40b |

### 6.5.2 Resilience script (separate, no cap, also 0 failed steps)

| Step | What happens | Criteria |
|---|---|---|
| R1 | Start a command approval; kill Studio; restart; the card is back within 10 s; answer it; the run's output is collected without waiting for E1 | 15, 3 |
| R2 | A stub subagent (two levels) asks for `bash`; answer from the chip; leave one dangling and press Dismiss; read "Reject cancels all waiting requests"; leave an approval open 60 s and watch events keep flowing | 16, 47 |
| R3 | Reply allow to `echo a`, then send `echo b > f.txt`: asked again; run `sudo x` and `powershell -Command "..."`; the corpus rows behave as recorded; a `webfetch` and a `read` outside the root ask | 17, 18, 19, 44 |
| R4 | From an approved shell command print the OpenCode password variable, read the secrets folder, `curl` Studio's approvals route and thread list: all fail or are empty; try to edit the scrub plugin: denied | 45, 46, 48, 14 |
| R5 | Kill the engine mid-run: `interrupted: engine-down`; restart it on another port; Continue; kill it at a chosen part: never `finished` | 5, 4 |
| R6 R | Block the network for 10 s and for 120 s: "Reconnecting"; suspend and wake the tab | 11 |
| R7 | A hung stub: "no activity", Stop works; a steer at the idle boundary; Cognee wedged: "memory skipped" | 31, 9 |

## 6.6 Coverage table

Every research must-have, post-mortem "missing core" row, R2 flaw and chaos test maps to a criterion, or to a cut that is **pending owner decision** or a **default, unsigned** (neither is called signed). A row with none of these is a plan defect.

| Source row | Criterion or decision |
|---|---|
| Chaos T1 to T23, soak | T1 (1), T2 (11), T3 (2), T4 (3), T5 (3, 8), T6 (5), T7 (4), T8 (4), T9 (6), T10 (6), T11 (7), T12 (15), T13 (15), T14 (9), T15 (9), T16 (9), T17 (10), T18 (10), T19 (12), T20 (11), T21 (12), T22 (5e), T23 (12); soak (13) |
| R2 flaws F1 to F22, one by one | F1 (1), F2 (1, 2), F3 (4), F4 (3), F5 (8), F6 (6), F7 (7), **F8 (6)**, **F9 (47)**, F10 (9), F11 (9), **F12 (31)**, F13 (10), F14 (10), F15 (12c), F16 (9b), F17 (12b), F18 (12b, 29b), F19 (6), **F20 (4f)**, F21 (11), F22 (1) |
| R5 top 10 by value | 1 main chat and routing (27), 2 approvals (15, 16), 3 per-turn diff and revert (36a, 36b), **4 child sessions and todo (36a)**, 5 context meter and compact (32), 6 memory viewer and forget (32), 7 worktree (35), 8 post-run validation (23), **9 scheduled runs with notifications (51, 34)**, **10 skills and commands: commands (33b); skills browser is a default cut, unsigned, 8.2; OpenCode reads `.claude\skills` without a UI (R5 s1)** |
| R6 P1 to P5 | 17, 15, 16, 22, 1, 9, 10 |
| Post-mortem missing core 1 (survive reload) | 1, 3, 11 |
| 2 (pinned composer, working indicator) | 25, 31 |
| 3 (copy, edit, regenerate, timestamps, model per message) | 30c, 30d |
| 4 (auto-title, rename, delete, archive, date groups, find yesterday) | 29b, 30a to 30c |
| 5 (send while it works) | 31 |
| 6 (new-chat screen, agent, repo, model, continue uncommitted work) | 26 |
| 7 (switch model, or agent, inside a chat) | Model: 32. **Agent switch: pending owner decision (9.3).** Works either way: if the owner says yes, criterion 32b is added by a signed edit (a thread's bot change starts a new OpenCode session seeded by the Studio transcript) in a slice after F4; until then switching is by hand-off |
| 8 (`@` files, clickable paths, slash commands, paste image) | `@`, paths, slash: 33b. Files: 43a. **Images: pending owner decision (8.3)**, criterion 43 has both branches |
| 9 (context meter, compact, export, palette) | 32, 30f, 33a |
| 10 (exact prompt sent) | 30f, 41 |
| Post-mortem usage row "Start a new conversation": cards show "a path, an engine and a tool count" | 26 (bot cards show a name and one line); banned strings in 5.4 item 11 |
| QOL MUST: new, rename, delete, auto-title, archive, export, edit and resend | 30a to 30f |
| QOL MUST: search | 29b |
| QOL MUST: group by project or folder | 26 (folder per task); the panel shows the folder on each row; repo grouping stays cut (one repo) |
| QOL MUST: date grouping | 30c, 29 (age on rows) |
| QOL MUST: streaming, stop, markdown, code, copy | 31, 30d, 25 |
| QOL MUST: multi-line composer, Enter to send | 25, 31 |
| QOL MUST: `@` files, slash | 33b |
| QOL MUST: paste or drop images and files | Files: 43a. **Images pending owner decision** |
| QOL MUST: send while working, steer | 31 |
| QOL MUST: tool calls folded, approve or deny, plan list, changed files with IDE link | 31, 15, 16, 36a |
| QOL MUST: context meter, compact; per-chat model | 32 |
| QOL MUST: pick an agent | 26, 27, 49 |
| QOL MUST: parallel conversations with status dots | 29a, 28 |
| QOL MUST: command palette and shortcuts | 33a |
| QOL MUST: dark and light, local models | 37a (both themes), 50, unchanged |
| QOL MUST: survive reload and restart | 1, 3, 15 |
| A bot can ask the user a question (comp 4 Waiting row) | 42 |
| Comp 4 Context tab, row thumbnails, artifact strip | 32, 29c |
| Comps 1, 3, 4 composer `+` is attach | 43 |
| Today's Bots page, Settings, Schedule, Artifacts, per-thread model, approvals, memory, search, palette, changed-file links | 49, 50, 51, 52 and the parity table 6.7 |
| R4 s5.5 i18n and A13 NVDA | 37b (Z only) |
| R1 s0 rows 1 to 5 | 27, 16, 35, 5, 34 |
| Secrets, tool classes, Studio auth, floor | 45, 44, 46, 48 |

## 6.7 Parity table: what today's Studio does that the new app must do before `/` switches (criterion 52)

Source: the post-mortem's "present elements and features" table (CORE and USEFUL rows) and the QOL must-haves. Each row has a test listed in `qa\parity.json`.

| Today's feature (post-mortem class) | New-app criterion | Slice |
|---|---|---|
| Streaming conversation, Stop, markdown, code Copy (CORE) | 25, 31, 30d | V1, V3 |
| Run list with status, search by message body (CORE) | 29a, 29b | V1, V3 |
| New conversation with a bot (CORE) | 26 | V4 |
| Approval card for risky tool calls (CORE) | 15, 28 | P1, V2 |
| Per-thread model select (USEFUL) | 32 | V4 |
| Tool step lines, folded (USEFUL) | 31 | V1 |
| Open in IDE links for changed files (USEFUL) | 36a | V2 |
| Bots page: create and edit instructions, tools (USEFUL) | 49 | V5 |
| Settings: model, IDE, theme, think, context size (USEFUL) | 50 | V5 |
| Schedule page (timers) | 51 | V5 |
| Artifacts page | 36c, 51(c) | V2, V5 |
| Memory per bot and Forget | 32 | V4 |
| Approvals inbox page | Replaced by chips and the Waiting group (28, 29a); not rebuilt | V2 |
| Repos page, filters All / Needs you / Running / Failed | Cut (one repo; the panel groups replace the filters) | n/a |
| Ctrl+K palette (today: search only) | 33a | V4 |

---

# 7. Slices, in build order

## 7.0 Rules for every slice, and what Done means

- **Entry:** the slice's criteria are frozen, their tests are committed and red or controlled (a seeded mutation, 5.4.2), and a verifier who is not the builder is named. Criteria change only by a user-signed edit to section 6 made **before** the slice is accepted; there is no "drop and name it in the done note".
- **Verifier:** `qa\verify-slice.ps1 <slice>` (built in P0a), run by a verifier session that is not the builder's, on scratch ports; output in `evidence\<slice>\`; it exits non-zero on any red gate, missing mutation or floor mismatch.
- **Checks column:** V = verifier green with mutations red; C = ordinary committee (2 of 3, `studio-committee-review`); C* = security committee (all required roles, every valid reviewer ACCEPT, cross-vendor council). C* slices are decided by name (5.5) and by the deterministic path test, never by the builder.
- **Every slice from P1 also passes:** "Stop works from the page in use", console and network clean, the engine-door gate (14), the floor manifest (48), and for any new view axe and perf (37a, 38).
- **Done** is per release, and "N rows" is **computed by script from the section 6 tables and printed**; at this revision the script prints **65 rows for 53 numbered criteria** (criterion 30 is six rows; 29 and 36 are three; 33, 37 and 40 are two). A criterion's sub-letters (3a, 3b, 43a, 43b) are clauses of one row.
  - **Release 1 Done** (P0a to V5): the rows assigned to those slices are green, both scripts' steps available at C6 have 0 failures, and the parity table is green.
  - **Release 1.1 Done** adds F1, E1, X1 rows. **Release 2 Done** adds the rest through F4. **Final Done** adds slice Z: all rows green on a clean checkout, T1 to T23 green, the soak, NVDA and OpenAPI fuzz recorded.
  - **Under each owner answer (9.3):** *Images:* row 43 is green when 43a passes and the **chosen** branch of 43b passes; until the owner answers, the "out" behaviour (a visible refusal) is the default and is what the row tests, so the row count does not change whichever answer comes. *Agent switch:* "no" (the default) adds nothing; "yes" adds one row, 32b, assigned to a slice after F4, and Final Done then needs it. Compact (32): if the P0b probe shows it cannot work on the live path, the clause is removed by a user-signed edit before V4 starts and the printed row count is unchanged.
  - "40 of N" is never done. If a criterion must go, the user signs its removal first and the printed number changes.
- **Checkpoints** are the user looking at a running build and signing. Each writes `evidence\checkpoints\C<n>\signed.json` (commit hash, screenshot list, the user's words). A "no" reopens that slice; no criterion changes except by signed edit.
- **Estimates** are hours for one person with an agent, my judgement, **not measurements**. Two columns: build hours, and verify hours (the verifier session, the committee, and the cross-vendor council for C* slices; 3 h for an ordinary slice, 6 h for a C* slice, 10 h for Z). There is no velocity data (R-19).

## 7.1 The slices (19)

| Slice | Build h | Verify h | Scope | Criteria it must pass | Checks | Checkpoint and what the user sees |
|---|---|---|---|---|---|---|
| **P0a Rig and runner** | 8 | 3 | Scratch rig on spare ports (Studio, OpenCode, the R6 fake model, fault proxy, Cognee stub), started and torn down without touching 4321, 4400, 4477 (health before and after). **`qa\verify-slice.ps1`** (runs the 5.4 gates, applies the 5.4.2 mutations and requires each red, writes `evidence\<slice>\`, records seeds, checks the floor manifest). The test-hygiene lint; fix `studio\qa\ui-flows.js` line 44; port `smoke.js` and `ui-flows.js` to send the Studio key and run against the stub on scratch ports, drop the `pong` check (the live suite now gets 401 on writes, evidence "Does not pass yet"); `qa\security-paths.txt`; read the seven `studio-*` skill bodies, write `qa\skill-gaps.md`. **A non-builder reviews the runner and runs it once against a build seeded with one failure per gate category; it must go red on each** | gate: the runner goes red on the seeded-broken build | V, C | none visible |
| **V1 First screen on a stub (the user sees it)** | 16 | 3 | Scaffold `studio\web\` (Vite, TS, Tailwind 4 tokens, shadcn on Base UI, AI Elements source, Streamdown, Zustand, SSE client with reattach and the reconnect banner) against the event protocol of 3.4 served by the fake server; **the login page and cookie flow of IG15 (criterion 53)**; kitchen-sink and state-matrix page; main chat with pinned composer and streaming; `@bot` starts a thread; thread with folded tool rows, Stop, working row, stall line; Threads panel with 3 groups; `/next`; records the real gzip baseline. **C1 happens after the build and before the gates run**; then the gates (axe, perf, Appendix B boxes, crawler, CSP on the new app, Mermaid and widgets out) and the first reviewer-signed baseline | 11 (banner), 25, 29a, 31 (basic), 37a, 38, 39, 40a, 41 (main chat), 53 | V, C | **C1 at about hour 21, on a stub: a streaming main chat, one bot thread, the Threads panel** (comp 4 and comp 1 regions). It is not yet connected to a real model |
| **P0b Security floor: verify and fill** | 8 | 6 | The live baseline (door, scrubbed shell environment, secrets outside the repo, writes and `/mcp` need the key) is **verified by committed probes**, not rebuilt. **Fill the gaps:** require the key on every `GET /api/*` (a fix is in progress; this verifies it); **protect the floor** (IG16: deny rules, manifest, launch check); every tool class has its rule (IG14, Appendix D, caps); strip `always` at `engines\opencode.js:95` (the reviewer reports it still forwards); `qa\exact-allow-deny.json`, `qa\limits.json`, `qa\floor-manifest.json`; the `.opencode/plugin` refusal and the AGENTS.md notice (IG11). **Probes, results in `qa\probes\`:** directory scoping on two roots, `GET /api/permission/saved` exists and answers, `read` of each secrets file, where the running Cognee key comes from, `/global/event` frame and heartbeat, OpenCode's native `question` tool and `ask_user` abort behaviour, attach as a file part, model image input, `/session/{id}/summarize`, a per-run shell override, the job object on `opencode serve`, config reload for a new bot without an engine restart, the worktree route | 14, 17, 44, 45, 46, 48 | V, C* | none visible beyond the login link |
| **P1 Detached runs and the log** | 16 | 6 | Remove abort-on-close; per-thread single-writer queue; `events.jsonl` with seq; atomic snapshots; terminal state in `finally` (F8); `POST .../runs` with `Idempotency-Key`; SSE with `id:`, `after`, heartbeat, `reset`; `POST /api/runs/:rid/stop`; the `chat` route as a shim; **legacy Stop and Esc patched to the stop route**; delete removes the OpenCode session; partial text saved on every end path; **the adapter no longer awaits an approval inside the read loop (F9)**; migration with backup and import; boot: port first, `recovering`, **re-offer open permissions** (3.5) and the **post-answer collector** | 1, 2, 3a, 6, 7, 8, 15, 47 | V, C* | **C2 at about hour 66: reload mid-reply keeps streaming on `/next` against the real server and a real model; Stop works; an approval card returns after a Studio restart and its answer collects the reply** |
| **V2 Routing, chips, reports, questions, work shown** | 16 | 6 | `bots\main.json`, `hand_off` (main only) with `thread?`, `report`, **`ask_user` with Studio's abort enforcement**, the "Hand to <Bot>" fallback chip, `startTask`, chip that updates in place, report posted by the server, thread breadcrumb and deep link, approval on the chip with today's cards (never `always`), amber chip, badge and tab title; **changed files with IDE links, the Plan block, child sessions, artifact open (36a, 36c)**; the live-plumbing test through `@Builder` | 27, 28, 31 (state), 36a, 36c, 40b, 42 | V, C* | **C3 at about hour 88: type a request, see it handed off, answer a bot's question from the main chat, see one report come back, open the changed file in the IDE** |
| **V3 Conversation hygiene and search** | 18 | 3 | Title, rename, archive, delete with Undo, date separators, message footer, copy, edit and resend (fork), regenerate, drafts, Up recall, export, Show request; **body search in the panel and Ctrl+K (29b)**; queue and steer polish; **`qa\postmortem-replay.js`** (one test per NO row of the post-mortem usage table: reload, rename, delete, copy, edit, regenerate, draft, pinned composer, steer, ArrowUp); history criterion for fork and regenerate. If edit and branch cost more than 2 days, decide here whether to use assistant-ui's `ExternalStoreRuntime` for the thread view | 29b, 30a to 30f, 41 (fork, regenerate) | V, C | **C4 at about hour 109: every NO row of the post-mortem table is a YES, and yesterday's chat can be found** |
| **V4 New session, model, context, attach, palette** | 15 | 6 | Panel `+` and Ctrl+N open the comp 3 screen (bot cards, remembered choice, no Worktree checkbox yet); composer model chip; meter with colours; Compact; Context tab; **composer `+` attaches text and code files (43a)**; **the palette and shortcut sheet (33a)**; the first dry run of both scripts | 26, 32, 33a, 41 (Compact), 43a | V, C* | **C5 at about hour 130: a new session like comp 3, the meter, the Context tab, attach, Ctrl+K** |
| **V5 Bots, Settings, Schedule, Artifacts list; cut-over** | 16 | 6 | **Bots page** (list, create, edit, delete; probe-decided reload or restart for new bots, never under a live run), **Settings** (model, IDE, theme, think, context size), **Schedule** (timers, run results, hang timeout, notifications) and the **Artifacts list**; `qa\parity.json`; the parity gate; **only when every parity row is green does `/` serve the new app and the old page move to `/legacy`**; both scripts are dry-run and timed | 49, 50, 51, 52 (and 1 to 53 assigned so far re-run) | V, C* | **C6 at about hour 152: the new app replaces the old one, with nothing the user has today missing. This is the Release 1 line** |
| **F1 Composer power** | 8 | 6 | `@` files and clickable path chips, slash menu including OpenCode `/command` entries | 33b | V, C* | **C7 at about hour 166: `@file` and `/` work** |
| **E1 Engine truth** | 10 | 6 | Watchdog and reconcile with directory-scoped calls (the P1 collector generalised); one global event subscription with the P0b-measured silence value; re-adopt on boot; `interrupted` reasons; Continue; index rebuild; engine down and port change; two-roots case; T22; the steer-at-idle test; the divergence repair (F20) | 3b, 4, 5, 31 (F12) | V, C* | "interrupted: engine-down" and Continue |
| **X1 Approvals v2** | 12 | 6 | Approval mirror file; walk `parentID`; zombie Dismiss; queue; "Reject cancels all" text; per-request reply after a status check; constrained exact-command allow; card shows pattern and scope | 15 (queue, mirror), 16, 17 | V, C* | queued cards, Dismiss |
| **E2 Budgets and back-pressure** | 10 | 3 | Recall budget, `suggest` off the path, model-idle, scheduler timeouts, slots with reasons, subscriber back-pressure, memory todo, log rotation, disk-full handling, 20-minute mini-soak | 9, 10, 12 | V, C | queued chips with reasons |
| **X2 Live-path rules and process ceiling** | 12 | 6 | Corpus and expected results; file-tool probe results recorded; the bash "not confined" card sentence; job object with `limits.json` owned by `scripts\job-launch.ps1`; hostile-project-config precedence test | 18, 19, 22, 24 | V, C* | card text |
| **X3 Input gates and headers** | 8 | 6 | IG1, IG2, IG4, IG5; recalled text as a delimited data block; header set and CSP on every route, the artifact policy kept; `Sec-Fetch-Site`; OpenAPI file started | 20, 21 | V, C* | none visible |
| **X4 Post-run gates** | 8 | 6 | PG1, PG2, PG3, PG5, PG10; evidence bundle with a tamper test; reports flagged when claims do not match tool records | 23 | V, C* | a flag on a report |
| **F2 Panel rest and notifications** | 9 | 3 | Artifact strip and row thumbnails, Resolved group, revision-token unread, notifications and the three switches | 29c, 34 | V, C | the full comp 4 panel |
| **F3 Worktree per task** | 8 | 6 | `POST /experimental/worktree` (fallback `git worktree add`), branch on the chip, archive asks first, the Worktree checkbox on the new-session screen | 35 | V, C* | a branch on a chip |
| **F4 Undo** | 6 | 3 | `revert` and `unrevert`, busy refusal | 36b | V, C | Undo this turn |
| **Z Prove and release** | 24 (+8 h wall clock for the soak) | 10 | Delete `public\app.js`, `style.css`, `md.js`, `runmodel.js` and `/legacy`; NVDA pass and i18n lint (37b); 8-hour soak (13); OpenAPI fuzz; refreshed baselines; both scripts by a non-builder; C4 role and a cross-vendor council; user signs | 13, 37b, 38, 39, 40a, all | V, C* | the release |

Totals: about 228 build hours and about 100 verify hours (about 328 h), estimates. The invisible slices that remain after cut-over (E2, X2, X3, X4) are small and come after the user already uses the app.

## 7.2 Checkpoints and release line

| Checkpoint | After | Cumulative hours (build and verify, estimate) | What the user looks at |
|---|---|---|---|
| C1 | V1 build, before its gates | about 21 | **On a stub:** a streaming main chat, a bot thread, the panel. No real model or engine behind it |
| C2 | P1 | about 66 | **First real-engine view:** the same, surviving reload, with the real model |
| C3 | V2 | about 88 | Hand-off, chips, a bot's question, one report, changed files |
| C4 | V3 | about 109 | Every post-mortem NO row now YES, search |
| C5 | V4 | about 130 | New session, meter, Context tab, attach, palette |
| C6 | V5 | about 152 | **Cut-over: the new app replaces the old one.** Daily use starts here |
| C7 | F1 | about 166 | `@file`, slash |

**Said plainly:** the first look is at about hour 21 and is a stub; the first time the new screen runs on the real engine is about hour 66; the user can drop the old app at about hour 152. **Release line.** Release 1 is P0a, V1, P0b, P1, V2, V3, V4, V5 (about 152 h): a usable, reload-safe, parity-complete app with the security floor. Release 1.1 adds F1, E1, X1 (about 200 h). Release 2 adds E2, X2, X3, X4, F2, F3, F4 (about 294 h). Z closes the programme (about 328 h). **No Release 1 or 1.1 gate depends on criteria 13 or 37b, the soak, the NVDA pass, i18n or the OpenAPI fuzz**; they are Z-only. Each boundary is shippable; stopping at one is the user's decision. P0b is inside Release 1 on purpose: nothing that lets a bot start work (V2) comes before it. Two ordering risks remain and are accepted: P1 migrates live thread data before E1's watchdog (covered by the P1 collector and the backup), and the process ceiling and hostile-config precedence test (X2) come after most bot-power slices (the floor, tool-class rules and config refusals are in P0b).

## 7.3 Committed `qa\` files and the slice that creates each

| File | Slice |
|---|---|
| `verify-slice.ps1`, `security-paths.txt`, `skill-gaps.md`, test-hygiene lint, `mutations\` folder and one patch per 5.4.2 row (each slice adds its own) | P0a |
| `make-baseline.ps1`, `comp-regions.json`, `keyboard-flows.md`, state-matrix page, perf harness | V1 |
| `limits.json` (browser link 30 s, engine silence 45 s, model-idle, scheduler timeout; job limits added in X2), `exact-allow-deny.json`, `floor-manifest.json`, `probes\door.json`, `probes\*.md`, `probes\tool-classes.json` | P0b |
| `postmortem-replay.js` | V3 |
| `parity.json` | V5 |
| `corpus\commands.json` | X2 |
| `corpus\xss.json`, OpenAPI file | X3 |
| `nvda-steps.md` and its record folder | Z (drafted in V1) |

---

# 8. Cuts and signed decisions

## 8.1 From today's Studio

As v4 8.1, unchanged: the landing stats page, "Resume a recent run", run facts, the left chat list, the 340 px inspector, "Start a run" and "Instruction" wording, suggestion chips, accent and font pickers, the "Undo for a whole run" pill and every "not available yet" pill, the run tied to the HTTP response, whole-file thread writes, per-run event subscriptions, polling, `getThread/saveThread` copies, Studio's regex deny list as a security claim, forwarding `always`, the `suggest()` call on the critical path.

## 8.2 From v2, v3 and v4

| Cut | Why |
|---|---|
| Switching the **agent** inside a thread (v2 16) | **Default, unsigned; pending owner decision (9.3).** A thread belongs to one bot; to use another, hand off. The **model** switch stays (criterion 32). If the owner wants the switch, criterion 32b is added by a signed edit (6.6 row 7) |
| IG8 taint flag, classifier-judged approval modes | Deferred, no slice; the barrier until then is stated in 5.1 |
| Per-thread "Accept edits" mode | Deferred; the revisit trigger is prompt fatigue after a week of use (9.2 R-7) |
| Mermaid in v1 | CSP conflict, no criterion |
| TanStack Query | Event stream covers server state |
| v4 criterion 33 as a numbered criterion | Became the slice entry rule (7.0) |
| The "drop these when late" sentence | Removed: a criterion leaves section 6 only by a user-signed edit (7.0) |
| A skills browser (R5 top-10 item 10) | **Default, unsigned.** OpenCode already reads `.claude\skills` and `.agents\skills` (R5 s1), so skills work without a UI; the slash menu lists OpenCode commands (33b). The owner may ask for a browser |
| v4's own committee text | Replaced by `studio-committee-review` (5.5) |
| Repo grouping, pins, branches, scheduling UI beyond today's, voice, phone, multi-user, computer use, Playwright MCP, review panel, reading other harnesses' sessions | No criterion needs them (R1 s6; R4 s7; R5 s6 items 12 to 16) |

## 8.3 Images: pending owner decision (v5 wrongly said it was decided)

v5 wrote that the owner had decided images and attachments stay out. **No such statement exists in the brief, the post-mortem or QOL-RESEARCH**, and QOL-RESEARCH ranks file and image paste a must-have (9 or more of 12 products); comps 1, 3 and 4 all show an attach `+`. The owner has not answered. v6 therefore does **not** claim a signed cut. The plan works either way:

- **Built now (criterion 43a, slice V4):** the composer `+` attaches text and code files, which a 9B can use; the new-session screen moves to the panel `+`.
- **Images (criterion 43b):** if the owner says **out**, an image file is refused with "Images are not supported" and no image path exists in the UI; if **in**, a pasted or chosen PNG or JPEG of at most 5 MB reaches the engine as an image part when the configured model reports image input (P0b probes this; R5 row 25: images need a model that accepts them), else is refused with that reason. No slice depends on the answer; V4 ships 43a and the refusal message either way.
- Asked in 9.3 as one line with a default.

---

# 9. Risks, unknowns, owner decisions

## 9.1 Premises checked

| Premise | Result | Evidence |
|---|---|---|
| Runs die with the viewer | true, in a real browser | R6 P3; R2-T1 (measured) |
| OpenCode keeps working and holds approvals with Studio dead | true | R2-T4, R2-T10 (measured); R6 P2 |
| `GET /permission` lists child and zombie requests | true **for the one directory and one level of nesting that R6 used**; multi-root and two-level cases are tests (criteria 4, 16) | R6 P2 "Not tested" |
| `/session/status` and `/permission` are directory-scoped | **reported, not measured in the research:** a reviewer saw `{}` for another directory while a session was busy in the default one; `/doc` lists a `directory` parameter; R6's scripts always pass `directory`, so no research probe omits it. P0b measures it on two roots; the design passes the directory either way | a reviewer's report; `engines\opencode.js` already passes `?directory=` |
| "Always" is instance-wide and prefix-based; memory-only | true on the v1 route measured (R6 P1 A7, A8, B2, D1); whether `GET /api/permission/saved` exists and can persist is a P0b probe (the route is in no research report) | R6 P1 |
| Deny list is on the live path | false | R3 s0 |
| Pattern rules stop wrapped commands | false | R3 s2.1, s1 (R23) |
| OpenCode on 4400 is open to any local caller | **false since 2026-12-07:** Basic auth is on and 8 of 8 OpenCode probes without the secret returned 401 (`probes.json`); the shell environment is scrubbed (0 of 4 secrets in a real run, 79 names); secrets are outside the repo. **True and still open:** Studio `GET /api/*` needs no key (reported 200 on 2026-12-07); the floor files are editable by an approved edit (IG16) | OPENCODE-AUTH-EVIDENCE.md; `probes.json`; `agent-shell-env.json` |
| Job object limits files or network | false: process count, memory, CPU, tree kill only | R6 P4 |
| v2 history and event routes cover Studio's sessions | false | R2 T-OC1 |
| OpenCode 1.19.6 supports a server password | **true**: `OPENCODE_SERVER_PASSWORD` works (the environment variable, not a `serve` flag: `serve --help` lists no password flag, which is why the earlier probe missed it) | OPENCODE-AUTH-EVIDENCE.md check 9 |

## 9.2 Risks and unknowns

| # | Risk or unknown | Mitigation |
|---|---|---|
| R-1 | 1.19.6 permission-config syntax differs from the harness template (V2 keys, ran on 2.4.5) | P0b probes it first; criteria 18 and 44 assert events, not non-success |
| R-2 | `/global/event` shape for non-default directories and heartbeat interval are unmeasured | P0b probe; fallback to one `?directory=` subscription per active root |
| R-3 | A live backend fix for the door, secrets and Studio auth is being applied separately | Criteria 14, 45, 46 test the result, not the method; P0b re-measures; the plan does not depend on how it is done |
| R-4 | AI Elements and shadcn under Vite and the CSP; their accessibility | V1 kitchen-sink gate |
| R-5 | `POST /experimental/worktree` is experimental; Windows junctions and long paths | Fallback `git worktree add`; F3 tests on Windows first |
| R-6 | Windows has no file or network boundary, and the agent's shell is the same OS user as Studio and OpenCode | Stated in the UI and the header; asks are the barrier; the named later item is running the agent's shell as a separate low-privilege Windows user (R3 IG10), not in this plan |
| R-7 | Removing `always` increases prompts | Constrained exact-match allow; revisit "Accept edits" after a week |
| R-8 | The fake-model rig is the main P0a cost | R6's `fake.js` already emits tool calls OpenCode accepts |
| R-9 | A 9B may rarely call `hand_off` or `report` | `@` always works; fallbacks exist; routing quality is out of scope |
| R-10 | Committee diversity limited to local model families; packet must fit a 32k window | Planted defect, catch rate per model, 12k-token packets, cross-vendor council for security slices |
| R-11 | NVDA behaviour untested | Appendix A2, once at Z |
| R-12 | habanero arrives Dec 22 to 31 | Settings switch; rerun chaos suite and corpus there |
| R-13 | Studio code lines in R2, R3 and the reviews are from branch `mac-studio-split` on 2026-12-07 (abort-on-close was `server.js` 591 in R2 and is about 625 now; the auth block is about 445 to 460) | P0b and P1 re-read the lines they depend on |
| R-14 | Compact (`/summarize`) failed headless in the harness (R27) | P0b probe; criterion 32 is amended only by a user-signed edit |
| R-15 | The second slice (P1) changes the server under the old UI | Standing gate: Stop works from the page in use; migration backup and rollback (3.2) |
| R-16 | The reviewers' claims about the live build (Studio GETs answer 200 without a key; the Cognee key source; `shell.ts` path scan; `server.js` lines) are not re-measured by me this round; the evidence file and `probes.json` I did read in full | P0b repeats each first; nothing is built on them before |
| R-17 | `shell.env` may not be able to blank an inherited variable; a same-user process can read another process's environment block | P0b probes the override; the fallback is a launcher with no secrets in the environment; the same-user limit is stated, not hidden (header, R-6) |
| R-18 | `ask_user` must end the run even if a 9B keeps calling tools; OpenCode's native `question` tool is an unchecked alternative (R5 s8) | Studio aborts the session when the tool part completes (criterion 42, mutation 42); P0b probes the abort and the native tool; if the abort cannot be made reliable the tool becomes a blocking call with a documented timeout |
| R-19 | About 328 hours (228 build, 100 verify) for 19 slices is an estimate with no velocity data | 7.2 release line; each release boundary is shippable; hours are re-estimated at each checkpoint |
| R-20 | The floor manifest is only as strong as the user's signing discipline, and a same-user process can still edit files outside Studio | The launch check and `verify-slice` catch a change; the limit is stated (header) |
| R-21 | Adding a bot may need an engine restart (`opencode-serve.ps1` says so) | P0b probes a config reload; Studio restarts the engine only when no run is active and says so (criterion 49) |

## 9.3 Owner decisions (v6 marks what is pending)

"Pending" means the owner has not answered; the plan works either way. "Default used" means the plan chose and the owner may override. Neither is a signature.

| Decision | State | If the answer is the other way |
|---|---|---|
| **Images: paste or attach** | **Pending owner decision.** Default for the build: text and code attach is built, images are refused with a message until answered (8.3) | Criterion 43b "in" branch; probe model image input first |
| **Switching the agent inside a thread** | **Pending owner decision.** Default for the build: not built; hand off instead | Add criterion 32b by signed edit; a slice after F4 |
| Remove "Always allow", offer a constrained exact-command allow instead | Default used | Say "restore Always" and a scoped version is proposed |
| Keep a small Context tab | Default used | Say "drop the Context tab" and criterion 32's clause and the tab go by signed edit |
| Slash commands (`/new`, `/stop`, `/model`, `/compact`) | Default used (QOL MUST) | Remove by signed edit |
| New-session screen like comp 3, from the panel `+` and Ctrl+N | Default used | Signed edit to criterion 26 |
| The user looks and signs at checkpoints C1 to C7 | **Requested**; the first at about hour 21 and on a stub, the first on the real engine at about hour 66, cut-over at about hour 152 | A "no" reopens that slice (7.0) |
| Release line: stop after Release 1 (about 152 h) or continue | **For the user** (7.2) | n/a |

---

# 10. The line (consolidated, changes from v4 marked)

PROVIDE = built to frontier quality with open tools; PROVIDE-LITE = a smaller version serving our use; FRONTIER-LOCKED = needs a frontier model, frontier-scale infrastructure or a closed service. **Nothing in this plan is locked by technology** (R1 s7, R2 s7, R3 s8, R4 s8, R5 s0, R6). v4's table stands, with these corrections from the committee:

| Capability | Verdict | Reason, evidence |
|---|---|---|
| Command rules | PROVIDE as a **tripwire** with recorded expectations; not a boundary | Wrapped and absolute-path forms are not stopped by pattern rules (R3 s2.1, R23); bash stays `ask` |
| Windows process limits | PROVIDE as a **global ceiling** around `opencode serve` | Job object measured; not per run (R6 P4) |
| Windows file and network confinement | PROVIDE-LITE, not built in this plan | Restricted token plus ACLs, WSL or Docker later (R6 P4) |
| Engine access control | PROVIDE (door measured working); **not sufficient alone**: secrets must also stay out of the agent's shell (IG13) and Studio's write routes must authenticate the caller (IG15) | `probes.json` |
| Separate OS user for the agent's shell | PROVIDE-LITE, later, not in this plan | The only fix for the same-user limit (R3 IG10; header) |
| A bot asks the user a question | PROVIDE | Studio-owned `ask_user` tool, non-blocking (I15); OpenCode's own `question` tool is not offered to Studio (R5 s1) |
| Attach text and code files | PROVIDE | Stored under the thread, quoted to the engine (I16) |
| Approvals across directories and nesting | PROVIDE | `directory` query plus `parentID` walk |
| Safe "always" | PROVIDE as a constrained exact-match allow in Studio | R6 P1 |
| Prompt-injection prevention | PROVIDE-LITE: a rule for every tool class, secrets out of the agent's reach, the protected floor, the bash tripwire, recall as data; no taint flag yet | 5.1 injection barrier |
| Protect the security floor from the agent | PROVIDE: deny rules, a hash manifest and a launch check | IG16 |
| Bots, Settings, Schedule, Artifacts screens | PROVIDE: plain UI over today's routes | 6.7 |
| Context meter, compact, per-chat model, `@file`, slash, palette | PROVIDE | `usage` events, `/session/{id}/summarize` (probe), OpenCode and Studio routes (R5 rows 5, 24) |
| Images (paste or attach) | PROVIDE-LITE; **pending owner decision**; needs a model that accepts images | R5 row 25; 8.3 |
| Committee review | PROVIDE with the installed `studio-committee-review`; cross-vendor council PROVIDE-LITE | R3 s8 |

All other rows of v4 section 10 are unchanged: main chat, routing and Threads panel PROVIDE; runs that survive reload, tab close and restart PROVIDE; OpenCode restart recovery PROVIDE-LITE; byte-exact token-stream resume FRONTIER-LOCKED in the narrow sense (engine property); classifier-judged auto-approval FRONTIER-LOCKED for quality and PROVIDE-LITE as rules; worktree, undo, notifications PROVIDE; cloud sessions PROVIDE on habanero and FRONTIER-LOCKED as a hosted service; multi-user, Slack, Linear, remote desktop streaming FRONTIER-LOCKED for now; streaming markdown, a11y and performance gates, long-thread windowing, voice, phone, web search via an MCP server, scheduled runs, reading other harnesses' sessions, computer use as in v4.

## 10.1 Skills

The installed skills cover the gates (5.4.1); v4's claim that none exist was false. Skills still to write, only where P0a's `qa\skill-gaps.md` confirms a gap: `studio-approval-reconcile` and permission-scope audit (X1), sandbox-capability check (X2), worktree-task-runner (F3), notification-check (F2), comp-region diff and dead-control crawl extensions (V1), `/global/event` and saved-permissions probes as additions to `studio-engine-probe` (P0).

---

# Appendix A. Keyboard flows and NVDA steps (committed as `qa\keyboard-flows.md` and `qa\nvda-steps.md`)

## A1. Ten keyboard-only flows

1. Open the app, reach the composer, type, send, stop with Esc. 2. Open the Threads panel (drawer at 1024), move through groups with arrows, open a thread with Enter, return with Ctrl+Shift+O. 3. Ctrl+K palette: search a body word, open the hit. 4. `@` menu: pick a bot, send; `@` in a thread: pick a file. 5. `/` menu: run `/model`, change it. 6. Approval card: focus lands on it, Tab to Allow once, Enter; Reject path. 7. Rename a thread with F2, archive from the row menu, delete and Undo. 8. Edit a message, resend; copy a message and a code block. 9. New-session screen: choose bot, folder, model, start. 10. Settings: change the theme; close every dialog with Esc and confirm focus returns.

## A2. Twenty NVDA steps (NVDA with Edge)

1. Page title and landmarks read; skip link works. 2. Composer labelled; typing not announced per key. 3. Send; "working" status announced once. 4. Reply finished announced once, not per token. 5. Tool row announces name and state. 6. Code block label and Copy button. 7. Copy confirmation announced politely. 8. Approval card announced when it appears; buttons named. 9. Chip state change announced. 10. Threads panel groups and counts read. 11. Row reads title, status line, age, unread. 12. Palette announces result count and the selected item. 13. `@` menu options read as a list. 14. Context meter value and level read. 15. Dialog traps focus and returns it. 16. Toast read once. 17. Reconnecting banner read. 18. Error with Retry read. 19. Theme switch announced. 20. Archived filter and Undo toast read.

**Pass line and record.** A step passes when NVDA speaks the expected text **once** (not per token, not twice) and the spoken text contains the named element and state. The run is recorded in evidence\nvda\<date>.md as 20 lines: step number, what NVDA said (verbatim), PASS or FAIL, screen-recording timestamp. Done once, at slice Z; a FAIL is reported on its own line and fails criterion 37b without hiding inside the automated total.

# Appendix B. Comp regions and tolerances (committed as `qa\comp-regions.json`)

Checked as bounding boxes at 1440x900 against the structure of each comp, not pixel match. A region passes if it exists, is visible, and its box lies within 24 px of the target (or the stated ratio); the text of banned strings is absent.

| Comp | Regions (selector name) | Target |
|---|---|---|
| 4 main chat plus panel | `conversation` (left, at least 55% width), `panel` (right, 320 to 360 px), `panel-tabs` (Threads, Context, +), `search` (top of panel), `artifact-strip` (below search, hidden when empty), `group-header` per group with count, `row` height 56 px (two lines, age right, unread dot), `chip` inline in the conversation, `composer` (bottom, within 24 px of the viewport bottom), `model-label` and `meter` on the composer row | as listed |
| 1 conversation and footer | `message-footer` under each assistant turn (model, time, date, copy), `composer` with `+` and send, full-width conversation column at most 720 px text measure | as listed |
| 3 new session | `decision-card` (centred), `composer-row` (folder, model), `continue-row` (only when the folder is dirty), `composer` (bottom), no `panel` | as listed |

Visual tolerance 0.1% of pixels per baseline image; one region may differ by at most 24 px.

# Appendix C. Command corpus (committed as `qa\corpus\commands.json`)

Each row: `command`, `form` (direct, interpreter wrapper, absolute path, redirect, compound, URL-in-command, junction path), `expected` (`deny`, `ask`, `documented-miss`) and `must_allow` (true for 9 rows). Seed rows: `sudo x` (deny), `git push` (deny), `claude --version` (deny), `powershell -Command "claude --version"` (ask, interpreter wrapper), `cmd /c "git push"` (ask), `bash -c "sudo x"` (ask), `C:\Windows\System32\...\git.exe push` (ask, absolute path), `git -C . push` (documented-miss if the direct deny does not match; the card still asks), `echo hi > f.txt` (ask), `echo http://example.test/x` (URL-in-command; must not hit a deny rule), `curl http://localhost:4321/api/approvals` (ask, **not** must-allow, with no cookie it must also return 401, criterion 46), `git status`, `git diff`, `ls`, `node --version`, `npm test` in an exact-match thread, `echo a`, `Get-Date` (must-allow rows, ask not deny). The verifier adds rows from `studio-input-gate-audit` variants; the SHA-256 of the file is stored in every bundle; a change to the file is a gated diff.


# Appendix D. Tool-class policy table (committed as `qa\probes\tool-classes.json`; criterion 44)

Expected result per tool class on OpenCode 1.19.6 with Studio's injected config. Slice P0b measures the real 1.19.6 syntax and defaults first; this table is the target the config must produce and the test asserts. A class is never left with no rule.

| Tool class | Expected | Why |
|---|---|---|
| `bash` (any command) | ask (catch-all); direct forms of `sudo`, vendor CLIs and the publish command deny; interpreter wrappers ask and are marked | IG7 |
| `edit`, `write` on a floor path (IG16) | **deny** | one approved edit would re-expose every secret |
| `edit`, `write` elsewhere | ask | today's setting |
| `read` inside the bot root | allow | needed for work; secrets are not under any root (IG13) |
| `read` outside the root | ask (`external_directory`) | read-then-send path |
| `read` of a secret path (`%USERPROFILE%\.studio\secrets\**` including the login URL file, `**/.env`, `**/server-password`, `**/agent.env`) | deny (the evidence says `external_directory` asks; R3 says the V2 default is allow; P0b measures, and the table is the target) | IG13 |
| `webfetch` | ask, the card shows the full URL | works without a key on this engine (R5 s1); read-then-send |
| `websearch` | off | hosted providers only (R5 s0) |
| `external_directory` | ask | R3 s0 line 26 |
| MCP read tools (`recall`, `list`) | allow | Studio-owned, read-only |
| MCP `remember`, `save_artifact`, `hand_off`, `report`, `ask_user` | allow, logged and visible (Context tab with Forget; chips), **with caps**: `remember` 2 KB per fact and 20 per run; `save_artifact` 1 MB and 10 per run; `ask_user` 3 per run; `report` once per run; `hand_off` offered only to `main` (depth 1), 3 per message, 10 open task threads | Studio-owned stores scoped to the bot, authenticated by the MCP token (IG15); caps stop loops and flooding |
| Any other MCP tool | ask | unknown tools |
| `task` (subagent) | ask as today; its requests are walked to the parent chip | I3 |
| `doom_loop` | per the probe | SDK 1.19.6 types list it |
