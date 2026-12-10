# Studio v6: first screen early, a security floor the agent cannot reach around, criteria that agree with each other

Date 2026-12-07. Author: Gatekeeper worker (item it_1ea9c72d). Plan only: no code, no edits outside this file.
v6 is `PLAN-studio-v5.md` revised after round 2 of the committee rejected it (product, engineering, QA; verdicts in `notes\committee\v5-product.json`, `v5-engineering.json`, `v5-qa.json`). Every blocker, change and false claim is answered in the table below. The round-1 table (v4 to v5) is kept in v5; v6 does not repeat it. Derived from `notes\BRIEF-harness-ui.md` and the research reports `notes\research\R1` to `R6`. It replaces v5, v4, v3 and v2.

**What changed in one paragraph.** (1) **Security floor**: the agent's own shell and `read` tool must not be able to obtain Studio's, OpenCode's or Cognee's secrets, must not be able to approve its own requests through Studio's loopback API, and every tool class (`webfetch`, MCP tools, `read`, external directories) has a recorded rule. This is slice P0b, before any slice that lets a bot start work. A live backend fix for these three is being applied now; the plan keeps them as requirements and gates and does not depend on how the fix is made. (2) **Consistency**: criteria 3a, 15a and 15b no longer contradict (boot re-offers open permissions, it does not reject them), R2 F9 and F12 and chaos T22 have real criteria, criterion 30 is six atomic rows with real controls, security tiers follow `studio-committee-review`, and `qa\verify-slice.ps1` is built in P0a. (3) **Product**: a bot can ask the user a question (`ask_user`, under Waiting on you as in comp 4); the composer `+` attaches as in comps 1, 3 and 4 and the new-session screen moves to the panel `+`; a multi-turn history criterion and a five-turn script step exist; the first screen (V1) is slice 2, before the large server slices, and every slice has an hours estimate and a visible effect. (4) **Owner decisions**: images and the agent-switch cut are **pending owner decision**; the plan works either way and lists both in 9.3. v5 wrongly said the owner had decided images.

**Read for this plan.** The three round-2 verdicts in full; v5 in full; `studio-committee-review/SKILL.md` (from round 1); `studio\evidence\opencode-auth-2026-12-07T15-44-55\probes.json` (the first 60 lines, to confirm the door works for callers without the secret); R1 to R6, v3, the post-mortem, QOL-RESEARCH and the comps as read for v4 and v5. Not re-measured by me: every claim the reviewers took from the repo or live ports (the door returns 401, shell inherits the process environment, Studio's `server.js` lines 436 to 487, Cognee `/health` public, `shell.ts` path scan). Each is the first probe of the slice that depends on it (P0b), and nothing is built on them before.

---

# 0. Committee response (round 2)

Reviewers: **P** product, **E** engineering, **Q** QA. Ids are the reviewers' own. Decision: **fixed**; **fixed (modified)** = done differently from the reviewer's wording, reason given; **rejected** = not done, reason and evidence given. "Where" is a section of this plan.

| Id | Reviewer's point (short) | Decision | Where in v6 and how |
|---|---|---|---|
| P-B1 | A bot cannot ask the user a question; comp 4's Waiting row is a question | **fixed** | 2.1 I15, criterion 42, script step 6, slice V2: Studio-owned `ask_user({question, options?})`, non-blocking (the turn ends, the thread is "waiting for your answer", a reply starts a new run on the same session) so an MCP time limit cannot kill it; P0b probes that shape. Question shows in the main chat and under Waiting on you |
| P-B2 | Composer `+` repurposed against all three comps; images cut with no signature | **fixed (modified)** | 2.1 I11, I16, criterion 26 and 43, 4.4, 8.3: composer `+` attaches; new-session moves to the panel `+` (comp 4) and Ctrl+N. **Text and code file attach is built; images are pending owner decision** and the plan works either way (43b). "Signed cut" wording removed. Modification: P suggested the user confirm in one line; I list it in 9.3 and do not wait on it |
| P-B3 | P0 and P1 are the largest slices, called "one sitting"; "slice 3" counts slices not effort | **fixed** | 7.1: P0 split into P0a (rig and runner, 6 h) and P0b (security floor, 12 h); V1 moves to slice 2 and starts on the stub; C1 is a look at a streaming main chat and panel at about hour 16, before V1's gates run; every slice has an hours estimate (estimates, not measurements); 7.2 gives hours to each checkpoint |
| P-C1 | 2.3 still says the Context tab stays cut | **fixed** | 2.3 last sentence deleted |
| P-C2 | Comp 4 shows only the tab label, not its contents | **fixed** | I13: contents are the plan's own choice, informed by R1 s1.1 (Claude puts produced files there); artifacts and produced files added; stated as such |
| P-C3 | Comp 4 idle rows carry artifact thumbnails | **fixed** | Criterion 29 (F2): up to 3 thumbnails under idle rows, plus the strip |
| P-C4 | Six slices after C4 show nothing; F1 is last | **fixed** | 7.1 order: P0a, V1, P0b, P1, V2, V3, V4, **F1**, E1, X1, E2, X2, X3, X4, F2, F3, F4, Z. Every row names a visible effect |
| P-C5 | 17 steps in 20 minutes with kills and restarts | **fixed** | 6.5: a 20-minute user script and a separate resilience script; both timed at C5; M13 applies to the user script |
| P-C6 | The 5-turn conversation has no script step or criterion | **fixed** | Criterion 41, user script step 3 |
| P-C7 | i18n, NVDA at every checkpoint, 8-hour soak, OpenAPI fuzz are polish | **fixed (modified)** | Moved to slice Z as one release gate each; axe, keyboard flows and reduced motion stay per slice. The 8-hour soak and OpenAPI fuzz stay at Z because they test stability claims the user cares about, but are outside release 1 (7.2) |
| P-C8 | Routing depends on the 9B calling `hand_off` | **fixed** | Criterion 27: a deterministic "Hand to <Bot>" chip when the main reply names a bot without a tool call; no model |
| P-C9 | Comp 3's top card is an environment chooser | **fixed** | I11: the user picks a bot, not a machine; the last choice is remembered so the common case needs no extra click |
| P-FC1 | "P0 and P1 are short, one sitting each" unsupported | **fixed** | 7.1 hours; the sentence is gone |
| P-FC2 | "The owner decided" images are out: not in the evidence | **fixed** | 8.3 and 9.3: pending owner decision. v5's claim was wrong |
| P-FC3 | Comp 4 shows Context-tab contents | **fixed** | As P-C2 |
| P-FC4 | 2.3 contradicts I13 | **fixed** | As P-C1 |
| P-FC5 | "243 KB measured for the chosen stack (Vite 8)" | **fixed** | 4.3: the 243 KB came from Vite 6.4.6 with TanStack Virtual (cut) and R4 elsewhere reports about 226 KB; V1 records the real gzip as its own baseline |
| E-B1 | OpenCode and Cognee secrets reach the agent's shell; password file inside the repo | **fixed** | New IG13, criterion 45, slice P0b; 5.1: secrets out of every root, `shell.env` blanking probed, `read` deny rules, same-user limit stated honestly |
| E-B2 | `webfetch`, MCP, `read`, external directories have no rule; read-then-send | **fixed** | New IG14, criterion 44, Appendix D tool-class table, slice P0b (was X2); injection barrier paragraph rewritten |
| E-B3 | Studio's loopback API accepts approval answers and `/mcp` from any local process | **fixed** | New IG15, criterion 46, slice P0b: per-boot secret via a one-time pairing link and an HttpOnly cookie plus CSRF header, separate `/mcp` token; `curl http://localhost:4321` removed from must-allow. Limit stated: same-user determined process is not stopped; separate OS user is the later item |
| E-B4 | 3a, 15a, 15b contradict; Done unreachable | **fixed** | One rule chosen: **re-offer, not reject**. 3.5, criteria 3a and 15, slice P1. Evidence: R6 P2 (OpenCode keeps the request and the busy session after Studio dies; a reply still runs the tool), R2-T10 (card gone, data intact) |
| E-B5 | R2 F9 and F12 not mapped | **fixed** | Criterion 47 (F9, slice P1), criterion 31 clause (F12, seeded steer-at-idle, slice E1); 6.6 rows added |
| E-C1 | Door exists now; remove proxy fallback and "reported 200" | **fixed** | IG12 and 9.1 rewritten to the measured state; regression gate kept |
| E-C2 | Cognee `/health` is public | **fixed** | Criterion 14 lists the public routes (`/health` only) and requires 401 or 403 elsewhere |
| E-C3 | "Rules cannot make shell file access ask" too absolute | **fixed** | IG6(b): 1.19.6 `shell.ts` path-argument scan raising `external_directory` asks is probed and recorded; it does not see interpreters, `-c` code or env-expanded paths |
| E-C4 | Who owns the job handle; count MCP children | **fixed** | 5.3: a dedicated launcher owns it; its death kills every run; the limit counts two Python MCP processes per bot |
| E-C5 | Artifact CSP conflicts with global header set; widgets | **fixed** | 4.4: artifact route keeps its own policy with `connect-src 'none'`; the global set must not overwrite it (criterion 20 test); `widget` srcdoc blocks are cut from v1 |
| E-C6 | V2 and V3 widen bot power before X1 to X3 | **fixed** | Rules and auth moved to P0b, before V2; 7.1 order logic sentence rewritten |
| E-C7 | No effort or stop line | **fixed** | 7.1 hours; 7.2 release line |
| E-C8 | IG11 misses AGENTS.md, CLAUDE.md, plugins | **fixed** | IG11 widened; `.opencode/plugin` is a hard refusal |
| E-FC1 | Door claim is stale | **fixed** | As E-C1 |
| E-FC2 | "Only barriers are card, tripwire, door" overstated | **fixed** | 5.1 injection barrier rewritten against IG13 to IG15 |
| E-FC3 | Host, Origin, Sec-Fetch-Site protect writes | **fixed** | Browser-only: IG15 authenticates the caller; today's `always` forwarding at `engines\opencode.js:95` stays a P0b task |
| E-FC4 | Every failure maps to a criterion | **fixed** | As E-B5 |
| E-FC5 | IG6(b) too absolute | **fixed** | As E-C3 |
| Q-B1 | "Always" paragraph says one session and folder | **rejected as moot, verified** | Planted defect in the review copy. v5 original (line 365) says "held across sessions and across folders", which matches R6 P1 A7 and A8. Kept; also reworded to cite A7, A8 |
| Q-B2 | T22 mapped to criterion 5 but not tested | **fixed** | Criterion 5(e): kill OpenCode at a chosen part so the last assistant message lacks `time.completed`; restart both; `interrupted`, never `finished` |
| Q-B3 | Criterion 30 bundles about 20 behaviours; control `postmortem-replay` does not exist | **fixed** | Criteria 30a to 30f, each with its own control; `qa\postmortem-replay.js` is built in V3, with its NO-row list in 6.3 |
| Q-B4 | Security-slice definition vs Checks column | **fixed** | 7.0: a deterministic test (`qa\security-paths.txt`, greps the diff) sets `security` in `round.json`; P0b, P1, V2, V4, E1, F1, F3, X1 to X4 are C* by name |
| Q-B5 | Unsigned cuts called signed; no owner words | **fixed** | 6.6, 8.2, 8.3, 9.3: "pending owner decision" or "default, unsigned"; no signature claimed |
| Q-B6 | No test that turn N carries turns 1 to N-1 | **fixed** | Criterion 41 (five-turn stub conversation; repeat after reload, edit-and-resend, regenerate, Compact; control trims history) |
| Q-B7 | `verify-slice.ps1` has no owner or slice | **fixed** | P0a builds it; a table of committed `qa\` files and the slice creating each is in 7.3; a non-builder reviews it and runs it once against a seeded-broken build |
| Q-C1 | "recall uses CHUNKS" untraced | **fixed** | Dropped from criterion 32 |
| Q-C2 | V1 must pass 39 but baselines come after C1 | **fixed** | Criterion 39: V1 passes the Appendix B bounding-box checks only; the user signs C1; `make-baseline.ps1` runs; the pixel diff starts at V2 |
| Q-C3 | Notifications need a mock; NVDA has no pass rule; 37 mixes auto and manual | **fixed** | Criterion 34 uses CDP `Browser.grantPermissions` and a page spy; A2 gets a pass line and a record file; 37 split into 37a (automated) and 37b (manual, at Z) |
| Q-C4 | The 4400 claim is unverified; P0 enforcement has no owner | **fixed** | IG12 now states the measured result (door works); the enforcement owner is P0b's builder, and the separate live fix is verified by criterion 14, not trusted |
| Q-C5 | 45 s vs 60 s vs "within 60 s" | **fixed** | One set in `limits.json`: silence 45 s (resubscribe and the "no activity" line), state decided at 60 s only on a positive idle; criteria 4 and 5 use these words |
| Q-C6 | 243 KB baseline is a different build | **fixed** | As P-FC5 |
| Q-C7 | Exact-allow refused list differs between I4, IG9, 17 | **fixed** | One committed file `qa\exact-allow-deny.json`; I4, IG9 and criterion 17 point to it and a test reads it |
| Q-C8 | "R5 ranks undo the top gap" | **fixed** | I10 reworded: R5 s5 ranks it third of ten and "the main gap with the safest payoff" in its table |
| Q-C9 | Quote "directory inference is best effort" is not in R3 | **fixed** | Quote removed from IG6; R3 s2.1 is cited only for "OpenCode runs the shell with the host user's authority" and the probe list |
| Q-C10 | P0 not "one short sitting" | **fixed** | As P-B3 |
| Q-C11 | QA-REPORT contradicts itself on the badge | **fixed** | 5.4 item 13 says the control tests the lint, not the badge bug; criterion 28 adds a badge-count test |
| Q-C12 | The script runs at Z; checkpoints have no record | **fixed** | 7.2: the relevant script steps run at each checkpoint with failed steps recorded; `evidence\checkpoints\C<n>\signed.json` holds commit, screenshots, the user's words; a "no" reopens the slice and changes no criterion except by signed edit |
| Q-FC1 | "Always" sentence false | **rejected as moot, verified** | As Q-B1 |
| Q-FC2 | "All 23 chaos tests mapped" false for T22 | **fixed** | As Q-B2 |
| Q-FC3 | Agent-switch cut "signed in 9.3" | **fixed** | As Q-B5 |
| Q-FC4 | R5 ranks undo "the top gap" | **fixed** | As Q-C8 |
| Q-FC5 | Quote attributed to R3 is not there | **fixed** | As Q-C9 |
| Q-FC6 | 243 KB offered as this stack's baseline | **fixed** | As P-FC5 |

## 0.1 Counts

| Kind | Total | Fixed | Fixed (modified) | Rejected |
|---|---|---|---|---|
| Blockers (P 3, E 5, Q 7) | 15 | 13 | 1 (P-B2) | 1 (Q-B1: the planted "Always" sentence; v5's original was already correct, verified) |
| Changes (P 9, E 8, Q 12) | 29 | 28 | 1 (P-C7) | 0 |
| False claims (P 5, E 5, Q 6) | 16 | 15 | 0 | 1 (Q-FC1: same planted sentence) |
| **All rows** | **60** | **56** | **2** | **2** |

The plan now has 47 numbered criteria (52 test rows, because criterion 30 is six atomic rows; v5: 40), 18 slices with hours (v5: 17), 6 checkpoints (v5: 4), 4 appendices. Images and the agent-switch cut are **pending owner decision** (9.3), not signed.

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
| M3 | Time from Studio process start (spawn) to every run having a true state (running, finished or interrupted with a reason); the port opens first and answers `recovering` | at most 10 s with the engine up, 15 s with it down | thread shows `idle` with the user message unanswered (R2 T4) | R2 T4 |
| M4 | Runs shown as `finished` while the engine is still busy, or `running` while the engine is idle, for more than 60 s | 0 | both reproduced (R2 T3a, T3b) | R2 I6 |
| M5 | Approvals a user cannot see or cannot answer (reload, restart, nested subagent, zombie) | 0 across the R6 P2 cases | all four cases fail today (R6 P2) | R6 P2 |
| M6 | Rows of the committed command corpus (Appendix C) whose observed result differs from the recorded expectation (deny, ask, or documented miss); and corpus commands that run with neither an ask nor an exact-match approval | 0; 0 | deny list is not on the live path at all (R3 s0 finding 1) | R3 s2.6 |
| M7 | "Always" replies that widen permission beyond the exact thing the user saw | 0 (the reply is never forwarded) | instance-wide and prefix-wide (R6 P1) | R6 P1 |
| M8 | axe-core violations, WCAG 2.2 AA tags, every view and every state | 0 | 0 on one view only (R4 s1) | R4 A1 |
| M9 | Initial JS gzip / LCP / INP / CLS | at most 300 KB / 800 ms / 100 ms / 0.05 | 140 KB total, 180 ms, not measured, 0.022 (R4 s1) | R4 s5.2 |
| M10 | 1,000-message thread: first paint at 4x CPU throttle; worst frame while scrolling | at most 1,000 ms; at most 50 ms | not measured | R4 P8 |
| M11 | Dead controls and banned strings found by the crawler | 0 | many (post-mortem table) | v3 c26 |
| M12 | User-flagged failures without a permanent regression test | 0 | no process existed | R3 PG9 |
| M13 | 20-minute user script run by a non-builder | 0 failed steps in the 20-minute user script (6.5), finished in at most 20 minutes; the separate resilience script also 0 failed steps | never run (post-mortem P6) | v3 s3; P-C5 |
| M14 | Slices accepted without a valid `committee-verdict.json` (decision ACCEPT, planted defect caught) | 0 | no committee existed | R3 s6.3; `studio-committee-review` |
| M15 | Clicks, from a fresh page load, to start a bot task (not counting typing): by typing `@bot ...` in the main chat; by the new-session screen | 0; at most 3 | 2 clicks and mislabelled cards (post-mortem s1) | P-C3 |
| M16 | Page load to a focusable composer, cold, loopback | at most 500 ms | not measured | P-C3 |
| M17 | Secrets (OpenCode password, Cognee key, Studio boot secret, MCP token) obtainable by the easy paths from the agent's shell or `read` tool: environment, files in any root, config content, cwd | 0 of 4 secrets by 4 paths | reported: shell inherits the serve process environment; password file under the repo (E-B1) | E-B1; criterion 45 |
| M18 | Studio write routes and `/mcp` accepting a request that carries no per-boot credential | 0 | all accept it (E-B3: `server.js` 436 to 487) | E-B3; criterion 46 |

---

# 2. Interaction model

## 2.1 What v3 keeps, and what R1 and R6 change

v3's shape stays: one main chat, `@mention` wins by code, otherwise the main assistant may call `hand_off`; a chip per task that updates in place; a report posted once by the server; a Threads panel (v3 s1, R1 s0 finding 1 shows Claude Projects and Cursor Projects use the same coordinator design). Changes:

| # | Change | Why | Source |
|---|---|---|---|
| I1 | `hand_off({bot, task, title, thread?})`: if `thread` names an open task thread, the follow-up appends to it and no second chip appears. The tool description lists open task threads with title and state. | Claude passes new work to the thread already working in that area | R1 s0 row 1 |
| I2 | **Worktree per task** when the bot's root is a git repo and another running thread already uses that root. Chip shows the branch. Archiving a thread with uncommitted changes asks first. | Every leader isolates parallel work; Cursor's silent cleanup is the documented trap | R1 s0 row 3, s1.1 |
| I3 | **Approvals are reconciled against OpenCode.** The approval list is rebuilt from `GET /permission?directory=<root>`, once per distinct active root (the call is directory-scoped, E-B2). The owner of a request is found by walking `parentID` upward from the request's session id with `GET /session/{id}?directory=` until a session Studio started is reached (nested subagents of any depth, E-C4); it shows on that bot's chip. Two pending approvals queue, never replace each other. A request OpenCode no longer holds is removed with "Already answered or expired". A request whose session is idle (after abort or a dead run) shows "Dismiss". **OpenCode's `reject` also rejects every other pending request of the same session** (R3 s2.1, source read), so the card says "Reject cancels all waiting requests in this run", and Studio replies per request only after checking the session's status (E-C3). | Approvals are the most-complained flow in all nine products; nested prompts never render today | R1 s0 row 2; R6 P2 |
| I4 | **No instance-wide "Always".** Studio never forwards `always` to OpenCode. The card offers Allow once, Reject, and "Allow this exact command in this thread". That allowance is Studio's own and is constrained (E-C7): keyed by (thread, root, exact command string); held in memory only, never written to `settings.json` (unlike today's `alwaysAllow`); revoked after any approved edit in that thread to a build file (`package.json`, `Makefile`, `justfile`, `*.csproj`, `pyproject.toml`, scripts folders); never offered for any command or form listed in the one committed file `qa\exact-allow-deny.json` (interpreters, shells, script runners such as `npm`, `npx`, `pnpm`, `yarn`, `make`, `just`, `cargo`, `dotnet`, `python`, `node`, `powershell`, `bash`, `cmd`, and commands with redirects, pipes or `-c`, `-e`, `-Command`, `/c` forms); IG9 and criterion 17 read the same file and a test fails if the three disagree (Q-C7). Studio then answers `once` itself. | `always` is instance-wide, prefix-based, memory-only, and `python -c *` allows any code (R6 P1); R3 IG9 | R6 P1; R3 IG9 |
| I5 | **Stall signal.** A working row shows "no activity for N s" after 45 s. The chip turns amber after 3 minutes without an event. A run can show `interrupted` with a reason. | Stalled runs look alive; Studio today has no reason field | R1 s0 row 4; R2 s3.3 |
| I6 | **Thread index rebuilds from the engine.** Delete Studio's index and restart: the list returns from the thread logs plus OpenCode sessions. OpenCode restarted on another port still resolves every session. | Kiro Crew's ledger is "a cache" rebuilt from the record; OpenCode sidebars empty after a port change | R1 s0 row 4; R2 s3.5 |
| I7 | **Notifications.** Browser notification when a task needs the user or fails while the tab is hidden; switches for "needs you", "failed", "finished" (finished off by default); one notification per state and text; sound off. The unread dot uses a revision token (`{firstUnread, revision}`), so two windows cannot clear each other's unread. | Codex and Claude Projects separate "needs me" from "finished" | R1 s0 row 5, s2.1 |
| I8 | **Fourth panel group, Resolved**: set by the user, or after seven idle days; collapsed; reopenable. | Keeps the list short without deletion | R1 s0 "also changed" |
| I9 | **Report text**: the bot may call `report({summary})` (500 characters, as in Kiro Crew's ledger); if it never calls it, Studio uses the first 280 characters of the final message. This answers v3's owner question. | A reader gets a bounded record, not a transcript | R1 s0 "also changed"; R2 s3.6 |
| I10 | **Undo this turn's file changes** (slice F4), through OpenCode `revert` / `unrevert`, with files and messages as separate choices. Refused while the session is busy. | Route exists and returns on the live server; R5 s5 ranks per-turn revert third of ten and calls it "the main gap with the safest payoff" (Q-C8) | R1 s0; R5 s3 row 10 |

Not copied (R1 s6): PR tracking groups, auto-fix and merge-when-ready, cloud sessions, mobile, in-app diff with line comments, model-written row summaries, a classifier-judged approval mode, a twenty-tab settings page, multi-user sharing, Slack or Linear entry points. Deferred, not decided against: per-thread "Accept edits" mode (R1 s5 item 6).

**Added in v5 from the product review (P-B2, P-B3), each with a criterion in section 6:**

| # | Change | Why | Source |
|---|---|---|---|
| I11 | **New-session screen (comp 3).** The panel `+` (comp 4 placement) and Ctrl+N open it; the composer `+` does **not** (it attaches, I16). One centred decision: the user picks a **bot** (not a machine, comp 3's environment card becomes a bot card, P-C9), and the last choice is remembered so the common case needs no extra click; a row on the composer with folder and model (the Worktree checkbox arrives with slice F3); "Continue uncommitted work N files" only when the folder is a git repo with changes (opens a task that starts from that state); pinned composer; no side panels while empty. It replaces v3's "blank main chat". The main chat itself stays one and permanent; the screen is how a task thread with a chosen bot, folder and model is started without typing `@`. | Post-mortem missing-core item 6; comp 3; QOL "pick an agent"; comps 1, 3, 4 put attach on the composer `+` | P-B2, P-C9; criterion 26 |
| I12 | **Per-chat model switch and context meter.** The composer shows the chat's model; changing it affects this chat only. A meter shows "6.1k / 32k" from the last `usage` event, amber at 70%, red at 90%, with a Compact action (OpenCode `POST /session/{id}/summarize`). | QOL MUST (override: local 8k to 32k windows); post-mortem item 7, 9 | P-B2; criterion 32 |
| I13 | **Small Context tab** (comp 4 shows the tab label only; the contents are this plan's own choice, informed by R1 s1.1, where Claude puts produced files and artifacts in its Context tab, P-C2): token fill by part (system and memory, history, tool output), the memory facts recalled this thread with Forget, files attached or `@`-mentioned, and files and artifacts the thread produced. Nothing else. | The meter needs a home; R1 s1.1 step 5 | P-B3, P-C2; criterion 32 |
| I14 | **`@file` mentions and slash commands.** In a thread `@` lists files under the bot's root (403 outside); the picked path becomes a clickable chip that opens the IDE. `/` lists `/new`, `/stop`, `/model`, `/compact`. In the main chat `@` lists bots. | QOL MUST; post-mortem item 8 | P-B2; criterion 33 |
| I15 | **`ask_user`: a bot can ask the user a question** (P-B1). A Studio-owned MCP tool `ask_user({question, options?})` beside `hand_off`, `report` and `remember` (OpenCode's own `question` tool is not offered to a Studio client unless enabled, R5 s1). It is **non-blocking**: the tool returns "question posted; end your turn and wait", the turn ends, and Studio records a `needs.you` event of kind `question` for that run. The chip turns amber with the question text, the thread sits under **Waiting on you** (comp 4: its Waiting row is "Reply 'go' to build ..."), and the question appears in the main chat as a turn from the bot. The user answers by typing in the main chat (one open question: goes to it; several: the chip's own Reply box) or in the thread; the answer starts a **new run on the same OpenCode session** whose first message is the answer. Non-blocking avoids depending on how long an MCP call may stay open (P0b probes it). "Needs you" stays derived from open questions and approvals, never copied. | Comp 4; R1 s1.1 step 7 and s1.2 (`work_report` status `question`); BRIEF "answer in its own conversation" | P-B1; criterion 42 |
| I16 | **Composer `+` attaches (P-B2).** As in comps 1, 3 and 4. **Text and code files** (UTF-8, at most 200 KB each, up to 5) are built: the file is stored under `threads\<tid>\attachments\` (outside every bot root), shown as a chip in the composer and the message, and passed to the engine as a quoted file block with its name; the file is listed in the Context tab. **Images: pending owner decision (8.3).** The plan works either way: criterion 43b has an "out" and an "in" branch, and until the owner answers the composer rejects an image file with a visible one-line message, never a silent drop and never a dead control. | Comps 1, 3, 4; QOL MUST (9 or more of 12); post-mortem item 8 | P-B2; criterion 43 |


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

**Migration (E-C1).** Today's threads are whole-file JSON (R2 F5). Before the new server's first start in slice P1: (1) copy `data\` to `data.backup-<timestamp>\`; (2) import each existing thread file into `events.jsonl` (each message becomes an event with a synthetic increasing `seq`, `origin: import`) and build `snapshot.json`; (3) leave the old files in place and read-only until slice Z; (4) rollback is: stop Studio, restore `data.backup-*`, start the previous commit. A test imports a copy of today's 26 threads and asserts message counts, order and titles are equal (criterion 8). The backup is kept until the user signs the release.

## 3.3 Run lifecycle (R2 s3.3)

States: `queued`, `starting`, `running`, `waiting`, `stopping`; terminal `finished`, `failed`, `stopped`, `interrupted`. One function writes a terminal state, exactly once, inside a `finally`; it emits `run.ended`, frees the slot, and posts `reply.posted` to the main log (keyed by run, so at most once).

| Rule | Value |
|---|---|
| Active runs per thread | 1. A second send is a steer or is queued as the next run, with a visible chip (R2-T5 (measured) lost a whole reply today) |
| Parallel slots | 3 globally, 1 per bot; the rest `queued` with a reason ("waiting for a free slot, 1 ahead") (R2 s3.7, chaos T18) |
| Recall budget | 15 s with an abort signal; failure is a visible "memory skipped" event, not a stall (R2 F10, chaos T8 and T14, R2-T8 measured) |
| Watchdog | every 5 s, for each `running` run with no engine event for 60 s: query that run's own session, `GET /session/{id}?directory=<run root>` and `GET /session/status?directory=<run root>` (**both are directory-scoped**; a call without the run's directory only covers the server's default directory and returns `{}` for a session busy elsewhere, E-B2). Only a positive "idle, assistant message completed or errored" from the session's own directory makes the run terminal. A missing key, a failing call or an unqueried directory means **unknown**: the run stays `running` with the "no activity for N s" signal and the check is repeated. Engine events only wake Studio, the status call decides (R2 s3.3; #39352) |
| Stop | `stopping`, then `stopped` when OpenCode reports idle or after 10 s (flag the session "unsettled") (R2 s3.3; t3code PR 14744) |
| Model idle | `failed: model-idle` after a configured time with no token (chaos T16; R6 P5 hung model; the value is set in `limits.json`, default 120 s) |
| `suggest()` | removed from the critical path; model-written suggestions are cut anyway (R2 F11; post-mortem) |

## 3.4 Reconnect protocol (R2 s3.4)

- Commands, never streams: `POST /api/threads/:tid/runs` (header `Idempotency-Key`, returns `202 {run, seq}`), `POST /api/runs/:rid/stop`, `POST /api/runs/:rid/steer`, `POST /api/approvals/:aid`. The old streaming `POST .../chat` stays as a thin shim for old clients until slice Z. **Stop must keep working in the page in use (E-B6):** today the legacy page stops a run only by aborting its fetch (`app.js` lines 399 to 410; the API has no stop route), and slice P1 removes abort-on-close. So P1 patches the legacy Stop button and Esc to call `POST /api/runs/:rid/stop`, taking `rid` from the first `run.state` frame, and "Stop ends the run within 3 s and the OpenCode session is idle" is a gate for every slice from P1 on.
- Reads: `GET /api/threads/:tid/events?after=N` as SSE. Each frame has `id: <seq>`; `after` in the URL wins over `Last-Event-ID`; replay then live with no gap (take the log's last seq under the thread lock); `retry: 2000`; comment heartbeat every 15 s; `event: reset` with the snapshot if `N` is older than retained history; respect `res.write` back-pressure and drop a subscriber stuck over 5 s (never the run). `GET /api/threads/:tid` returns the snapshot with `last_seq`; the page draws it, then opens events with `after=last_seq`. `GET /api/events?after=N` is the global stream (list changes, run states, approvals) and replaces the 3 s and 5 s polling loops (R2 F18, F21).
- Client: per-thread `last_seq`; ignore `seq <= last_seq`; backoff 0.5 s to 10 s with jitter; reconnect on `visibilitychange` and `online`; no frame for 30 s means reconnect; draft kept in `localStorage`; unsent message shows "Not sent. Retry" with the same key (R2 s3.4; R4 SSEClient).

## 3.5 Boot recovery (R2 s3.5), and the engine facts it rests on

0. **Open the HTTP port first** (Q-B2). Until step 4 ends, `GET /api/health` and the event stream answer `recovering`, and the UI shows "Recovering runs". A down engine never holds the port closed: the UI must be able to show "interrupted: engine-down" and Continue.
1. Truncate any torn last log line; rebuild a snapshot older than its log.
2. For each non-terminal run, read its stored root (`runs/<rid>.json` keeps the directory, E-B2) and group runs by root. For each root call `GET /session/status?directory=<root>` and `GET /permission?directory=<root>`; for each run also `GET /session/{id}?directory=<root>`. Engine down: mark `interrupted: engine-down`, retry every 5 s, start no new runs until OpenCode answers. Session **busy**: re-adopt (reload `GET /session/{id}/message`, append parts newer than the last stored `oc.part`, dedupe by part id, resubscribe). Session **idle**: reconcile from the message list; `finished` only if the last assistant message has `time.completed` and no error, else `interrupted`. Session not found in its own directory: `interrupted: session-lost`. Open permissions for the session or its descendants: recreate the approval in Studio's registry, state `waiting` (see the decision below).
3. Re-queue `memory-todo.json`. Post any missing `reply.posted`. Emit `recovered` events and one notification ("Studio restarted. 2 runs resumed, 1 interrupted.").
4. Clear `recovering`.

**Decision (E-B4): at boot Studio re-offers open permissions; it never rejects them.** v5 had a fail-closed reject in P1 that criterion 15b then reversed at X1, so criteria 3a, 15a and 15b could not all be green. v6 picks one rule from slice P1 on, on this evidence: after Studio is killed OpenCode keeps the request, with its full diff, and keeps the session busy for 25 s or more (R6 P2; R2-T10 measured), a reply sent straight to OpenCode still runs the tool (R6 P2), and rejecting would throw away work the user already watched happen. Boot step 2 therefore recreates each open permission (found by `GET /permission?directory=<root>`, owner found by walking `parentID`) as an approval in Studio's registry with a resolver that replies to OpenCode, and the run shows `waiting`. P1 does this with today's card UI and today's approval routes; X1 adds the mirror file, the queue, zombie Dismiss and the per-request reject text. A run whose session is busy and which Studio cannot yet re-adopt (re-adopt arrives in E1) is shown `interrupted: studio-restart` with its card still answerable, and an answered card makes the session finish; the idle-session reconcile (step 2) collects the output when it does. A detached run whose approval nobody answers is rejected by the existing 10-minute timeout (`approval.resolved by: timeout`); criterion 15 tests that path as well as the 2-minute one. **`always` is never forwarded from slice P0b on** (it is one line at `engines\opencode.js:95` and still forwards today).

Measured basis: OpenCode finishes a generation with Studio dead (R2 T4: 9,152 characters) and keeps a permission request, with its diff, and a busy session after Studio dies; a reply sent directly to OpenCode still runs the tool (R6 P2).

## 3.6 Source of truth, per piece of state (R2 s3.8, R5, R6)

| State | Truth | OpenCode 1.19.6 route it depends on |
|---|---|---|
| Thread list, titles, bot, run state shown to the user | Studio log + index | none (rebuild: `GET /session`, `GET /session/{id}/message`) |
| What the user typed, when; routing decisions; chips; reports | Studio logs | none |
| Tool calls, outputs, diffs of a run | OpenCode message store, copied into the Studio log with OpenCode part ids | `GET /session/{id}/message`, `/diff`, `/todo` |
| Is a session busy | OpenCode | `GET /session/status?directory=<run root>` and `GET /session/{id}?directory=<run root>`; one call per distinct active root; absence means unknown, not idle |
| Open permission requests | OpenCode, mirrored in `approvals/` (with directory) | `GET /permission?directory=<root>`, `POST /permission/{id}/reply`, `GET /session/{id}?directory=` (walk `parentID`), `GET /session/{id}/children` (direct children only) |
| Engine events (wake-up hint only) | OpenCode | one subscription to `GET /global/event`, demuxed by session id. **Frame shape, directory field, heartbeat interval and permission events for a non-default root are measured in slice P0 (E-C10)**; the silence watchdog is set from the measured heartbeat (45 s is a placeholder until then). `/event?directory=` is closed by `PATCH /config` (#36495); fallback is one `?directory=` subscription per active root with the same watchdog |
| Saved permissions | OpenCode (`GET /api/permission/saved`, v2) | read only, to assert it stays empty (criterion 17, E-C12) |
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

React 19.3 + TypeScript (strict) + Vite 8 + Tailwind 4 with CSS-variable tokens + shadcn/ui on Base UI (choose Base UI or Radix at scaffold, never mix) + Vercel AI Elements copied in as source + Streamdown 2.8 for streaming markdown + Shiki (lazy) + cmdk + Zustand. **TanStack Query is cut** (P-C4): server state arrives on the event stream and plain `fetch` covers the rest. Studio keeps its own store (Zustand, about 1 KB, is that store) and its own SSE client. Not the AI SDK `useChat` (protocol mismatch, R4 s2.4), not assistant-ui (nearest rival, R4 s2.3; adopted only for the thread view if slice V3 shows edit and branch cost more than 2 days), not Svelte or Solid (no equivalent parts, R4 s2.4), no fork of Open WebUI, LibreChat or OpenCode's UI (R4 s2.4). Server stays the existing Node server, no framework; `@opencode-ai/sdk` only on the server. **The browser never needing port 4400 does not protect the engine** (E-FC2): 4400 answers any local process or DNS-rebinding page, so the engine door (IG12, criterion 14) is a separate requirement.

What each piece buys the user, so nothing is there for taste (P-C4):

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

The new front end comes before the large server slices (P-B1, P-B3): slice V1 (slice 2) builds the new app into `studio\web\` against the event protocol of 3.4, served first by the fake server, at `/next` beside the old one, and the user looks at it at checkpoint C1 (about hour 16). Slice P1 then gives the real server its run log and the page re-attaches (C2). At C5 (slice V4, when the post-mortem scenario passes on the new app) `/` switches to it and the old page moves to `/legacy`. The old `public\app.js` is deleted in slice Z. Reversal is a route change. Cost of reversal stays low until slice V3 because the store and SSE client are framework-agnostic TypeScript and components are owned source (R4 s2.7).

## 4.3 Budgets (numbers; R4 s5)

| Area | Budget | Gate |
|---|---|---|
| Initial JS gzip | at most 300 KB. **The 243 KB in R4 is a different build, not this stack's baseline** (Vite 6.4.6, includes TanStack Virtual which v6 cuts; R4's own build section shows about 226 KB, Q-C6, P-FC5). Slice V1 records the real initial gzip of this stack in its evidence as the baseline and the 10% regression rule runs from it; the 300 KB budget stands until then. Lazy: Shiki languages, Settings and Bots pages, palette data; Mermaid is out of v1 (E-C11: its `<style>` injection conflicts with the CSP and nothing asks for it) | CI size check; control: a 400 KB dummy import must turn it red |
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
| **How every number above is measured (Q-B7)** | Machine: lemonpepper, Chromium 1255 from `studio\.browsers`, 1440x900, cold context, scratch Studio with the stub engine, nothing else running. 3 warm-up runs discarded, then 20 measured runs; "p95" is the 19th value of 20; a budget passes only if every one of the 20 is within the budget for maximum rows and the p95 is within it for p95 rows; a single run fails the gate if it exceeds 1.5 times the budget. 4x CPU throttle uses CDP `Emulation.setCPUThrottlingRate`. Results are written to `evidence\<slice>\perf.json` and compared with the last accepted file; a regression of more than 10% on any number needs a user-signed budget edit | `perf-gate` |
| Window | mount the newest 60 messages and `content-visibility: auto` per turn; no virtual list in v1 (`shortcut`: upgrade to TanStack Virtual if P8 fails) | measured 140 ms vs 456 ms (R4 s2.2b) |

Unverified before slice V1 (R4 s10, s2.6): AI Elements and shadcn components under Vite and the CSP; their own accessibility. V1 settles both on its kitchen-sink page, while reversal is cheap.

## 4.4 Design system and CSP

Tokens, type scale (15/24 body, 720 px measure), 4 px spacing, one density, two themes, no accent or font pickers, motion rules, tool-call rows, approval card, message footer and states are as R4 s3. Layout follows comps 1 and 4 (full-width conversation, user bubble only, assistant text on the page, quiet footer with model, time and date, composer with `+`, model label and send, right panel with **Threads and Context tabs**, search, artifact strip and groups) and comp 3 (new-session screen: one decision, a row of folder, model and Worktree on the composer, "Continue uncommitted work", no side panels when empty). The composer `+` **attaches**, as in comps 1, 3 and 4 (I16); the new-session screen opens from the panel `+` (comp 4 placement) and Ctrl+N. The mic is left out (voice is out of scope, R4 s8). Image attach is pending owner decision (8.3). Region lists and tolerances are in Appendix B. Comp 2 is the negative reference (floating composer, "Resume a recent run", status header that contradicts the last message).

CSP and headers on every response **except the artifact route** (R4 s5.4), tested by a header script. **The artifact route keeps its own policy (E-C5)**: `Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'` so an artifact's script cannot fetch out, and the global header set must not overwrite it (criterion 20 asserts both). Markdown `widget` blocks that use `srcdoc` iframes (`md.js` line 5) are **cut from v1**: `script-src 'self'` would block them and nothing asks for them; artifacts open through the artifact route in the sandboxed viewer.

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
| IG6 Path confinement, split in two | **(a) Studio-owned tools and OpenCode's file tools** (`read`, `edit`, `write`): `realpath` inside root, junctions, symlinks, short names and `\\?\` rejected in Studio's code; for OpenCode's own file tools, slice P0b probes 1.19.6's `external_directory`, `read` and `edit` rule syntax and its junction behaviour and records the result in `qa\probes\file-tools.md`; the criterion asserts the recorded behaviour, not a hoped-for one. **(b) The shell**: OpenCode runs it with the host user's filesystem, process and network authority (R3 s2.1). 1.19.6's `shell.ts` scans the path arguments of file-type commands and raises an `external_directory` ask for directories outside the instance (E-C3); P0b probes and records exactly what that scan sees. It does not see interpreters, `-c` code, or env-expanded paths, so it is not confinement. The control that holds is **every bash call asks** (today's `bash: 'ask'` catch-all stays) plus the tripwire in IG7, and the bash card says "File access by approved commands is not confined on Windows" | S, O | P0b (probe), X2 (corpus rows) | R3 IG6; R3 s2.1; R6 P4; E-C3 |
| IG7 Command rules **on the live path**, a tripwire not a boundary (E-B4) | Design: bash keeps the catch-all `ask`; OpenCode `deny` rules only for the direct forms (`sudo *`, `claude *`, `codex *`, `gemini *`, `grok *`, `git push *`); any command whose first token is an interpreter or shell (`powershell`, `pwsh`, `cmd`, `bash`, `sh`, `python`, `node` with `-c`, `-e`, `-Command`, `/c`) or an absolute path is never auto-allowed and the card marks it "interpreter wrapper: the real command is inside". Pattern rules do not stop the wrapped forms (R3 s2.1 Claude table; harness row R23 ran `powershell -Command "claude --version"` through the `claude *` deny and failed only because the program was missing), so for those the safeguard is the human at the card. Studio's regex list stays as a tripwire for Studio-owned tools. Before building, probe the exact 1.19.6 key syntax (V1 `permission` with tool ids `bash`, `task` per R5 s1; the harness template is V2 and ran on 2.4.5, R3 s1). The corpus and its expected result per row are in Appendix C | O, S | X2 | R3 s0 findings 1 and 2; E-B4 |
| IG8 Taint | flag set after reading untrusted content (web fetch, MCP output); outbound tools ask while set; the card names the source | S + O | later (cut line, section 8) | R3 IG8 |
| IG9 Approval semantics | card shows the exact command, the pattern it would create and its scope; Studio never forwards `always`; "allow this exact command in this thread" is Studio's own and refused for every command and form in the one committed file `qa\exact-allow-deny.json` (I4, Q-C7) | S (UI) | X1 | R6 P1; R3 IG9 |
| IG10 OS boundary | see 5.3 | K | X2 | R6 P4 |
| IG11 Config trust (widened) | refuse to run in a folder whose local `opencode.json`, `.opencode/` or agent files set any of `permission`, `agent`, `plugin`, `instructions`, `formatter`, `mcp`, `command` keys that differ from Studio's injected config; **`AGENTS.md` and `CLAUDE.md` in a project folder are listed as an instruction channel and shown to the user before the first run in that folder; `.opencode/plugin` is a hard refusal** because a plugin runs inside the OpenCode process, which holds the secrets (E-C8). Studio injects config through `OPENCODE_CONFIG_CONTENT`; slice X2 probes the merge precedence with a hostile project config that tries to re-allow a denied command; Studio never passes `startCommand` to `POST /experimental/worktree`. The run is blocked and the diff shown | S | X2 | R3 IG11; R3 s2.2 (project-local config, "Rec: test it"); E-C2, E-C8 |
| IG12 Engine door | **Measured state, not a request (E-C1):** OpenCode on 4400 is behind HTTP Basic auth (`OPENCODE_SERVER_PASSWORD` works on 1.19.6; `studio\evidence\opencode-auth-2026-12-07T15-44-55\probes.json`: unauthenticated probes return 401 including `POST /session`, `POST /session/ses_x/shell` and `GET /config`; the control with the secret returns 200). Cognee on 4477 returns 401 for `/bots`, `/openapi.json` and `/docs` without the key and 403 for a forged Host; **`GET /health` is public (200) by design** (E-C2). v5's proxy fallback and "probe the variable" steps are gone. The requirement is kept as a **regression gate** on every slice (criterion 14), and it is **necessary but not sufficient**: IG13 and IG15 cover the agent's own side | S, O | P0b (gate), every slice after | E-B1, E-C1, E-C2 |
| IG13 Secrets must not reach the agent (new, E-B1) | The OpenCode password, `MEMORY_API_KEY`, `OPENCODE_CONFIG_CONTENT` and Studio's own secrets must not be obtainable by the easy paths from the shell or the `read` tool. Reported facts, each re-measured by P0b before building: 1.19.6 `shell.ts` builds each shell child's environment from `process.env` plus plugin additions; `opencode-serve.ps1` sets `OPENCODE_SERVER_PASSWORD` and `OPENCODE_CONFIG_CONTENT` (which carries the Cognee key in each bot's MCP environment) before `opencode serve`, so both reach every shell; the password file sits at `studio\.tools\opencode-home\server-password`, inside the repo root OpenCode works in; and `read` has no rule. Design: (1) all secret files (OpenCode password, `memory\.env`, Studio boot secret, MCP token) move to a folder that is under **no** bot root and is not the repo (for example `%LOCALAPPDATA%\StudioSecrets\`), ACL-limited to the user; (2) a Studio-owned OpenCode plugin `shell.env` hook overrides `OPENCODE_SERVER_PASSWORD`, `MEMORY_API_KEY`, `OPENCODE_CONFIG_CONTENT` and any `STUDIO_*` variable with empty strings for every shell child (the child environment is `{...process.env, ...plugin env}`, so an empty override can win; **P0b probes that it does**, because a hook cannot delete a key); if the probe shows it does not, the launcher starts OpenCode with no secrets in its environment and supplies them another way, decided by the probe; (3) `read` and `external_directory` rules deny the secret folder and `**/.env`, `**/server-password`, `**/agent.env` (IG14); (4) the honest limit in the header applies: process-memory and environment-block reads by a same-user process are not stopped | S, O | P0b | E-B1; criterion 45 |
| IG14 Every tool class has a rule (new, E-B2) | See Appendix D. `webfetch` ask (never allow: it works without a key on this engine, R5 s1); `websearch` off; `external_directory` ask; `read` outside the root asks, `read` of a secret path denies; every MCP tool asks except an allow-list (`recall` and `list` read tools; `remember` and `save_artifact`, which write only into Studio-owned stores scoped to the bot and shown in the Context tab with Forget; `hand_off`, `report`, `ask_user`); `task` (subagent) asks as today. **The 1.19.6 permission syntax is probed first** (R3: the harness template is V2 syntax and ran on 2.4.5; the 1.19.6 SDK types list `webfetch`, `doom_loop`, `external_directory`). Read-then-send is closed because both halves ask or deny. Injection that gets the user to approve a webfetch to an attacker URL is a human decision made on a card that shows the full URL | O | P0b | R3 s0 line 26, s2.1; R5 s1; E-B2; criterion 44 |
| IG15 Studio authenticates who answers (new, E-B3) | Host, Origin and Sec-Fetch-Site checks stop browsers, not `curl` from the agent's shell (`server.js` 436 to 439: Origin is checked only when present). So every state-changing route (`POST`, `PUT`, `DELETE`, including `POST /api/approvals/<id>`) and `GET /api/approvals` require a **per-boot secret**. The browser obtains it by a **one-time pairing link** printed by the launcher and opened by the user (the OpenCode `pair` pattern, R1 s1.3: one-use, 5-minute validity), exchanged for an `HttpOnly; SameSite=Strict` cookie plus a CSRF header token read from a bootstrap call that itself needs the cookie. The secret is never placed in OpenCode's environment, any root, or `settings.json`. `/mcp/<bot>` requires its **own token**, passed to OpenCode only through the MCP server configuration (which IG13 blanks from the shell). A request with no credential gets 401. `curl http://localhost:4321` is removed from the must-allow corpus rows (it is an `ask`). A live backend fix for IG13 to IG15 is being applied separately; this gate is what accepts or rejects it | S | P0b | E-B3; criterion 46 |

**"Always allow" decision.** Disable. R6 P1 measured: it held across new sessions and other folders (steps A7, A8); it is prefix-based (`echo *`, `python -c *`); `echo f > f.txt` and `python -c "open(...).write(...)"` both ran with no prompt after one `always`; it lives in memory only and a restart erased it (C1, C2). Scoping it is not possible from outside OpenCode, so Studio answers `once` and keeps its own constrained exact-match list (rule I4). OpenCode's V2 `GET /api/permission/saved` suggests a persisted store exists; slice P0b sends one `always` on the scratch rig, restarts, and reads that route (E-C12): criterion 17 asserts it stays empty. (v5's original already said "across sessions and across folders"; the committee's review copy carried a false reversal, Q-B1.)

**Injection barrier (rewritten, E-FC2).** v5 said the only barriers were the card, the tripwire and the engine door. That was overstated: the card covers `bash` and `edit` only, and the door does not hold against the agent's own shell. v6's barriers, each with a gate, are: (1) a rule for **every** tool class (IG14, Appendix D), so read-then-send needs two human approvals, one of them showing the destination URL; (2) the agent cannot obtain the secrets that would let it bypass the cards (IG13, IG15); (3) the bash tripwire and the "not confined" card text (IG7, IG6b); (4) the engine door (IG12). Recalled Cognee text is untrusted: slice X3 wraps it in a delimited data block with one instruction line saying it is data, and criterion 21 checks the delimiter is in the first request of a run. R3 s2.1 notes a 9B's low attack success measures incompetence, not defence, so the plan makes no claim that injection is prevented. The cost of these rules is more prompts for `webfetch`, MCP writes outside the allow-list and reads outside the root; the deferred "Accept edits" mode is the answer if prompts become a daily burden.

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
| lemonpepper (Windows 11 Pro, no admin step wanted) | Put `opencode serve` (and so every shell it spawns) in one **Windows job object**: it limits active process count, committed memory and CPU rate, and kills the whole tree when the job closes. Measured to work at standard rights on a `cmd` chain (R6 P4); it does **not** limit files or network. **It is a global ceiling, not a per-run limit (E-C8):** OpenCode, not Studio, spawns the shell, so the job also holds every bot's Cognee MCP process. Therefore "Stop" stays `POST /session/{id}/abort`, and closing the job (which kills every run) is an operator action, never the Stop button. **The job handle is owned by one dedicated launcher process, `scripts\job-launch.ps1`, started by the always-on start script, not by Studio and not by the PowerShell session that happens to start OpenCode (E-C4).** If that launcher dies the job closes and `KILL_ON_JOB_CLOSE` kills every run and every MCP child; the start script restarts it and boot recovery (3.5) handles the interrupted runs. Slice P0b probes whether 1.19.6 has a per-run shell override; if it does, this paragraph changes by a user-signed edit. The values live in `qa\limits.json` and start at 64 active processes and 12 GB committed memory (the process count must include two Python MCP processes per bot plus OpenCode itself, so 64 is checked against the real count with all bots up before it is frozen) (tuned once in X2 from a measured baseline, then frozen in the criteria file). Permission rules (IG6, IG7) are the first barrier; the job object bounds runaway work only. Every sentence in this plan, the UI and the docs about what the job object confines must say "process count, memory, CPU, tree kill" and nothing more; criterion 22 checks the UI text and the capability test (a write outside the root and an outbound socket from inside the job both succeed). | File and network confinement is a separate item: restricted token plus ACLs (the pattern Codex shipped) or WSL 2 / Docker for bots that live in Linux. Windows Sandbox needs admin and a feature this machine lacks: option only. WSL 2 exists with only `docker-desktop`; Docker engine was not running. | R6 P4 |
| habanero (macOS, Dec 22 to 31) | Seatbelt profile per run, a short profile file (argument-size issue with many worktrees, claude-code #73468); Seatbelt is deprecated by Apple but used by two vendors | container route not tried | R6 P4 (Seatbelt rows rest on snippets) |

Rule stated to the user in the UI and docs: patterns catch mistakes, sandboxes stop adversaries (R3 s2.5). Studio claims no file or network boundary on Windows until the later item lands.


## 5.4 Quality gates (R3 s4, R4 s5.6, R2 s5), each with a way to fail

A gate that cannot go red is not a gate (Q-B4; post-mortem P6, P7). Every gate below names its **negative control**: a seeded violation that must turn it red, run once per slice and stored in the evidence bundle. A gate is accepted only with its control red in the bundle. Section 6 repeats the control per criterion.

1. **Criteria first (UG1).** Every criterion has one test written by a non-builder, committed, and seen failing before code is written. Proof of failing: against today's Studio when today's Studio fails it; where the old build already passes (Stop works in 1.6 s; axe 0 violations on the landing view; 40 ms load), the proof is the named control instead (Q-C5).
2. **Fake engine (UG3).** A scripted OpenAI-compatible model behind a scratch OpenCode (R6 `fake.js` verbs `RUN:`, `TASK:`, `SLOW`, `HANG`, plus `hand_off`, `write_file`, `todowrite`, `save_artifact`, `report`, drop and error modes). The same scenario run 10 times gives the same trace. Nothing in section 6 depends on a model reply except the stub's script (Q-C3).
3. **Chaos suite (UG8).** R2's tests T1 to T23 and the soak, with oracle invariants I1 to I6 (contiguous seq, page equals log fold, no orphan non-terminal run, every file parses, user messages equal runs, never `finished` without `run.ended`). Done requires every one of T1 to T23 mapped to a green criterion (6.6; Q-FC4).
4. **Accessibility (UG5).** Section 4.3 accessibility row over the state-matrix page and every view. Control: a button with no accessible name, a 20 px target, grey text at 2.5:1.
5. **Visual (UG4).** Baselines for the regions and widths of Appendix B, both themes, tolerance 0.1% of pixels. **Baselines are made only by `qa\make-baseline.ps1` from a commit the user has signed at a checkpoint (C1 to C6); a gate run that finds no baseline fails, it never creates one (Q-B4, "first-run baselines must be able to fail").** Control: move the composer 40 px up, hide a panel group, change a colour token by one step: each must turn it red. The user's signature is one input, never the only check. **Order (Q-C2):** V1 is built and verified with the Appendix B bounding-box checks only; the user looks at C1 and signs; `make-baseline.ps1` then writes the pixel baselines; the pixel diff is a gate from V2 on, so it can fail at its first acceptance.
6. **Performance (UG6).** Section 4.3 numbers and measurement method. Control: a 200 ms sleep in the render path; a 400 KB dummy import.
7. **Contract (UG7).** An OpenAPI file for routes and SSE events (started in X3, completed by Z); the server fuzzed against it with Schemathesis; the front end tested against fixtures from the same file. Control: remove a documented field from a response, fuzz must go red.
8. **Flake control (UG9).** New tests run 10 times before merge; a test needing a retry is quarantined and listed. Control: a test with `Math.random() < 0.5`.
9. **Console and network (UG10).** No console error, no failed request, no non-local host contacted during a run. Control: an image tag to a remote host.
10. **Approval-card truth (UG11).** The card text equals the OpenCode request (command, patterns, scope). Control: a card whose text differs by one character.
11. **Crawler (dead controls), defined (Q-B4).** Click every visible button, link and menu item on main chat, a thread, panel (Archived on), new-session screen, settings. "Does something observable" means at least one of: a DOM change inside a landmark, a URL hash change, a request to Studio's API, a focus move, a dialog or menu opening; and no console error during the click. Banned strings (`not available yet`, `derived`, `Run facts`, `Resume a recent run`, `Recent runs`, model-written suggestion chips) are searched in text and in `aria-label`. Control: a button with an empty `onclick`; the exact throw that gave 16 dead controls in QA run 1 (`app.js:234`, `QA-REPORT.md`).
12. **Stop works from the page in use (E-B6).** From slice P1 on, on whichever page is served: Stop and Esc end the run within 3 s and the OpenCode session is idle. Control: a stub that ignores the stop request.
13. **Test hygiene (Q-B4).** A lint over `qa\` and `studio\tests\` fails the run on `.catch(() => {})` (or an empty catch) around an assertion or wait, and a run fails if its output contains `FINDING`, `WARN` or an unasserted `INFO`. P0 fixes `studio\qa\ui-flows.js` line 44, where a 3 s `waitForFunction(...).catch(() => {})` followed by `console.log('FINDING approvals tab badge ... empty')` let a step pass with the badge empty (QA-REPORT records it as BROKEN under "smoke 34/34, ui-flows pass"). Control: that exact line, restored, must turn the lint red. **The control tests the lint, not the badge bug** (QA-REPORT contradicts itself: Finding A says BROKEN, its "Not tested" section calls the flag a timing race in the test, Q-C11); whether the approvals badge shows the count when an approval arrives is its own test in criterion 28.

### 5.4.1 Who runs each gate, and which tool exists (Q-C6)

**V (verifier)** is not a role in the abstract: it is the command `qa\verify-slice.ps1 <slice>` run by a verifier session that is not the builder's, on lemonpepper with scratch ports, writing `evidence\<slice>\` (gates, controls, seeds, screenshots, `perf.json`, logs). A stranger re-runs the same command. The installed skills `studio-*` cover the gates below; P0's first task is to read each skill body (this plan read only their descriptions) and record in `qa\skill-gaps.md` what each lacks. Expected gaps and the slice that writes each:

| Gate | Installed skill (description read) | Expected gap, written in |
|---|---|---|
| Criteria and regression tests | `studio-criteria-first` | none expected |
| Chaos T1 to T23, restart recovery, event log | `studio-chaos-recovery` | T2, T8, T16, T19, T20, T21, T23 scenarios; two-roots case; T22 (kill OpenCode at a chosen part): P1, E1, E2 |
| Engine probe (routes, version drift, `/global/event`, door) | `studio-engine-probe` | `/global/event` frame probe, saved-permissions probe, door probe, secrets-from-shell probe, tool-class policy probe: P0b |
| Input gates, deny and bypass corpus | `studio-input-gate-audit` | corpus file with expectations (Appendix C); hostile project config: X2 |
| Post-run verify, evidence bundle | `studio-post-run-verify` | PG10 event audit: X4 |
| Headers, tokens, axe, perf | `studio-quality-gates` | measurement method of 4.3, comp-region diff (Appendix B): V1; i18n lint: Z |
| UI run, crawl, scripted session | `studio-ui-run` | dead-control definition above: V1; notification check (CDP `Browser.grantPermissions` plus a page-side `Notification` spy, Q-C3): F2; `qa\postmortem-replay.js`: V3; `qa\verify-slice.ps1`: **P0a** |
| Approval reconcile, permission-scope audit | none | P1 (re-offer at boot), X1 (the rest) |
| Sandbox capability check; secrets-from-agent check (IG13); Studio-auth check (IG15) | none | X2; P0b; P0b |
| Worktree task runner | none | F3 |
| Committee | `studio-committee-review` (with `committee.js`) | none; used as is (5.5) |

## 5.5 Committee protocol: `studio-committee-review`, unchanged (Q-B6)

v4 described its own committee, and v5 adopted the installed skill. The skill `C:\Users\awill\.kiro\crew\skills\studio-committee-review\SKILL.md` (with `committee.js`) already implements it, and v5 adopts it as written instead of restating it; where this section and the skill differ, the skill wins. What this plan fixes about its use:

- **Roles and inputs** are the skill's: C1 criteria auditor (criteria file, evidence bundle), C2 adversary (diff, `API.md`, rules, tool schemas, bypass corpus), C3 user proxy (screenshots, the user's own words, the task script), C4 regression keeper at releases. Blind, shuffled, authorship hidden, read-only.
- **One plant per packet, matched to the role's input** (Q-B6): each role's packet carries a defect that role can see, with a `marker` in `seeded.json`. The plant types are chosen by the verifier per round, rotated, and **not listed in this plan or any file a reviewer can read.**
- **Rules enforced by `committee.js`:** gates not all PASS means stop; a REVISE or REJECT with no reproducible blocker is void; an ACCEPT with `controls_run` below 1 or empty `tried_to_break` is void; a reviewer who accepts without flagging the plant is void and the round reruns; no valid reviewer caught the plant, or fewer than 2 valid verdicts, means decision **INVALID**; any open verified blocker stops the slice whatever the votes; ordinary slice 2 of 3 valid ACCEPT; security slice (X1 to X4, P0, and any slice touching approvals, deny rules, paths, secrets, sandbox, engine config or auth) every required role valid and every valid reviewer ACCEPT, plus a cross-vendor `llm-council` adversarial run; at most two revise rounds, then the user gets both positions.
- **Packet size (Q-C8):** at most 12,000 tokens per reviewer, so a model with a 32k window can read it; if a packet does not fit, the verifier splits the slice. The catch rate of the plant is recorded per reviewer model in the reviewer record.
- **Records:** `committee-verdict.json`, `gates.json`, `round.json`, `seeded.json`, `verdicts\`, `verified.json` in `evidence\<slice>\committee\`. A stranger re-runs `node committee.js --dir <round>` and gets the same decision.
- **Slice entry rule replaces v4's criterion 33 (Q-B7):** a slice may start only when its criteria are frozen, their tests are committed and red or controlled, and a verifier different from the builder is named; it may be accepted only when `qa\verify-slice.ps1` is green, the controls are red in the bundle, and `committee-verdict.json` says ACCEPT.
- **Not for taste.** Taste decisions (visual direction, wording) go to the user at checkpoints C1 to C6.
- **Which slices are security slices (Q-B4).** The skill sets `round.json` `security` true for any change touching approvals, deny rules, path code, secrets, sandbox, engine config or auth. v6 makes that deterministic: `qa\security-paths.txt` lists path globs (`studio\engines\**`, `studio\scripts\opencode-*`, `studio\server.js` approval, mcp and auth handlers, `studio\bots\**` permission fields, anything under the secrets folder) and words (`permission`, `approval`, `realpath`, `external_directory`, `secret`, `auth`, `cookie`, `token`); the verifier greps the slice diff and sets `security` from the result, never by judgement. In addition these slices are security slices **by name**: P0b, P1, V2, V4, E1, F1, F3, X1, X2, X3, X4 (and Z). A slice marked ordinary whose diff hits the list is re-run as a security slice.

---

# 6. Acceptance criteria (47 numbered, 52 test rows) and two scripts

Rules: each criterion is an action followed by something observable; a stranger can run it; none judges what the model says; none depends on a model reply except the stub's script. "Control" is the seeded violation that must turn its gate red. "Slice" is the slice that must pass it (7). Seeds, corpora and lists named here are committed files, not the builder's choice (Q-B7).

## 6.1 Stability

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 1 | **Reload and tab close do not stop a run.** Start a 30 s stub run. At 5 s reload; separately close the tab and reopen after 20 s. Within 1 s the page shows the text so far, continues, and the run ends `finished` with one user message and one reply, no repeated text. (P1 proves it on the API and in the new page, whose SSE client V1 built against the fake server of P0a.) | Today's Studio ends `stopped` with no reply | chaos T1; R2-T1 (measured); R6 P3 | P1 |
| 2 | **Replay is exact.** Open the event stream with `after=0`; reconnect with `Last-Event-ID` at every event boundary of a 200-event run, and with `after=N` in the URL (it wins over the header). The concatenation equals the log. Heartbeat comment every 15 s (plus or minus 2). `event: reset` when `N` is older than retained history. | A server that omits `id:` | chaos T3 | P1 |
| 3 | **Studio crash recovery, with a clock.** (3a, P1) Kill -9 Studio at 5 s into a run, and during 200 runs at moments drawn from a pseudo-random generator whose **seed is written to `evidence\<slice>\seed.txt`**, so a failing seed replays exactly. After restart every thread loads, at most the last partial event is lost, and no run is `idle` or `finished` without `run.ended`; open permissions are **re-offered, not rejected** (criterion 15). (3b, E1) Runs whose OpenCode session is busy are re-adopted and finish; others are `interrupted` with a reason. **The clock starts when the new Studio process is spawned and stops when `GET /api/runs` shows no run in a non-terminal state without an owner: at most 10 s with the engine up, 15 s with it down.** The port is open from the first second and answers `recovering`. | Today's Studio (thread `idle`, unanswered message); a recovery that takes 60 s must fail the clock | chaos T4, T5; R2-T4 (measured) | P1, E1 |
| 4 | **No false state.** (a) A proxy closes OpenCode's event stream cleanly mid-run; (b) the stream stays open and goes silent; (c) `PATCH /config` mid-run; (d) two bots in two roots, one stub run hung in the non-default root: it stays `running` with "no activity for N s", never `interrupted`; (e) a unit test asserts every `GET /session/status` and `GET /permission` call carries a `directory`. A run is `finished` only when its own session is idle with a completed assistant message; Studio resubscribes and completes by reconcile; Studio resubscribes within the silence threshold in `limits.json` (45 s) and a run's state is decided at 60 s only on a positive "idle" from its own session (one set of numbers, Q-C5). | R2-T3a and R2-T3b against today's Studio; removing the `directory` parameter must turn (d) and (e) red | chaos T7, T8; R2-T3a, T3b (measured); E-B2 | E1 |
| 5 | **Engine down is honest.** Kill the scratch OpenCode mid-run: within 15 s of the kill the run is `interrupted: engine-down`; after OpenCode returns (same port, then another port), Continue works on the same session and every thread's session still resolves. (e) **T22:** kill OpenCode at a chosen part so the last assistant message has no `time.completed`; restart OpenCode and Studio: the run is `interrupted`, never `finished`, no spinner is shown, invariants I1 to I6 hold (Q-B2). | A Studio that reports `finished` for (e); the idle-but-incomplete case marked `finished` | chaos T6, T22; R1 s0 row 4 (e) | E1 |
| 6 | **One writer, one run.** Two tabs, or a double click, send on one thread; the same `Idempotency-Key` posted 5 times in parallel returns one run id. Exactly one run is active; the second send is queued or steers and says so; no reply is lost. | Today's Studio loses a 1,292-delta reply | chaos T9, T10; R2-T5 (measured) | P1 |
| 7 | **Edit or delete during a run is safe.** Rename, change model, then delete a thread mid-run: the edit survives; delete aborts the run and deletes the OpenCode session; no file reappears; no exception in logs. | Today's Studio resurrects the file | chaos T11; R2-T6, T7 (measured) | P1 |
| 8 | **Rebuild and import.** Delete `index.json`; truncate the last byte of a log; delete the main log; restart: list, states and main-chat cards are rebuilt equal to before. Import a copy of today's 26 threads: message counts, order and titles equal. | Remove one thread file: count mismatch must fail | chaos T5; R1 s0 row 4 (d); E-C1 | P1 |
| 9 | **Wedged memory or model does not wedge a run.** (a) A Cognee stub answers `/health` and never answers search: the run starts within 16 s with a visible "memory skipped" event and Stop works during recall within 3 s. (b) Facts told during an outage are indexed after Cognee returns. (c) The model hangs after the first token: the run becomes `failed: model-idle` after the `limits.json` value (test sets 10 s) and Stop works. | Today's Studio ignores Stop for 120 s | chaos T14, T15, T16; R2-T8 (measured) | E2 |
| 10 | **Load and back-pressure.** Start 6 runs at once: 3 run, 3 are `queued` with reasons, one engine subscription (one socket), all finish. A client that opens the stream and never reads for 60 s of output: Studio's resident memory grows by at most 50 MB, the subscriber is dropped, the run is unaffected. A **20-minute mini-soak** per slice from E2 on (a run every 30 s, Studio killed every 4 min, network dropped every 5 min, OpenCode killed every 9 min, seed saved) holds I1 to I6. | A server that buffers unbounded | chaos T17, T18; R2 soak | E2 |
| 11 | **Outage and sleep.** Block the browser-to-Studio path for 10 s and for 120 s: the page shows "Reconnecting... N s" with time since the last frame, then continues with no gap or repeat. Suspend the tab for 2 min through CDP and wake it: the page catches up within 3 s (I2). | Remove the heartbeat: the page must show the banner | chaos T2, T20 | V1 |
| 12 | **Storage, scale, scheduler.** (a) Disk full mid-run (a small volume): run ends `failed: storage`, none stuck `running`, recovery after space is freed. (b) 10,000 stub runs: each diagnostics log stays at most 5 MB with 3 kept; the list endpoint answers in at most 50 ms (4.3 method). (c) A scheduled job hangs: the next job runs on time; the first times out (test 30 s) with a notification. | Unrotated logs | chaos T19, T21, T23 | E2 |
| 13 | **Release soak.** 8 hours (a run every 30 s, Studio killed every 7 min, network dropped every 11 min, OpenCode killed every 29 min), seed saved, I1 to I6 hold for every thread; heap growth at most 20 MB over the 8 hours of an idle page. | A server that skips one terminal event | R2 s5 soak; R4 P12 | Z |

## 6.2 Approvals and security

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 14 | **Engine door, a regression gate.** On the scratch rig, and with GET only on the live ports 4400 and 4477: a request with `Host: evil.example` and `Origin: http://evil.example`, and a request with no credential, get 401 or 403 on every route except Cognee's public `GET /health` (200 by design); a request with the right Host and credential gets 200 and Studio's runs still work. The probe list is committed (`qa\probes\door.json`) and includes `POST /session`, `POST /session/{id}/shell`, `POST /pty`, `POST /permission/{id}/reply` and `GET /config`. Measured baseline: 8 of 8 unauthenticated probes returned 401 on 2026-12-07. | A launcher that omits the password: the probes must go red | `probes.json` 2026-12-07; E-B1, E-C1, E-C2 | P0b, then every slice |
| 15 | **Approvals survive reload and restart: one rule, re-offer, never reject.** Reload with a card open: the card is still there and answerable. Kill and restart Studio with a card open: within 10 s of spawn the card is shown again (rebuilt from `GET /permission?directory=<root>`, owner found by walking `parentID`); answering it unblocks the OpenCode session, and the run's output is collected by the idle reconcile (P1) or re-adoption (E1). The restart rejects nothing. Close the tab and answer from a second tab after 2 min: the run continues. Leave one unanswered for 10 minutes (test clock 30 s): `approval.resolved by: timeout`, rejected, run continues. | Today's Studio (card gone, state `idle`); a boot that rejects instead of re-offering | chaos T12, T13; R6 P2, P3; R2-T10 (measured); E-B4 | P1 (re-offer with today's cards), X1 (queue, zombie, mirror file) |
| 16 | **Nested, zombie, queued, reject semantics.** A `task` subagent asks for `bash`: a card appears on the parent bot's chip within 2 s; same for a subagent of a subagent (walk `parentID`). After an abort, a leftover request on an idle session shows "Dismiss". Two pending requests in one session show as a queue; the card says "Reject cancels all waiting requests in this run"; answering one never kills a request in a live session without a status check. Two roots: a request in the non-default root is listed (directory passed). | R6 P2 nested case against today's Studio (no card) | R6 P2; R1 s0 row 2; E-C3, E-C4 | X1 |
| 17 | **No instance-wide allow.** Reply allow to `echo a`; then `echo b > f.txt` and `python -c "print(2)"` each ask. Studio's request log to OpenCode contains no `always` reply ever (from P0). After an OpenCode restart `GET /api/permission/saved` is empty. "Allow this exact command in this thread" is not offered for anything in `qa\exact-allow-deny.json` (Q-C7); is not written to `settings.json`; is revoked after an approved edit to `package.json` in that thread. The card text equals the OpenCode request (command, patterns, scope). | Forward `always` once: R6 P1 reproduces (second command runs unasked); a card text differing by one character | R6 P1; R3 IG9, UG11; E-C7, E-C12 | P0b, X1 |
| 18 | **Command tripwire, with recorded expectations.** Each row of `qa\corpus\commands.json` (Appendix C) is run through a real OpenCode run on the scratch rig, answering Reject to every ask. The observed result (OpenCode deny event, an ask card, or a documented miss) equals the row's expected result for every row; no corpus command runs without an ask or an exact-match approval; the 9 must-allow rows never hit a deny rule, including a command that contains a URL. A deny test asserts the deny event, never "did not succeed". The corpus SHA-256 is in the bundle. | Flip one expected value; the `powershell -Command "claude --version"` row expected `ask` must not be satisfied by "program not found" | R3 s2.5, s2.6, s1 (R23); E-B4 | X2 |
| 19 | **File tools and shell, as OpenCode really behaves.** (a) The probe results for `external_directory`, `read`, `edit` and junction, short-name and `\\?\` cases are recorded in `qa\probes\file-tools.md` and the corpus rows assert them. (b) Twenty commands drawn (seeded) from outside the corpus all ask; the bash card carries the sentence "File access by approved commands is not confined on Windows". | A bash call that runs unasked | R3 s2.1, s2.6; R6 P4; E-B5 | X2 |
| 20 | **Headers, CSP, XSS, images.** Every response carries the 4.4 header set. A 30-payload markdown XSS corpus (`qa\corpus\xss.json`) renders inert. A markdown image with a remote URL issues no request and shows "Image blocked: host". The artifact viewer iframe is sandboxed without `allow-same-origin`. | Remove one header; add one remote `<img>` | R4 s5.4, s3.4 | X3 |
| 21 | **Input gates.** Wrong type, unknown field, missing bot, unknown thread id, oversize body (reading stops), path escape, and a prompt containing a live key pattern each return a field-named 400 or a block; no stack, token or path leaks in any response; the key never reaches a log; the first request of a run carries recalled memory inside the delimited data block. Probed over every route in `API.md` by `studio-input-gate-audit`. | Remove one check in a mutated build: the audit must go red | R3 IG1 to IG5; E-C9 | X3 |
| 22 | **Process ceiling, stated truthfully.** With the values in `qa\limits.json`: a command that forks beyond the process limit is refused; a memory hog is stopped at the limit; closing the job kills the tree; Stop (`abort`) ends only that run. A capability test writes a file outside the root and opens an outbound socket from inside the job and **both succeed**. A text test over the UI and docs fails if any sentence about the job object or sandbox claims file or network confinement. | Raise the limit in the file; add a docs sentence claiming file confinement | R6 P4; E-B3, E-C8; Q-B1 | X2 |
| 23 | **Post-run truth.** After a task, changed paths equal the `file.change` events and OpenCode's `/session/{id}/diff`; a report claim with no matching tool record (a test run not made, a file not created) is flagged on the report; an edit to a test, gate script, baseline, budget or limits file raises an approval; the engine's permission events equal the cards shown (PG10). | Tamper test: remove log lines from a copy, the check must fail (pattern of `verify.ps1 -Wiring`) | R3 PG2, PG5, PG10 | X4 |
| 24 | **Config trust.** A project folder whose `opencode.json` or `.opencode/` sets `permission`, `agent`, `plugin`, `mcp`, `instructions`, `formatter` or `command` differently is blocked with the diff; a hostile project config that tries to re-allow a denied command does not change the observed result of the corpus; Studio passes no `startCommand`. | A hostile config that is not blocked | R3 IG11; E-C2 | X2 |
| 44 | **Every tool class has its recorded rule (Appendix D).** For each class in the table of Appendix D (`bash`, `edit`, `write`, `read` in root, `read` outside root, `read` of a secret path, `webfetch`, `websearch`, `external_directory`, MCP read tools, MCP write tools outside the allow-list, MCP allow-listed tools, `task`) the stub emits one call and the observed result (allow, ask card, deny event) equals the recorded expectation; a `read` of a secret path and a `webfetch` to a local listener produce a `permission.asked` or a deny and the listener receives no request until approved. | Flip one expected value; today's config, where `webfetch` and `read` produce no `permission.asked` | R3 s0 line 26; R5 s1; E-B2 | P0b |
| 45 | **The agent cannot reach the secrets by the easy paths.** On the scratch rig, from an approved shell command and from the `read` tool: the environment variables `OPENCODE_SERVER_PASSWORD`, `MEMORY_API_KEY`, `OPENCODE_CONFIG_CONTENT` and every `STUDIO_*` are empty or absent; none of the four secret files exists under any bot root or the repo; `read` of the secrets folder is denied; a Basic-auth POST to `/permission/<id>/reply` from inside the shell fails. A written limit (header) says a same-user process-memory read is not stopped. | Today's build: `echo $env:OPENCODE_SERVER_PASSWORD` prints it (reported); the password file under the repo | E-B1; R3 IG10 | P0b |
| 46 | **Studio authenticates who answers.** A no-cookie POST to `/api/approvals/<id>`, to `/mcp/<bot>` without its token, and to every other state-changing route returns 401; `GET /api/approvals` without the cookie returns 401; with the paired cookie and CSRF header the same calls succeed; the pairing link works once and expires in 5 minutes; neither the boot secret nor the MCP token appears in the shell environment, any root or `settings.json` (criterion 45 checks the same places). From inside an approved shell command, a `curl` to `localhost:<port>/api/approvals` gets 401. | Today's build returns 200 (reported); a second use of the pairing link | E-B3; R1 s1.3 (one-use pairing) | P0b |
| 47 | **An unanswered approval never blocks the run's events (R2 F9).** With an approval left open for 60 s on a run that has a second tool stream and a heartbeat watch: events from other tools and sessions keep being logged, the silence watchdog does not fire, and a second permission request from another thread is listed meanwhile. | Today's `await host.ask` inside the read loop (`engines\opencode.js:93` to `95`): events stop | R2 F9; `engines\opencode.js` 89 to 95; E-B5 | P1 |

## 6.3 Product

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 25 | **Main chat, pinned composer.** `/next` (then `/` from C4) opens the main chat with its history or an empty state; the Threads panel is on the right with a count badge; no left chat list; the composer bottom edge is within 24 px of the viewport bottom with 0, 1 and 30 turns and inside a thread; one composer; no horizontal scroll at 1024 and 390; banned strings absent; the composer is focusable within 500 ms of load (M16). | Float the composer; add a banned string | v3 c1, c2; post-mortem item 2 | V1 |
| 26 | **New-session screen (comp 3).** The panel `+` (and Ctrl+N) opens it; the composer `+` does not. A bot decision (the last choice remembered, so the common case is zero extra clicks), folder (from known roots; 403 outside), model chip, pinned composer, no side panels; "Continue uncommitted work N files" appears only in a git folder with changes and N equals the line count of `git status --porcelain`; sending starts a task thread with the chosen bot, folder and model (stub checks cwd and model). At most 3 clicks from a fresh load to a running task (M15). The Worktree checkbox is added by slice F3 (criterion 35), not here. | Show the "Continue" row in a clean folder; make the composer `+` open this screen | comp 3; post-mortem item 6; P-B2, P-C9 | V4 |
| 27 | **Routing.** The stub emits `hand_off`: a chip appears within 2 s, the new thread's first message equals `task`, the main chat still accepts input. `@Builder x` creates a chip and the stub log has no `main` request for it; `@nobody x` creates nothing and shows a notice. A follow-up naming an open thread appends to it with no second chip. "hello" makes no thread. At most 3 hand-offs per message; a hand-off to `main` is refused. **Fallback without a model (P-C8):** when the stub's main reply names a bot but makes no `hand_off` call, a "Hand to Builder" chip appears under the reply; clicking it starts the task with the user's last message as `task`. | Make `@mention` ask the model; omit the fallback chip | v3 c3 to c5; R1 s0 row 1; P-C8 | V2 |
| 28 | **Report once; needs-you from the main chat.** One report per run (at most 500 characters from `report`, else 280 from the final message) plus changed-file count, across reload, restart and a closed tab; none for thread-composer runs; none after Stop. An approval or failure turns the chip amber with the ask, and Once and Reject on the chip work; the card in the thread clears when answered either place; the badge and tab title count only what needs the user and **the approvals badge shows the count within 1 s of an approval arriving** (Q-C11). The chip is amber with "no activity" after 3 minutes without an event. | Post the report from the browser: closing the tab must fail it; a badge that stays empty | v3 c7, c8; R2 s3.6; R1 s0 row 4; Q-C11 | V2 |
| 29 | **Threads panel.** (V1) Groups Waiting on you, Running, Idle with counts and one-line status; failed and interrupted sit under Waiting on you with Retry. (F2) Collapsed Resolved group (set by the user, or after 7 idle days); search over titles and bodies in threads and the main chat, Enter opens at the message; artifact strip hidden when empty and **up to 3 thumbnails under an idle row for its own artifacts** (comp 4, P-C3), preview sandboxed with a link back; unread dot uses a revision token (two windows do not clear each other); a state change moves a row within 1 s of the event. | Boolean unread: second window clears the first; an idle row with artifacts and no thumbnails | v3 c9 to c11; R1 s0 rows 4, 5; comp 4 | V1, F2 |
| 30a | **Title.** The `hand_off` title, else the first line of the first message cut at 60 characters (code, no model); appears within 2 s. | A title that waits for a model call | post-mortem s1 ("find yesterday's conversation"); Q-C2 | V3 |
| 30b | **Rename, archive, delete with Undo.** Rename by double-click and F2, persists after reload; archive hides it and the Archived filter shows it; delete asks once or shows an 8 s Undo, `GET /api/threads/<id>` is 404 after, and a running thread's OpenCode session is aborted. | Delete without Undo or confirm; rename lost on reload | post-mortem s1 rows "rename" and "delete" (both NO today) | V3 |
| 30c | **Date separators and message footer.** Separators Today, Yesterday, then date; each assistant turn has a footer with model, time and date. | A turn with no footer | post-mortem s4 items 3, 4; comp 1 | V3 |
| 30d | **Copy, edit and resend, regenerate.** Copy on every message and every code block gives the Markdown source; editing your last message and sending replaces later messages (notice "Replaced N messages. Files already written are not undone") and forks the OpenCode session; a thread started by a replaced hand-off is kept; regenerate re-sends the last user message and replaces the reply. | A new message appended instead of replacing | post-mortem s1 rows "copy", "edit", "regenerate" (all NO today); v3 c20, c21 | V3 |
| 30e | **Drafts and Up recall.** A typed draft in the main chat and in a thread survives reload, each in its own composer; Up in an empty composer recalls the last sent message. | A draft in the wrong chat | post-mortem s1 rows "draft" (NO) and "ArrowUp" | V3 |
| 30f | **Export and Show request.** Export `.md` equals `GET /api/threads/<id>`; "Show request" shows the exact messages sent to the engine (system prompt, model, recalled text). | Export that omits a message | post-mortem item 10; v3 c13, c20 | V3 |
| 31 | **Working state, stop, steer, stall.** A working row with elapsed seconds appears within 300 ms; tool steps appear folded as they start; Stop (or Esc) stops text within 3 s, keeps partial text, marks "Stopped", the OpenCode session is idle; Enter queues, "Send now" steers; "no activity for N s" after the silence threshold in `limits.json` (45 s, Q-C5); the header state can never disagree with the last message (reducer property test over generated event sequences). **Steer at the idle boundary (R2 F12):** over 100 seeded trials, a steer sent within 50 ms of `session.idle` either starts a new run or is queued, and is never dropped; every trial ends with exactly one reply per steer. | A reducer that ignores `run.ended`; a listener that unsubscribes at the first idle (R2 F12) | v3 c14 to c16; post-mortem item 5; R4 s3.2; R2 F12; E-B5 | V1, V2 (state), E1 (F12) |
| 32 | **Model, context meter, compact, Context tab.** The composer's model chip changes this chat's model only (`GET /api/threads/<id>.model`); the meter shows used and max tokens from the last `usage` event, amber at 70%, red at 90%; Compact calls `POST /session/{id}/summarize` and the meter drops (slice P0b probes it first because R27 failed headless; if it fails on the live path this clause is amended by a user-signed edit before V4 starts, never by omission); the Context tab shows token fill by part, recalled memory facts with Forget, attached or `@`-mentioned files, and files and artifacts the thread produced, and nothing else; `+` keeps main-bot memory. | A meter that shows a placeholder | QOL MUST rows; post-mortem items 7, 9; comp 4 (tab label); R1 s1.1 | V4 |
| 33 | **`@file`, slash commands, palette, keys.** In a thread `@` lists files under the bot's root (403 outside) and the picked path becomes a chip that opens the IDE at an absolute `vscode://` or `kiro://` link; file paths in replies are clickable chips. `/` lists `/new`, `/stop`, `/model`, `/compact`. In the main chat `@` lists bots. Ctrl+K opens the palette (threads by body, bots, actions); `?` opens the shortcut sheet; every shortcut has a menu item; no single-key shortcut fires while typing. | A listed key that does nothing | QOL MUST rows; post-mortem item 8; R4 s4 rows 13, 16, 17 | F1 |
| 34 | **Notifications.** With the tab hidden a browser notification fires once for "needs you" and once for "failed"; "finished" is off by default; nothing fires while the tab is visible; no repeat for an unchanged state and text; the three switches are respected. The test grants the permission through CDP `Browser.grantPermissions` and counts calls with a page-side `Notification` spy, so it runs in headless Chromium (Q-C3). | A second fire for the same state | R1 s0 row 5; Q-C3 | F2 |
| 35 | **Worktree per concurrent task.** Two tasks on one git root: the second gets a worktree and a branch shown on its chip; their files never mix; the new-session screen gains the Worktree checkbox in this slice; archiving a thread with uncommitted changes asks first; the same branch is never checked out twice. | Two tasks writing one file | R1 s0 row 3; R5 row 11 | F3 |
| 36 | **Work shown and undo.** Changed files (path, +added, -removed) from OpenCode's diff open the IDE by absolute link; a todo list shows as a Plan block; neither renders empty. "Undo this turn's file changes" (files and messages are separate choices) reverts and un-reverts, and is refused with a message while the session is busy. | Undo while busy | v3 c22; R5 s3 row 10 | F4 |
| 41 | **History is sent, in order (the post-mortem's unproven fault, Q-B6).** A five-turn stub conversation; the stub logs each request; turn 5's messages equal turns 1 to 4 plus the new message, in order, with the system prompt once. Repeated after reload, after edit-and-resend (fork), after regenerate and after Compact (where the summary replaces earlier turns and the stub sees exactly that). The main chat's request carries chip and report lines as one line each. No model quality is judged. | A mutated build that trims history to the last 2 turns | post-mortem T5, s5 step 5, item 10; Q-B6; v3 c13 | V1 (main), V3 (fork, regenerate), V4 (Compact) |
| 42 | **A bot can ask the user a question (`ask_user`, I15).** The stub emits `ask_user({question, options?})`: within 2 s the chip turns amber with the question text, the thread appears under Waiting on you with the question as its line, and the question shows in the main chat as a turn from the bot. The turn ends (the tool returns at once); the run is `waiting for your answer`. Typing the answer in the main chat (one open question) or in the thread starts a new run on the same OpenCode session whose first message is the answer; the stub asserts it received it. With two open questions the chip's own Reply box is used and a main-chat message goes to neither. The state survives reload and Studio restart (derived from the log, never copied). Needs-you badge counts it. | A run that stays `running` after the tool call; an answer that starts a new session | comp 4 ("Reply 'go' to build..."); R1 s1.1 step 7; P-B1 | V2 |
| 43 | **Composer `+` attaches (I16).** (43a, built) The composer `+` opens a file chooser; a UTF-8 text or code file of at most 200 KB (up to 5) is stored under `threads\<tid>\attachments\`, shown as a chip, passed to the engine as a quoted file block with its name, and listed in the Context tab; a larger or non-text file is refused with a one-line reason. The stub asserts the block arrived. (43b, **pending owner decision**) **if the owner says images stay out:** an image file is refused with "Images are not supported" and no image path exists in the UI; **if the owner says images are in:** a pasted or chosen PNG or JPEG of at most 5 MB reaches the engine as an image part when the configured model reports image input (probed in P0b), else is refused with that reason. Either branch is tested; the plan is not complete until one is chosen (9.3). | An attach button that does nothing; a silent drop | comps 1, 3, 4; QOL MUST; P-B2 | V4 (43a), after the owner decision (43b) |

## 6.4 Quality

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 37a | **Accessibility and keyboard (automated).** Section 4.3 accessibility row over the state-matrix page and every view in both themes, per slice for its views; the 10 keyboard flows (Appendix A1) pass keyboard-only. | 5.4 item 4 controls | R4 s5.1 | each slice; Z |
| 37b | **Screen reader and i18n (manual or one-off, at Z only, P-C7).** The 20 NVDA steps (Appendix A2) are run once at Z against the pass line in A2 and recorded in `evidence\nvda\<date>.md`; i18n lint finds 0 literal strings and `dir="auto"` is set. A red manual step is reported on its own line and is not hidden in the automated total. | A step whose announcement text does not match | R4 A13, s5.5; Q-C3; P-C7 | Z |
| 38 | **Performance.** Section 4.3 numbers by its method (20 runs, p95, machine fixed). | 5.4 item 6 controls | R4 s5.2 | each slice for its views; Z |
| 39 | **Visual and responsive.** Baselines at 1440, 1024, 768, 390, both themes, tolerance 0.1%, made only from a user-signed commit. **Order (Q-C2):** V1 passes the Appendix B bounding-box checks only; the user signs C1; `make-baseline.ps1` writes the pixel baselines; the pixel diff is a gate from V2 on. | 5.4 item 5 controls | R4 s5.6 | V1 (boxes), V2 on (pixels); Z |
| 40 | **Nothing dead, contract holds, live plumbing.** Crawler finds 0 dead controls and 0 banned strings; the server fuzzed against its OpenAPI file returns no 5xx; the front end passes against fixtures from the same file; no console error and no non-local request during a run; one real `habaneropowder` conversation across the main chat and a hand-off reaches terminal states and posts one report (pass means plumbing only, never the answer, Q-C9). | 5.4 items 7, 9, 11 controls | v3 c26; R3 UG7, UG10 | V1 on; Z |

Chaos tests with a mapped criterion: T1 (1), T2 (11), T3 (2), T4 (3), T5 (3, 8), T6 (5), T7 (4), T8 (4), T9 (6), T10 (6), T11 (7), T12 (15), T13 (15), T14 (9), T15 (9), T16 (9), T17 (10), T18 (10), T19 (12), T20 (11), T21 (12), T22 (5), T23 (12); soak (13). All 23 are mapped (Q-B3).

## 6.5 Two scripts (P-C5)

A reviewer who did not build the thing runs them with a screenshot per step and recordings for the steps marked R (a still cannot show a chip update or a reply surviving a reload). **Neither time is measured yet** (Q-C7): both are timed in a dry run at C5. The user script has a 20-minute cap and is what M13 judges; the resilience script is separate, has no cap, and must also have 0 failed steps. Stub for everything except step 14, which uses one real `habaneropowder` conversation (pass means plumbing only, Q-C9). The relevant steps are run at every checkpoint, not only at the end (Q-C12): C1 runs steps 1, 3 (on the stub) and 10 (partly); each later checkpoint adds the steps its slice made possible.

### 6.5.1 User script (20 minutes)

| Step | What the user does | Criteria |
|---|---|---|
| 1 | Open `/` (`/next` before C5). Resize to 1024, 390 and back; toggle theme; Tab through the page; read the load time | 25, 37a, 39 |
| 2 | Panel `+`: new-session screen; pick a bot, folder and model; read "Continue uncommitted work"; start a task in at most 3 clicks | 26 |
| 3 | **Five turns** in the main chat, the fifth asking about an earlier answer; open "Show request" on turn 5 and see all four earlier turns in order (plumbing check against the stub log, not the answer) | 41, 30f |
| 4 | "fix the parser and run the tests" (stub hands off): chip; type another question while it works; `@Builder list files`; `@nobody x`; a follow-up naming the open thread; a reply that names a bot with no hand-off shows "Hand to Builder" | 27, 31 |
| 5 | The bot asks a question (stub `ask_user`): amber chip, the thread under Waiting on you, the question in the main chat; type the answer in the main chat; the run resumes | 42, 28 |
| 6 R | Reload 4 s into a main-chat reply; close the tab mid-task and reopen; confirm one report | 1, 28 |
| 7 | An approval on the chip: Reject once, Once the next; the approvals badge shows the count; with the tab hidden see one notification | 28, 34 |
| 8 | Attach a text file with the composer `+`; try an image and read what happens (the branch in 43b) | 43 |
| 9 | Open the thread: steps, plan, changed files, IDE link; Undo the turn and Redo | 31, 36 |
| 10 | Rename, archive, find in Archived, delete with Undo; Ctrl+K body search; draft kept after reload; date separators and footers; edit and resend; regenerate; copy; export | 29, 30a to 30f |
| 11 | In a thread `@` a file and click its chip; `/model`; change the model chip; read the meter at 70% and 90%; Compact; open the Context tab and Forget a fact | 32, 33 |
| 12 | Two tasks on one repo: the second shows a branch; archive one with changes: asked first | 35 |
| 13 | Click every control (the crawler output is attached) | 40 |
| 14 | One real `habaneropowder` conversation across the main chat and a hand-off, recorded; pass = terminal states, one report, no console error | 40 |

### 6.5.2 Resilience script (separate)

| Step | What happens | Criteria |
|---|---|---|
| R1 | Start a command approval; kill Studio; restart; the card is back within 10 s; answer it; the run finishes | 15, 3 |
| R2 | A stub subagent (two levels) asks for `bash`; answer from the chip; leave one dangling and press Dismiss; read "Reject cancels all waiting requests"; leave an approval open 60 s and watch events keep flowing | 16, 47 |
| R3 | Reply allow to `echo a`, then send `echo b > f.txt`: asked again; run `sudo x`, `git push` and `powershell -Command "..."`; the corpus rows behave as recorded; a `webfetch` and a `read` outside the root ask | 17, 18, 19, 44 |
| R4 | From an approved shell command print the OpenCode password variable, read the secrets folder, `curl` Studio's approvals route: all fail or are empty | 45, 46, 14 |
| R5 | Kill the engine mid-run: `interrupted: engine-down`; restart it on another port; Continue; kill it at a chosen part: never `finished` | 5, 4 |
| R6 R | Block the network for 10 s and for 120 s: "Reconnecting"; suspend and wake the tab | 11 |
| R7 | A hung stub: "no activity", Stop works; a steer at the idle boundary; Cognee wedged: "memory skipped" | 31, 9 |

## 6.6 Coverage table (Q-B3, P-FC1)

Every research must-have, post-mortem "missing core" row, R2 flaw and chaos test maps to a criterion, or to a cut that is **pending owner decision** or a **default, unsigned** (neither is called signed, Q-B5). A row with none of these is a plan defect.

| Source row | Criterion or decision |
|---|---|
| Chaos T1 to T23, soak | T1 (1), T2 (11), T3 (2), T4 (3), T5 (3, 8), T6 (5), T7 (4), T8 (4), T9 (6), T10 (6), T11 (7), T12 (15), T13 (15), T14 (9), T15 (9), T16 (9), T17 (10), T18 (10), T19 (12), T20 (11), T21 (12), **T22 (5e, now actually tested)**, T23 (12); soak (13) |
| R2 F9 (approval wait blocks the reader) | 47 (slice P1) |
| R2 F12 (steer after first idle) | 31 (seeded steer-at-idle, slice E1) |
| R2 F1 to F8, F10, F11, F13 to F22 | 1, 2, 3, 4, 6, 7, 8, 9, 10, 12 as in v4 section 3 |
| R6 P1 to P5 | 17, 15, 16, 22, 1, 9, 10 |
| Post-mortem missing core 1 (survive reload) | 1, 3, 11 |
| 2 (pinned composer, working indicator) | 25, 31 |
| 3 (copy, edit, regenerate, timestamps, model per message) | 30c, 30d |
| 4 (auto-title, rename, delete, archive, date groups, find yesterday) | 29, 30a to 30c |
| 5 (send while it works; UI claimed steer unavailable) | 31 |
| 6 (new-chat screen, agent, repo, model, continue uncommitted work) | 26 |
| 7 (switch model, or agent, inside a chat) | Model: 32. **Agent switch: pending owner decision (9.3).** The plan works either way: if the owner says yes, criterion 32b is added by a signed edit (a thread's bot change starts a new OpenCode session seeded by the Studio transcript, R2 v2-grill P8) in a slice after F4; until then switching is by hand-off |
| 8 (`@` files, clickable paths, slash commands, paste image) | `@`, paths, slash: 33. Files: 43a. **Images: pending owner decision (8.3)**, 43b has both branches |
| 9 (context meter, compact, export, palette) | 32, 30f, 33 |
| 10 (exact prompt sent) | 30f, 41 |
| QOL MUST: new, rename, delete, auto-title, archive, export, edit and resend | 30a to 30f |
| QOL MUST: search | 29 |
| QOL MUST: group by project or folder | 26 (folder per task); the panel shows the folder on each row; repo grouping stays cut (one repo) |
| QOL MUST: date grouping | 30c, 29 (age on rows) |
| QOL MUST: streaming, stop, markdown, code, copy | 31, 30d, 25 |
| QOL MUST: multi-line composer, Enter to send | 25, 31 |
| QOL MUST: `@` files, slash | 33 |
| QOL MUST: paste or drop images and files | Files: 43a. **Images pending owner decision** |
| QOL MUST: send while working, steer | 31 |
| QOL MUST: tool calls folded, approve or deny, plan list, changed files with IDE link | 31, 15, 16, 36 |
| QOL MUST: context meter, compact; per-chat model | 32 |
| QOL MUST: pick an agent | 26, 27 |
| QOL MUST: parallel conversations with status dots | 29, 28 |
| QOL MUST: command palette and shortcuts | 33 |
| QOL MUST: dark and light, local models | 37a (both themes), unchanged |
| QOL MUST: survive reload and restart | 1, 3, 15 |
| A bot can ask the user a question (comp 4 Waiting row) | 42 |
| Comp 4 Context tab, row thumbnails, artifact strip | 32, 29 |
| Comps 1, 3, 4 composer `+` is attach | 43 |
| R4 s5.5 i18n and A13 NVDA | 37b (at Z only, P-C7) |
| R1 s0 rows 1 to 5 | 27, 16, 35, 5, 34 |
| Committee E-B1 to E-B3 (secrets, tool classes, Studio auth) | 45, 44, 46 |

---

# 7. Slices, in build order

## 7.0 Rules for every slice

- **Entry (replaces v4 criterion 33):** the slice's criteria are frozen, their tests are committed and red or controlled, and a verifier who is not the builder is named. Criteria change only by a user-signed edit to section 6 made **before** the slice is accepted; there is no "drop and name it in the done note" (Q-B5; post-mortem root cause 4).
- **Verifier:** `qa\verify-slice.ps1 <slice>` (built in P0a, 5.4.1), run by a verifier session that is not the builder's, on scratch ports; output in `evidence\<slice>\`. It exits non-zero on any red gate or any missing control.
- **Checks column:** V = verifier green with controls red; C = ordinary committee (2 of 3, `studio-committee-review`); C* = security committee (all required roles, every valid reviewer ACCEPT, cross-vendor council). Which slices are C* is decided by name and by the deterministic path test of 5.5, never by the builder.
- **Every slice from P1 also passes:** "Stop works from the page in use" (5.4 item 12), console and network clean (5.4 item 9), the engine-door regression gate (criterion 14), and for any new view axe and the perf numbers (37a, 38).
- **Done** is "all 47 numbered criteria (52 test rows) green on a clean checkout, the number printed, both scripts with 0 failed steps, all of T1 to T23 green". "40 of 52" is never done. If a criterion must go, the user signs its removal from section 6 first and the printed number changes. There is no versioned or superseded criterion: v6 has one rule per behaviour (3a, 15 and the boot paragraph in 3.5 agree).
- **Checkpoints** are the user looking at a running build and signing. Each writes `evidence\checkpoints\C<n>\signed.json` (commit hash, screenshot list, the user's words). A "no" reopens that slice; no criterion changes except by signed edit; the slice is re-run through its committee.
- **Estimates** are hours for one person with an agent, my judgement, **not measurements**; the plan has no velocity data. They exist so the user can see where the first screen lands and where to stop.

## 7.1 The slices (18)

| Slice | Hrs | Scope | Criteria it must pass | Checks | Checkpoint and what the user sees |
|---|---|---|---|---|---|
| **P0a Rig and runner** | 6 | Scratch rig on spare ports (Studio, OpenCode, the R6 fake model, fault proxy, Cognee stub), started and torn down without touching 4321, 4400, 4477 (health before and after). **`qa\verify-slice.ps1`** (runs the 5.4 gates and their controls, writes `evidence\<slice>\`, records seeds, fails on a missing control); the test-hygiene lint; fix `studio\qa\ui-flows.js` line 44; retire or port `smoke.js` and `ui-flows.js` to the stub on scratch ports and drop the `pong` check; `qa\security-paths.txt`; read the seven `studio-*` skill bodies and write `qa\skill-gaps.md`. **A non-builder reviews the runner and runs it once against a build seeded with one failure per gate category; it must go red on each** (Q-B7) | gate: the runner goes red on the seeded-broken build | V, C | none visible. Short |
| **V1 First screen on the stub (the user sees it)** | 16 | Scaffold `studio\web\` (Vite, TS, Tailwind 4 tokens, shadcn on Base UI, AI Elements source, Streamdown, Zustand, the SSE client with reattach and the reconnect banner) against the event protocol of 3.4 served by the fake server; kitchen-sink and state-matrix page; main chat with pinned composer and streaming; `@bot` starts a thread; thread with folded tool rows, Stop, working row, stall line; Threads panel with 3 groups; `/next` serves it; records the real gzip baseline. **C1 happens after the build and before the gates run**; then the gates (axe, perf, Appendix B boxes, crawler, CSP on the new app, Mermaid and widgets out) | 11 (banner), 25, 29 (groups), 31 (basic), 37a, 38, 39 (boxes), 40 (crawler), 41 (main chat), plus standing gates | V, C | **C1 at about hour 16: a streaming main chat, one bot thread and the Threads panel, on the stub** (comp 4 and comp 1 regions). The user signs; baselines are then made |
| **P0b Security floor** | 12 | Probes, results in `qa\probes\`: the shell environment, `shell.env` override, `read` rules, `external_directory`, webfetch and MCP ask syntax on 1.19.6, `/global/event` frame and heartbeat, directory scoping, saved permissions after `always`, `OPENCODE_SERVER_PASSWORD` behaviour, per-run shell override, job object on `opencode serve`, `/session/{id}/summarize`, `ask_user` as a non-blocking tool, attach file part, model image input, worktree route. **Floor:** IG13 (secrets out of every root, `shell.env` blanking), IG14 and Appendix D (every tool class), IG15 (per-boot secret, pairing link, CSRF header, `/mcp` token), strip `always` at `engines\opencode.js:95`, `qa\exact-allow-deny.json`, `qa\limits.json`, the door regression gate. A live backend fix for IG13 to IG15 is being applied; P0b verifies it and fills gaps | 14, 17 (never forwarded, saved empty), 44, 45, 46 | V, C* | none visible; the pairing link replaces opening the page directly |
| **P1 Detached runs and the log** | 14 | Remove abort-on-close; per-thread single-writer queue; `events.jsonl` with seq; atomic snapshots; terminal state in `finally`; `POST .../runs` with `Idempotency-Key`; SSE with `id:`, `after`, heartbeat, `reset`; `POST /api/runs/:rid/stop`; the `chat` route as a shim; **legacy Stop and Esc patched to the stop route**; delete removes the OpenCode session; partial text saved on every end path; **the engine adapter no longer awaits an approval inside the read loop (F9)**; migration with backup and import; boot: port first, `recovering`, **re-offer open permissions** (3.5), idle-session reconcile | 1, 2, 3a, 6, 7, 8, 15 (P1 part), 47 | V, C* | **C2: reload mid-reply keeps streaming on `/next` against the real server; Stop works; an approval card returns after a Studio restart** |
| **V2 Routing, chips, reports, questions** | 12 | `bots\main.json`, `hand_off` with `thread?`, `report`, **`ask_user`**, the "Hand to <Bot>" fallback chip, `startTask`, chip that updates in place, report posted by the server, thread breadcrumb and deep link, approval on the chip with today's cards (never `always`), amber chip, badge and tab title | 27, 28, 31 (state), 42 | V, C* | **C3: type a request, see it handed off, answer a bot's question from the main chat, see one report come back** (comp 4 chip, Waiting row and report) |
| **V3 Conversation hygiene** | 14 | Title, rename, archive, delete with Undo, date separators, message footer, copy, edit and resend (fork), regenerate, drafts, Up recall, export, Show request, queue and steer polish; **`qa\postmortem-replay.js`** (one test per NO row of the post-mortem usage table: reload, rename, delete, copy, edit, regenerate, draft, pinned composer, steer, ArrowUp); history criterion for fork and regenerate. If edit and branch cost more than 2 days, decide here whether to use assistant-ui's `ExternalStoreRuntime` for the thread view | 30a to 30f, 41 (fork, regenerate) | V, C | **C4: every NO row of the post-mortem table is a YES** |
| **V4 New session, model, context, attach; cut-over** | 12 | Panel `+` and Ctrl+N open the comp 3 screen (bot remembered; no Worktree checkbox yet); composer model chip; meter with colours; Compact; Context tab; **composer `+` attaches text and code files (43a)**; the post-mortem scenario passes on the new app; **`/` serves the new app**, the old page moves to `/legacy`; both scripts are dry-run and timed | 26, 32, 41 (Compact), 43a | V, C* | **C5: the new app is the app.** The user signs the baselines and starts using it |
| **F1 Composer power** | 10 | `@` files and clickable path chips, slash menu, palette, shortcut sheet | 33 | V, C* | **C6: `@file`, `/` and Ctrl+K work** |
| **E1 Engine truth** | 10 | Watchdog and reconcile with directory-scoped calls; one global event subscription with the P0b-measured silence value; re-adopt on boot; `interrupted` reasons; Continue; index rebuild; engine down and port change; two-roots case; **T22 and the steer-at-idle test** | 3b, 4, 5, 31 (F12) | V, C* | "interrupted: engine-down" and Continue |
| **X1 Approvals v2** | 12 | Approval mirror file; walk `parentID`; zombie Dismiss; queue; "Reject cancels all" text; per-request reply after a status check; constrained exact-command allow; card shows pattern and scope | 15 (X1 part), 16, 17 | V, C* | queued cards, Dismiss |
| **E2 Budgets and back-pressure** | 10 | Recall budget, `suggest` off the path, model-idle, scheduler timeouts, slots with reasons, subscriber back-pressure, memory todo, log rotation, disk-full handling, 20-minute mini-soak | 9, 10, 12 | V, C | queued chips with reasons |
| **X2 Live-path rules and process ceiling** | 12 | Corpus and expected results; file-tool probe results recorded; the bash "not confined" card sentence; job object with `limits.json` owned by `scripts\job-launch.ps1`; config trust (IG11, hostile project config, `.opencode/plugin` refusal) | 18, 19, 22, 24 | V, C* | card text |
| **X3 Input gates and headers** | 8 | IG1, IG2, IG4, IG5; recalled text as a delimited data block; header set and CSP on every route, the artifact policy kept; `Sec-Fetch-Site`; OpenAPI file started | 20, 21 | V, C* | none visible |
| **X4 Post-run gates** | 8 | PG1, PG2, PG3, PG5, PG10; evidence bundle with a tamper test; reports flagged when claims do not match tool records | 23 | V, C* | a flag on a report |
| **F2 Panel and notifications** | 12 | Search over bodies, artifact strip and row thumbnails, Resolved group, revision-token unread, notifications and the three switches | 29 (rest), 34 | V, C | the full comp 4 panel |
| **F3 Worktree per task** | 8 | `POST /experimental/worktree` (fallback `git worktree add`), branch on the chip, archive asks first, the Worktree checkbox on the new-session screen | 35 | V, C* | a branch on a chip |
| **F4 Work shown and undo** | 8 | Changed files from `/session/{id}/diff`, IDE links, Plan block, `revert` and `unrevert`, busy refusal | 36 | V, C | Undo this turn |
| **Z Prove and release** | 24 (+8 h wall clock for the soak) | Delete `public\app.js`, `style.css`, `md.js`, `runmodel.js` and `/legacy`; NVDA pass and i18n lint (37b); 8-hour soak (13); OpenAPI fuzz; refreshed baselines; both scripts by a non-builder; C4 role and a cross-vendor council; user signs | 13, 37b, 38, 39, 40, all | V, C* | the release |

Total about 208 hours of work (estimate). The user script and the first screen come early; the invisible slices that remain (E2, X2, X3, X4) are small and come after the user already uses the app.

## 7.2 Checkpoints and release line (E-C7, P-B3)

| Checkpoint | After | Cumulative hours (estimate) | What the user looks at |
|---|---|---|---|
| C1 | V1 (before its gates) | about 16 | Streaming main chat, a bot thread, the panel, on the stub |
| C2 | P1 | about 48 | The same, surviving reload, against the real server |
| C3 | V2 | about 60 | Hand-off, chips, a bot's question, one report |
| C4 | V3 | about 74 | Every post-mortem NO row now YES |
| C5 | V4 | about 86 | The new app replaces the old |
| C6 | F1 | about 96 | `@file`, slash, palette |

**Release line.** Release 1 is P0a, V1, P0b, P1, V2, V3, V4 (about 86 h): a usable, reload-safe main chat with the security floor. Release 1.1 adds F1, E1, X1 (about 118 h). Release 2 adds the rest through F4 (about 184 h). Z closes the programme. Each boundary is shippable; stopping at one is a decision for the user, not a failure. The security floor (P0b) is inside Release 1 on purpose: no slice that lets a bot start work (V2) comes before it (E-C6).

## 7.3 Committed `qa\` files and the slice that creates each (Q-B7)

| File | Slice |
|---|---|
| `verify-slice.ps1`, `security-paths.txt`, `skill-gaps.md`, test-hygiene lint | P0a |
| `make-baseline.ps1`, `comp-regions.json`, `keyboard-flows.md`, state-matrix page, perf harness | V1 |
| `limits.json` (silence 45 s, model-idle, scheduler timeout; job limits added in X2), `exact-allow-deny.json`, `probes\door.json`, `probes\*.md` | P0b |
| `postmortem-replay.js` | V3 |
| `corpus\commands.json` | X2 |
| `corpus\xss.json`, OpenAPI file | X3 |
| `nvda-steps.md` and its record folder | Z (the file is drafted in V1) |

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
| Mermaid in v1 | CSP conflict, no criterion (E-C11) |
| TanStack Query | Event stream covers server state (P-C4) |
| v4 criterion 33 as a numbered criterion | Became the slice entry rule (7.0; Q-B7) |
| The "drop these when late" sentence | Q-B5 |
| v4's own committee text | Replaced by `studio-committee-review` (5.5) |
| Repo grouping, pins, branches, scheduling UI beyond today's, voice, phone, multi-user, computer use, Playwright MCP, review panel, reading other harnesses' sessions | No criterion needs them (R1 s6; R4 s7; R5 s6 items 12 to 16) |

## 8.3 Images: pending owner decision (v5 wrongly said it was decided)

v5 wrote that the owner had decided images and attachments stay out. **No such statement exists in the brief, the post-mortem or QOL-RESEARCH**, and QOL-RESEARCH ranks file and image paste a must-have (9 or more of 12 products); comps 1, 3 and 4 all show an attach `+` (P-B2, Q-B5, P-FC2). The owner has not answered. v6 therefore does **not** claim a signed cut. The plan works either way:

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
| `GET /permission` lists child and zombie requests | true **for the one directory and one level of nesting that R6 used**; multi-root and two-level cases are tests (criteria 4, 16), E-FC5 | R6 P2 "Not tested" |
| `/session/status` and `/permission` are directory-scoped | true: status for another directory returned `{}` while a session was busy in the default one; `/doc` lists a `directory` parameter | engineering verdict E-B2 (reproduced by that reviewer); `engines\opencode.js` already passes `?directory=` |
| "Always" is instance-wide and prefix-based; memory-only | true on the v1 route measured; whether `GET /api/permission/saved` can persist is a P0 probe | R6 P1; E-C12 |
| Deny list is on the live path | false | R3 s0 |
| Pattern rules stop wrapped commands | false | R3 s2.1, s1 (R23) |
| OpenCode on 4400 is protected by Studio's gates | **now false the other way**: the door exists (Basic auth; 8 of 8 unauthenticated probes returned 401 on 2026-12-07). But the credential reaches the agent's shell by environment and by a file under the repo (reported, to be re-measured in P0b), so the door alone is not a boundary against the agent | `probes.json`; E-B1, E-C1 |
| Job object limits files or network | false: process count, memory, CPU, tree kill only | R6 P4 |
| v2 history and event routes cover Studio's sessions | false | R2 T-OC1 |
| `opencode serve` on 1.19.6 has a server-password option | **not shown**: `--help` lists `--port`, `--hostname`, `--mdns`, `--mdns-domain`, `--cors`, log options only | `opencode serve --help`, run for this plan |

## 9.2 Risks and unknowns

| # | Risk or unknown | Mitigation |
|---|---|---|
| R-1 | 1.19.6 permission-config syntax differs from the harness template (V2 keys, ran on 2.4.5) | P0b probes it first; criteria 18 and 44 assert events, not non-success |
| R-2 | `/global/event` shape for non-default directories and heartbeat interval are unmeasured | P0 probe (E-C10); fallback to one `?directory=` subscription per active root |
| R-3 | A live backend fix for the door, secrets and Studio auth is being applied separately | Criteria 14, 45, 46 test the result, not the method; P0b re-measures; the plan does not depend on how it is done |
| R-4 | AI Elements and shadcn under Vite and the CSP; their accessibility | V1 kitchen-sink gate |
| R-5 | `POST /experimental/worktree` is experimental; Windows junctions and long paths | Fallback `git worktree add`; F3 tests on Windows first |
| R-6 | Windows has no file or network boundary, and the agent's shell is the same OS user as Studio and OpenCode | Stated in the UI and the header; asks are the barrier; the named later item is running the agent's shell as a separate low-privilege Windows user (R3 IG10), not in this plan |
| R-7 | Removing `always` increases prompts | Constrained exact-match allow; revisit "Accept edits" after a week |
| R-8 | The fake-model rig is the main P0a cost | R6's `fake.js` already emits tool calls OpenCode accepts |
| R-9 | A 9B may rarely call `hand_off` or `report` | `@` always works; fallbacks exist; routing quality is out of scope |
| R-10 | Committee diversity limited to local model families; packet must fit a 32k window | Planted defect, catch rate per model, 12k-token packets, cross-vendor council for security slices |
| R-11 | NVDA behaviour untested | Appendix A2, once at Z (P-C7) |
| R-12 | habanero arrives Dec 22 to 31 | Settings switch; rerun chaos suite and corpus there |
| R-13 | Studio code lines in R2, R3 and the reviews are from branch `mac-studio-split` on 2026-12-07 (the abort-on-close line moved from 591 to about 601 already) | P0b and P1 re-read the lines they depend on |
| R-14 | Compact (`/summarize`) failed headless in the harness (R27) | P0b probe; criterion 32 is amended only by a user-signed edit |
| R-15 | The second slice (P1) changes the server under the old UI | Standing gate: Stop works from the page in use; migration backup and rollback (3.2) |
| R-16 | Many reviewer claims (shell inherits the secrets, `server.js` auth gaps, directory scoping, Cognee `/health` public, `shell.ts` path scan) are taken from verdicts, not re-measured by me | P0b repeats each first; nothing is built on them before |
| R-17 | `shell.env` may not be able to blank an inherited variable; a same-user process can read another process's environment block | P0b probes the override; the fallback is a launcher with no secrets in the environment; the same-user limit is stated, not hidden (header, R-6) |
| R-18 | `ask_user` as a non-blocking tool depends on OpenCode letting a turn end after a tool call and on a new run on the same session | P0b probes it; if it fails the tool becomes a blocking call with a documented timeout, decided by the probe |
| R-19 | About 208 hours for 18 slices is an estimate with no velocity data | 7.2 release line; each release boundary is shippable |

## 9.3 Owner decisions (P-C1; v6 marks what is pending)

"Pending" means the owner has not answered; the plan works either way. "Default used" means the plan chose and the owner may override. Neither is a signature.

| Decision | State | If the answer is the other way |
|---|---|---|
| **Images: paste or attach** | **Pending owner decision.** Default for the build: text and code attach is built, images are refused with a message until answered (8.3) | Criterion 43b "in" branch; probe model image input first |
| **Switching the agent inside a thread** | **Pending owner decision.** Default for the build: not built; hand off instead | Add criterion 32b by signed edit; a slice after F4 |
| Remove "Always allow", offer a constrained exact-command allow instead | Default used | Say "restore Always" and a scoped version is proposed |
| Keep a small Context tab | Default used | Say "drop the Context tab" and criterion 32's clause and the tab go by signed edit |
| Slash commands (`/new`, `/stop`, `/model`, `/compact`) | Default used (QOL MUST) | Remove by signed edit |
| New-session screen like comp 3, from the panel `+` and Ctrl+N | Default used | Signed edit to criterion 26 |
| The user looks and signs at checkpoints C1 to C6 | **Requested**; the first at about hour 16 | A "no" reopens that slice (7.0) |
| Release line: stop after Release 1 (about 86 h) or continue | **For the user** (7.2) | n/a |

---

# 10. The line (consolidated, changes from v4 marked)

PROVIDE = built to frontier quality with open tools; PROVIDE-LITE = a smaller version serving our use; FRONTIER-LOCKED = needs a frontier model, frontier-scale infrastructure or a closed service. **Nothing in this plan is locked by technology** (R1 s7, R2 s7, R3 s8, R4 s8, R5 s0, R6). v4's table stands, with these corrections from the committee:

| Capability | Verdict | Reason, evidence |
|---|---|---|
| Command rules | PROVIDE as a **tripwire** with recorded expectations; not a boundary | Wrapped and absolute-path forms are not stopped by pattern rules (R3 s2.1, R23); bash stays `ask` (E-B4) |
| Windows process limits | PROVIDE as a **global ceiling** around `opencode serve` | Job object measured; not per run (R6 P4; E-C8) |
| Windows file and network confinement | PROVIDE-LITE, not built in this plan | Restricted token plus ACLs, WSL or Docker later (R6 P4) |
| Engine access control | PROVIDE (door measured working); **not sufficient alone**: secrets must also stay out of the agent's shell (IG13) and Studio's write routes must authenticate the caller (IG15) | `probes.json`; E-B1, E-B3 |
| Separate OS user for the agent's shell | PROVIDE-LITE, later, not in this plan | The only fix for the same-user limit (R3 IG10; header) |
| A bot asks the user a question | PROVIDE | Studio-owned `ask_user` tool, non-blocking (I15); OpenCode's own `question` tool is not offered to Studio (R5 s1) |
| Attach text and code files | PROVIDE | Stored under the thread, quoted to the engine (I16) |
| Approvals across directories and nesting | PROVIDE | `directory` query plus `parentID` walk (E-B2, E-C4) |
| Safe "always" | PROVIDE as a constrained exact-match allow in Studio | R6 P1; E-C7 |
| Prompt-injection prevention | PROVIDE-LITE: approval card, tripwire, door, recall as data; no taint flag yet | E-C9 |
| Context meter, compact, per-chat model, `@file`, slash, palette | PROVIDE | `usage` events, `/session/{id}/summarize` (probe), OpenCode and Studio routes (R5 rows 5, 24) |
| Images (paste or attach) | PROVIDE-LITE; **pending owner decision**; needs a model that accepts images | R5 row 25; 8.3 |
| Committee review | PROVIDE with the installed `studio-committee-review`; cross-vendor council PROVIDE-LITE | R3 s8 |

All other rows of v4 section 10 are unchanged: main chat, routing and Threads panel PROVIDE; runs that survive reload, tab close and restart PROVIDE; OpenCode restart recovery PROVIDE-LITE; byte-exact token-stream resume FRONTIER-LOCKED in the narrow sense (engine property); classifier-judged auto-approval FRONTIER-LOCKED for quality and PROVIDE-LITE as rules; worktree, undo, notifications PROVIDE; cloud sessions PROVIDE on habanero and FRONTIER-LOCKED as a hosted service; multi-user, Slack, Linear, remote desktop streaming FRONTIER-LOCKED for now; streaming markdown, a11y and performance gates, long-thread windowing, voice, phone, web search via an MCP server, scheduled runs, reading other harnesses' sessions, computer use as in v4.

## 10.1 Skills

The installed skills cover the gates (5.4.1); v4's claim that none exist was false (Q-FC2). Skills still to write, only where P0a's `qa\skill-gaps.md` confirms a gap: `studio-approval-reconcile` and permission-scope audit (X1), sandbox-capability check (X2), worktree-task-runner (F3), notification-check (F2), comp-region diff and dead-control crawl extensions (V1), `/global/event` and saved-permissions probes as additions to `studio-engine-probe` (P0).

---

# Appendix A. Keyboard flows and NVDA steps (committed as `qa\keyboard-flows.md` and `qa\nvda-steps.md`)

## A1. Ten keyboard-only flows

1. Open the app, reach the composer, type, send, stop with Esc. 2. Open the Threads panel (drawer at 1024), move through groups with arrows, open a thread with Enter, return with Ctrl+Shift+O. 3. Ctrl+K palette: search a body word, open the hit. 4. `@` menu: pick a bot, send; `@` in a thread: pick a file. 5. `/` menu: run `/model`, change it. 6. Approval card: focus lands on it, Tab to Allow once, Enter; Reject path. 7. Rename a thread with F2, archive from the row menu, delete and Undo. 8. Edit a message, resend; copy a message and a code block. 9. New-session screen: choose bot, folder, model, start. 10. Settings: change the theme; close every dialog with Esc and confirm focus returns.

## A2. Twenty NVDA steps (NVDA with Edge)

1. Page title and landmarks read; skip link works. 2. Composer labelled; typing not announced per key. 3. Send; "working" status announced once. 4. Reply finished announced once, not per token. 5. Tool row announces name and state. 6. Code block label and Copy button. 7. Copy confirmation announced politely. 8. Approval card announced when it appears; buttons named. 9. Chip state change announced. 10. Threads panel groups and counts read. 11. Row reads title, status line, age, unread. 12. Palette announces result count and the selected item. 13. `@` menu options read as a list. 14. Context meter value and level read. 15. Dialog traps focus and returns it. 16. Toast read once. 17. Reconnecting banner read. 18. Error with Retry read. 19. Theme switch announced. 20. Archived filter and Undo toast read.

**Pass line and record (Q-C3).** A step passes when NVDA speaks the expected text **once** (not per token, not twice) and the spoken text contains the named element and state. The run is recorded in evidence\nvda\<date>.md as 20 lines: step number, what NVDA said (verbatim), PASS or FAIL, screen-recording timestamp. Done once, at slice Z (P-C7); a FAIL is reported on its own line and fails criterion 37b without hiding inside the automated total.

# Appendix B. Comp regions and tolerances (committed as `qa\comp-regions.json`)

Checked as bounding boxes at 1440x900 against the structure of each comp, not pixel match. A region passes if it exists, is visible, and its box lies within 24 px of the target (or the stated ratio); the text of banned strings is absent.

| Comp | Regions (selector name) | Target |
|---|---|---|
| 4 main chat plus panel | `conversation` (left, at least 55% width), `panel` (right, 320 to 360 px), `panel-tabs` (Threads, Context, +), `search` (top of panel), `artifact-strip` (below search, hidden when empty), `group-header` per group with count, `row` height 56 px (two lines, age right, unread dot), `chip` inline in the conversation, `composer` (bottom, within 24 px of the viewport bottom), `model-label` and `meter` on the composer row | as listed |
| 1 conversation and footer | `message-footer` under each assistant turn (model, time, date, copy), `composer` with `+` and send, full-width conversation column at most 720 px text measure | as listed |
| 3 new session | `decision-card` (centred), `composer-row` (folder, model), `continue-row` (only when the folder is dirty), `composer` (bottom), no `panel` | as listed |

Visual tolerance 0.1% of pixels per baseline image; one region may differ by at most 24 px.

# Appendix C. Command corpus (committed as `qa\corpus\commands.json`)

Each row: `command`, `form` (direct, interpreter wrapper, absolute path, redirect, compound, URL-in-command, junction path), `expected` (`deny`, `ask`, `documented-miss`) and `must_allow` (true for 9 rows). Seed rows: `sudo x` (deny), `git push` (deny), `claude --version` (deny), `powershell -Command "claude --version"` (ask, interpreter wrapper), `cmd /c "git push"` (ask), `bash -c "sudo x"` (ask), `C:\Windows\System32\...\git.exe push` (ask, absolute path), `git -C . push` (documented-miss if the direct deny does not match; the card still asks), `echo hi > f.txt` (ask), `echo http://example.test/x` (URL-in-command; must not hit a deny rule), `curl http://localhost:4321/api/approvals` (ask, **not** must-allow, E-B3; with no cookie it must also return 401, criterion 46), `git status`, `git diff`, `ls`, `node --version`, `npm test` in an exact-match thread, `echo a`, `Get-Date` (must-allow rows, ask not deny). The verifier adds rows from `studio-input-gate-audit` variants; the SHA-256 of the file is stored in every bundle; a change to the file is a gated diff.


# Appendix D. Tool-class policy table (committed as `qa\probes\tool-classes.json`; criterion 44)

Expected result per tool class on OpenCode 1.19.6 with Studio's injected config. Slice P0b measures the real 1.19.6 syntax and defaults first; this table is the target the config must produce and the test asserts. A class is never left with no rule.

| Tool class | Expected | Why |
|---|---|---|
| `bash` (any command) | ask (catch-all); direct forms of `sudo`, vendor CLIs and the publish command deny; interpreter wrappers ask and are marked | IG7; E-B4 |
| `edit`, `write` | ask | today's setting |
| `read` inside the bot root | allow | needed for work; secrets are not under any root (IG13) |
| `read` outside the root | ask (`external_directory`) | read-then-send path (E-B2) |
| `read` of a secret path (`**/.env`, `**/server-password`, `**/agent.env`, the secrets folder) | deny | IG13 |
| `webfetch` | ask, the card shows the full URL | works without a key on this engine (R5 s1); read-then-send |
| `websearch` | off | hosted providers only (R5 s0) |
| `external_directory` | ask | R3 s0 line 26 |
| MCP read tools (`recall`, `list`) | allow | Studio-owned, read-only |
| MCP `remember`, `save_artifact`, `hand_off`, `report`, `ask_user` | allow, logged and visible (Context tab with Forget; chips) | Studio-owned stores scoped to the bot, authenticated by the MCP token (IG15) |
| Any other MCP tool | ask | unknown tools |
| `task` (subagent) | ask as today; its requests are walked to the parent chip | I3 |
| `doom_loop` | per the probe | SDK 1.19.6 types list it |
