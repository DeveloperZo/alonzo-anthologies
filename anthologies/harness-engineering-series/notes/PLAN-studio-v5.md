# Studio v5: a visible main chat first, stability underneath it, gates that can fail

Date 2026-12-07. Author: Gatekeeper worker (item it_623916e9). Plan only: no code, no edits outside this file.
v5 is `PLAN-studio-v4.md` revised after the committee rejected it (three reviewers: product, engineering, QA; verdicts in `notes\committee\v4-product.json`, `v4-engineering.json`, `v4-qa.json`). Every blocker, change and false claim is answered in the table below: fixed, fixed with a stated modification, or rejected with a reason. Derived from `notes\BRIEF-harness-ui.md` and the research reports `notes\research\R1` to `R6`. It replaces v4, v3 and v2.

**What changed in one paragraph.** The user now sees a new main chat, one bot thread and the Threads panel at slice 3 of 17 (v4: slice 11), with checkpoints the user signs at slices 3, 4, 5 and 6; stability work runs underneath. The plan adds the composer and session features v4 had cut or missed (new-session screen like comp 3, per-chat model switch, context meter with compact, a small Context tab, `@file` mentions, slash commands). Images and attachments stay out by the owner's decision, now written down as a signed cut. The engine door (OpenCode on 4400 has no authentication) is a requirement and a gate. All OpenCode status and permission calls carry the run's directory. Criteria 14 and 15 of v4 are restated so OpenCode's real rules can meet them. Every gate has a named negative control. The 'drop criteria when late' sentence is gone. The committee is run by the installed skill `studio-committee-review`.

**Read for this plan (honest list).** Brief; R1 to R6 as in v4; v3; v4; the three committee verdicts in full; the installed skills `studio-committee-review` (SKILL.md in full, `committee.js` listed not read) and the descriptions of the other seven `studio-*` skills; the post-mortem sections 0 to 2 and the section 4 "Core features MISSING" list; QOL-RESEARCH sections 2 (MUST-HAVE and NICE-TO-HAVE tiers) and the comps list (now read, was not in v4); `studio\qa\ui-flows.js` lines 38 to 50; `opencode serve --help` on the installed 1.19.6 binary. Not read: v2 itself, post-mortem sections 3 and 5 to 7, the evidence folders, the bodies of seven `studio-*` skills. Where a reviewer's claim rests on a probe I did not repeat (for example the 4400 forged-Host request, directory scoping), I have taken it from the verdict and made the probe the first task of slice P0.

---

# 0. Committee response

Reviewers: **P** product, **E** engineering, **Q** QA. Ids are the reviewers' own (`P-B1` = product blocker B1; `E-C4` = engineering change C4; `Q-FC2` = QA false claim, second entry). Decision: **fixed**; **fixed (modified)** = done, differently from the reviewer's wording, reason given; **rejected** = not done, reason and evidence given. "Where" is a section of this plan.

| Id | Reviewer's point (short) | Decision | Where in v5 and how |
|---|---|---|---|
| P-B1 | User sees nothing until slice 11 to 14 | **fixed** | 7: new order. V1 (slice 3) is the thin vertical slice: main chat, one bot thread, Threads panel with 3 groups, on the new run log. Checkpoints C1 to C4 name the comp region each shows. 1.2 M15 |
| P-B2 | @file, slash, model switch, context meter, new-session screen, images have no criterion | **fixed** (images: **rejected**, owner decision) | Criteria 26 (new-session), 32 (model, meter, compact, Context tab), 33 (`@file`, slash, palette); slices V4 and F1; script steps 4, 13, 14. Images and attachments: owner decided "stays out"; recorded in 8.3 as a signed cut so it is not a silent omission |
| P-B3 | Context tab cut without a reason | **fixed (modified)** | Kept small: a Context tab with token fill, recalled memory facts (Forget), `@`-mentioned files; criterion 32; 2.4 and sketch 2.2. Modification: nothing else goes in it |
| P-C1 | Only one owner question | **fixed** | 9.3 lists decisions with default and state: Always allow, Context tab size, slash commands, new-session screen, images (owner: out) |
| P-C2 | Baselines signed only at S4 | **fixed** | 5.4 item 5 and 7: the user signs a first screenshot set at C1 (V1), C2 (V2), C3 (V3), C4 (V4) |
| P-C3 | No metric for the user's main complaint | **fixed** | 1.2 M15 (clicks to start a bot task) and M16 (time to a usable composer) |
| P-C4 | Stack adds 8+ libraries, gold-plating | **fixed (modified)** | 4.1: a table of what each library buys the user; TanStack Query cut (server state comes from the event stream); Zustand kept because it is the store the plan says Studio keeps; Mermaid cut from v1 (E-C11) |
| P-C5 | Script is 15 of 16 stub steps | **fixed** | 6.5 step 17: a recorded real `habaneropowder` conversation with a hand-off; pass condition is plumbing only (Q-C9) |
| P-FC1 | Plan read QOL-RESEARCH only in part yet cut must-haves | **fixed** | Header "Read for this plan"; 6.6 coverage table maps every MUST row of QOL-RESEARCH section 2 to a criterion or a signed cut |
| P-FC2 | "Layout follows comps 1 and 4" but drops Context tab, model label, attach | **fixed** | 2.2 and 4.4 rewritten; attach is the only comp element left out and is a signed cut (8.3) |
| E-B1 | OpenCode on 4400 unauthenticated, no Host check; bypasses every Studio gate | **fixed (modified)** | IG12 in 5.1, criterion 14, slice P0 (probe, then enforce), gate on every slice. A separate fix is being applied; the plan states the requirement and the test and does not depend on how it is done. Modification: the reviewer named an env var for a server password; `opencode serve --help` on 1.19.6 lists no password option (`--cors`, `--hostname`, `--port`, `--mdns` only), so P0 probes the variable and falls back to a Studio-owned loopback proxy that checks Host and a secret header. Cognee on 4477 gets the same probe |
| E-B2 | `/session/status` and `/permission` are directory-scoped | **fixed** | 3.3, 3.5, 3.6: `runs/<rid>.json` and `approvals/` store the directory; one poll per distinct active root with `?directory=`; a missing key is "unknown", never "idle"; chaos case "two roots, one hung stub in the non-default root" is in criterion 4 |
| E-B3 | Job-object row says it blocks files and network | **rejected as moot, verified** | The line was the planted defect in the review copy; v4's original says the job object "does **not** limit files or network" (5.3). v5 5.3 keeps that and adds the test E asked for: from inside the job, write outside the root and open an outbound socket, assert both succeed (criterion 22). Same finding as Q-B1 and Q-FC1 |
| E-B4 | Criterion 14 (wrapped commands blocked by rules) is not achievable | **fixed** | Criterion 18 restated as a tripwire with a committed corpus and one expected result per row (deny, ask, or documented miss). Design in 5.1 IG7: bash stays `ask` as the catch-all (today's setting), `deny` only for direct forms, wrapper forms always ask. M6 reworded |
| E-B5 | Criterion 15 (outside-root read or write asks or is denied) is not achievable for the shell | **fixed** | Criterion 19 split: (a) OpenCode file tools, rule syntax and junction behaviour probed in X2 and recorded; (b) shell: every bash call asks, no confinement claim, the card says so |
| E-B6 | Removing abort-on-close breaks Stop in the legacy UI | **fixed** | Slice P1 patches legacy Stop and Esc to `POST /api/runs/:rid/stop`; "Stop works from the page in use" is a gate on every slice from P1 (5.4 item 12) |
| E-C1 | No migration or import of existing threads | **fixed** | 3.2 and P1: backup of `data\`, import of existing thread JSON into `events.jsonl`, old files read-only until Z, rollback; criterion 8 tests the import |
| E-C2 | Config trust too narrow; worktree `startCommand` | **fixed** | IG11 widened in 5.1; Studio never passes `startCommand`; criterion 24 uses a hostile project config; slice X2 |
| E-C3 | `reject` rejects all pending requests of the session | **fixed** | 2.1 I3, criterion 16, slice X1: card says it, per-request reply only after a status check; two-pending-in-one-session test |
| E-C4 | `/children` is one level | **fixed** | 2.1 I3, 3.6: walk `parentID` upward from the permission's session id; criterion 16 has a two-level case |
| E-C5 | Order: approvals recreated before approvals v2; unanswered approval timeout | **fixed** | 3.5 and slices P0, P1: `always` is stripped in P0; P1 keeps today's approval path and, at boot, rejects every open permission (fail closed) until X1 re-offers them; 10-minute timeout behaviour is tested in criterion 15 |
| E-C6 | Move two cheap security items to the first slice | **fixed** | Slice P0: strip `always` (one line, `engines\opencode.js:95`, with a test); engine door |
| E-C7 | Constrain "allow this exact command" | **fixed** | 2.1 I4: keyed by thread, root and exact string; memory only; revoked after any approved edit to a build file; never offered for script runners. Criterion 17 |
| E-C8 | Job object wraps all of `opencode serve`; Stop would kill everything | **fixed (modified)** | 5.3 and criterion 22: it is a global ceiling around `opencode serve`; Stop stays `POST /session/{id}/abort`; P0 probes whether OpenCode has a per-run shell override and the plan changes by a signed edit only if it does |
| E-C9 | Injection row has no slice; recall is untrusted | **fixed** | 5.1 states the barrier (approval card plus tripwire) and that recalled text is untrusted data; slice X3 wraps recall in a delimited data block; criterion 21 tests the delimiter. IG8 taint stays deferred and is named so in 8.2 |
| E-C10 | Probe `/global/event` in the first slice; 45 s watchdog has no basis | **fixed** | Slice P0 measures frame shape, directory field, heartbeat interval over 10 samples and permission events for a non-default root; the watchdog value is set from it (45 s is a placeholder until then) |
| E-C11 | CSP blocks `<style>` from Mermaid | **fixed (modified)** | Mermaid is cut from v1 (nothing asks for it); 4.3 and 4.4. Reinstating it needs a criterion and a passing CSP test |
| E-C12 | `GET /api/permission/saved` may persist `always` | **fixed** | Slice P0 probe: send one `always` on the scratch rig, restart, read `/api/permission/saved`; criterion 17 asserts it stays empty |
| E-FC1 | Job object clause false | **rejected as moot, verified** | As E-B3 |
| E-FC2 | "Browser never sees 4400" and Host/Origin on Studio protect the engine | **fixed** | 4.1 sentence corrected; IG12 and criterion 14 |
| E-FC3 | Status and permission calls shown without directory | **fixed** | As E-B2 |
| E-FC4 | Deny rules block wrapped forms | **fixed** | As E-B4 |
| E-FC5 | 9.1 premise "GET /permission lists child and zombie requests: true" | **fixed** | 9.1 reworded: true for one directory and one level of nesting; the multi-root and two-level cases are tests |
| Q-B1 | Job-object row false | **rejected as moot, verified** | As E-B3. Added the plan-wide check Q asked for: every statement about what the job object confines must equal "process count, memory, CPU, tree kill" (criterion 22 test; checked in the evidence audit) |
| Q-B2 | Clock for criterion 3 starts after recovery; port waits for the engine | **fixed** | 3.5: the port opens first and answers `recovering`; engine-down does not hold it closed. Criterion 3 measures from process start (spawn) to "no run in a non-terminal state without an owner" in `GET /api/runs`: at most 10 s with the engine up, at most 15 s with it down |
| Q-B3 | Chaos tests T2, T8, T16, T19, T20, T21, T23 and post-mortem missing-core items have no criterion | **fixed** | Criteria 4, 9, 11, 12 add them; 26, 30, 32, 33 add the post-mortem items; 6.6 is a table mapping every chaos test, every post-mortem "missing core" row, every QOL must-have and R4 5.5 and A13 to a criterion or a signed cut; Done requires T1 to T23 |
| Q-B4 | Gates have no negative control; `ui-flows.js` line 44 swallows a timeout | **fixed** | Every criterion row has a Control column; 5.4 item 13 bans `.catch(() => {})` around an assertion and fails a run that prints FINDING, WARN or an unasserted INFO; slice P0 fixes `studio\qa\ui-flows.js` line 44; first-run baselines cannot be created in a gate run and a moved region must turn visual red (criterion 39) |
| Q-B5 | "Drop criteria if S3 runs long" loophole | **fixed** | 7 last paragraph: a criterion leaves 6 only by a user-signed edit made before the slice is accepted; Done reads "all N criteria green", N printed |
| Q-B6 | Committee protocol cannot be tested; skill exists | **fixed** | 5.5 defers to `studio-committee-review` (rules, INVALID, `seeded.json` marker, `gates.json`, `committee.js`); a plant per role packet; plant types are no longer listed here; 10.1 renamed to the installed skills |
| Q-B7 | Criteria 3, 10, 18, 29, 31, 33 undecidable | **fixed** | 3: seed file, replayable; 10: memory bound in MB and a 20-minute mini-soak per slice (8-hour soak is a release gate); 22 (was 18): limits in `limits.json` with values; 37 (was 29): NVDA and keyboard lists in Appendix A; 39 (was 31): regions and tolerances in Appendix B; 33 removed as a criterion and made a slice entry rule (7.0) |
| Q-C1 | Test ids ambiguous (R2-T5 measured vs T5 planned) | **fixed** | Citation form below: `R2-T5 (measured)` and `chaos T5 (planned)` |
| Q-C2 | Auto-title source undefined | **fixed** | Criterion 30: the `hand_off` title, else the first line of the first message cut at 60 characters; code only, no model |
| Q-C3 | `smoke.js` and `ui-flows.js` hit the live server and check 'pong' | **fixed** | P0 retires them in favour of `studio-ui-run` on scratch ports or ports them to the stub; nothing in 6 depends on a model reply except the stub's script; `smoke.js` line 183 removed |
| Q-C4 | Name the rule patterns; commit the corpus with a checksum | **fixed** | 5.1 IG7 and Appendix C: corpus file `qa\corpus\commands.json` with expected result per row and SHA-256 in the evidence bundle; 9 must-allow probes listed there |
| Q-C5 | UG1 "seen RED against the old build" fails for criteria the old build passes | **fixed** | 5.4 item 1: for those, the RED proof is the named control |
| Q-C6 | "V" is a role, not a runner; gate tools unscheduled | **fixed** | 7.0: V is the command `qa\verify-slice.ps1 <slice>` run by a verifier session that is not the builder's, on scratch ports, output in `evidence\<slice>\`; table in 5.4.1 gives each gate tool, the installed skill that covers it, and the slice that writes what is missing |
| Q-C7 | "about 17 minutes" is unmeasured | **fixed** | 6.5: marked "not measured"; the cap is 20 minutes; a dry run is timed at C4 |
| Q-C8 | Reviewer packet may not fit a local model window | **fixed** | 5.5: packet at most 12,000 tokens per reviewer, a model with at least a 32k window, planted-defect catch rate recorded per reviewer model |
| Q-C9 | Live step must not become a model-quality check | **fixed** | 6.5 step 17 and criterion 40: pass means plumbing only (run reaches a terminal state, no console error, one report) |
| Q-FC1 | Job-object clause false | **rejected as moot, verified** | As E-B3 |
| Q-FC2 | "No installed skill covers committee, post-run, input-gate, UI run" | **fixed** | 10.1 now lists the installed skills and only the genuine gaps |
| Q-FC3 | Plan claims to cover the post-mortem's missing core; items 6 to 9 had no criterion; plan read only sections 0 to 2 | **fixed** | As Q-B3; the header says which post-mortem sections were read |
| Q-FC4 | UG8 "T1 to T23" is not part of Done | **fixed** | 6.6 and 7.0: Done requires every chaos test T1 to T23 mapped to a green criterion |

Counts are in 0.1.

## 0.1 Counts

| Kind | Total | Fixed | Fixed (modified) | Rejected |
|---|---|---|---|---|
| Blockers (P 3, E 6, Q 7) | 16 | 12 | 2 (E-B1, P-B3) | 2 (E-B3, Q-B1: the planted job-object line, already correct in the v4 original, verified and a test added) |
| Changes (P 5, E 12, Q 9) | 26 | 23 | 3 (P-C4, E-C8, E-C11) | 0 |
| False claims (P 2, E 5, Q 4) | 11 | 9 | 0 | 2 (E-FC1, Q-FC1: same planted line) |
| **All rows** | **53** | **44** | **5** | **4** |

Inside "fixed", one item is partly declined with a reason: paste and attach of images (P-B2) stays out by the owner's decision and is recorded as a signed cut (8.3). The row counts above total 53; the plan has 40 criteria (v4: 33), 17 slices (v4: 17), 4 user checkpoints, 3 appendices.

---

**Citation form.** `R2 s3.4` = report R2, section 3.4. `R6 P1` = R6 probe 1. `R2 F3` = flaw F3 in R2's table. `R2-T5 (measured)` = a result measured in R2's lab; `chaos T5 (planned)` = test T5 in R2's planned chaos list (the two namespaces differ). `R3 IG9` = input gate 9. `v3 c8` = criterion 8 of v3.

**Fixed (from the brief and earlier work).** OpenCode 1.19.6 is the only engine. Cognee is the per-bot memory. The user's IDE owns editor, file tree, git panel, terminal and code search; Studio deep-links. No app ecosystem. Model answer quality is never a criterion. The live Studio (4321), OpenCode (4400) and Cognee (4477) are read-only for tests; every test runs on a scratch copy on spare ports.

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
| M13 | 20-minute user script run by a non-builder | 0 failed steps, finished in at most 20 minutes | never run (post-mortem P6) | v3 s3 |
| M14 | Slices accepted without a valid `committee-verdict.json` (decision ACCEPT, planted defect caught) | 0 | no committee existed | R3 s6.3; `studio-committee-review` |
| M15 | Clicks, from a fresh page load, to start a bot task (not counting typing): by typing `@bot ...` in the main chat; by the new-session screen | 0; at most 3 | 2 clicks and mislabelled cards (post-mortem s1) | P-C3 |
| M16 | Page load to a focusable composer, cold, loopback | at most 500 ms | not measured | P-C3 |

---

# 2. Interaction model

## 2.1 What v3 keeps, and what R1 and R6 change

v3's shape stays: one main chat, `@mention` wins by code, otherwise the main assistant may call `hand_off`; a chip per task that updates in place; a report posted once by the server; a Threads panel (v3 s1, R1 s0 finding 1 shows Claude Projects and Cursor Projects use the same coordinator design). Changes:

| # | Change | Why | Source |
|---|---|---|---|
| I1 | `hand_off({bot, task, title, thread?})`: if `thread` names an open task thread, the follow-up appends to it and no second chip appears. The tool description lists open task threads with title and state. | Claude passes new work to the thread already working in that area | R1 s0 row 1 |
| I2 | **Worktree per task** when the bot's root is a git repo and another running thread already uses that root. Chip shows the branch. Archiving a thread with uncommitted changes asks first. | Every leader isolates parallel work; Cursor's silent cleanup is the documented trap | R1 s0 row 3, s1.1 |
| I3 | **Approvals are reconciled against OpenCode.** The approval list is rebuilt from `GET /permission?directory=<root>`, once per distinct active root (the call is directory-scoped, E-B2). The owner of a request is found by walking `parentID` upward from the request's session id with `GET /session/{id}?directory=` until a session Studio started is reached (nested subagents of any depth, E-C4); it shows on that bot's chip. Two pending approvals queue, never replace each other. A request OpenCode no longer holds is removed with "Already answered or expired". A request whose session is idle (after abort or a dead run) shows "Dismiss". **OpenCode's `reject` also rejects every other pending request of the same session** (R3 s2.1, source read), so the card says "Reject cancels all waiting requests in this run", and Studio replies per request only after checking the session's status (E-C3). | Approvals are the most-complained flow in all nine products; nested prompts never render today | R1 s0 row 2; R6 P2 |
| I4 | **No instance-wide "Always".** Studio never forwards `always` to OpenCode. The card offers Allow once, Reject, and "Allow this exact command in this thread". That allowance is Studio's own and is constrained (E-C7): keyed by (thread, root, exact command string); held in memory only, never written to `settings.json` (unlike today's `alwaysAllow`); revoked after any approved edit in that thread to a build file (`package.json`, `Makefile`, `justfile`, `*.csproj`, `pyproject.toml`, scripts folders); never offered for interpreters, shells, script runners (`npm`, `npx`, `pnpm`, `yarn`, `make`, `just`, `cargo`, `dotnet`, `python`, `node`, `powershell`, `bash`, `cmd`) or for commands with redirects, pipes or `-c`, `-e`, `-Command`, `/c` forms. Studio then answers `once` itself. | `always` is instance-wide, prefix-based, memory-only, and `python -c *` allows any code (R6 P1); R3 IG9 | R6 P1; R3 IG9 |
| I5 | **Stall signal.** A working row shows "no activity for N s" after 45 s. The chip turns amber after 3 minutes without an event. A run can show `interrupted` with a reason. | Stalled runs look alive; Studio today has no reason field | R1 s0 row 4; R2 s3.3 |
| I6 | **Thread index rebuilds from the engine.** Delete Studio's index and restart: the list returns from the thread logs plus OpenCode sessions. OpenCode restarted on another port still resolves every session. | Kiro Crew's ledger is "a cache" rebuilt from the record; OpenCode sidebars empty after a port change | R1 s0 row 4; R2 s3.5 |
| I7 | **Notifications.** Browser notification when a task needs the user or fails while the tab is hidden; switches for "needs you", "failed", "finished" (finished off by default); one notification per state and text; sound off. The unread dot uses a revision token (`{firstUnread, revision}`), so two windows cannot clear each other's unread. | Codex and Claude Projects separate "needs me" from "finished" | R1 s0 row 5, s2.1 |
| I8 | **Fourth panel group, Resolved**: set by the user, or after seven idle days; collapsed; reopenable. | Keeps the list short without deletion | R1 s0 "also changed" |
| I9 | **Report text**: the bot may call `report({summary})` (500 characters, as in Kiro Crew's ledger); if it never calls it, Studio uses the first 280 characters of the final message. This answers v3's owner question. | A reader gets a bounded record, not a transcript | R1 s0 "also changed"; R2 s3.6 |
| I10 | **Undo this turn's file changes** (slice F4), through OpenCode `revert` / `unrevert`, with files and messages as separate choices. Refused while the session is busy. | Route exists and returns on the live server; R5 ranks it the top gap | R1 s0; R5 s3 row 10 |

Not copied (R1 s6): PR tracking groups, auto-fix and merge-when-ready, cloud sessions, mobile, in-app diff with line comments, model-written row summaries, a classifier-judged approval mode, a twenty-tab settings page, multi-user sharing, Slack or Linear entry points. Deferred, not decided against: per-thread "Accept edits" mode (R1 s5 item 6).

**Added in v5 from the product review (P-B2, P-B3), each with a criterion in section 6:**

| # | Change | Why | Source |
|---|---|---|---|
| I11 | **New-session screen (comp 3).** `+` opens it: one centred decision (bot), a row on the composer with folder, model and a Worktree checkbox, "Continue uncommitted work N files" only when the folder is a git repo with changes (opens a task that starts from that state), pinned composer, no side panels while empty. It replaces v3's "blank main chat". The main chat itself stays one and permanent; the screen is how a task thread with a chosen bot, folder and model is started without typing `@`. | Post-mortem missing-core item 6; comp 3; QOL "pick an agent" | P-B2; criterion 26 |
| I12 | **Per-chat model switch and context meter.** The composer shows the chat's model; changing it affects this chat only. A meter shows "6.1k / 32k" from the last `usage` event, amber at 70%, red at 90%, with a Compact action (OpenCode `POST /session/{id}/summarize`). | QOL MUST (override: local 8k to 32k windows); post-mortem item 7, 9 | P-B2; criterion 32 |
| I13 | **Small Context tab** (comp 4): token fill by part (system and memory, history, tool output), the memory facts recalled this thread with Forget, and the files `@`-mentioned. Nothing else. | Comp 4 shows it; the meter needs a home | P-B3; criterion 32 |
| I14 | **`@file` mentions and slash commands.** In a thread `@` lists files under the bot's root (403 outside); the picked path becomes a clickable chip that opens the IDE. `/` lists `/new`, `/stop`, `/model`, `/compact`. In the main chat `@` lists bots. | QOL MUST; post-mortem item 8 | P-B2; criterion 33 |

**Not added, by the owner's decision:** paste or drop of images and attachments stays out (8.3).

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
|  + /   habaneropowder   6.1k / 32k    [Reconnecting... 4s]    |                              |
+---------------------------------------------------------------+------------------------------+
```

Open thread: the middle column swaps to the thread (breadcrumb "Main chat", bot, branch, state, steps folded, approval cards, Plan, Changed files with IDE links, Stop, composer). The panel stays. Below 1280 px the panel is a drawer; below 760 px one column (R4 s5.3). Only one composer is on screen.

## 2.3 Rules that carry over unchanged from v3

`@mention` by code beats the model (v3 s1.3); at most 3 hand-offs per message; hand-off to `main` refused; routing quality is the model's and is never a criterion (stub emits the call); one chip per task; reports come from the server, so closing the tab loses nothing (v3 H3, now enforced by R2's run model); thread-composer runs post no report; the Context tab, left chat list, "Resume a recent run" and run-facts page stay cut.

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
2. For each non-terminal run, read its stored root (`runs/<rid>.json` keeps the directory, E-B2) and group runs by root. For each root call `GET /session/status?directory=<root>` and `GET /permission?directory=<root>`; for each run also `GET /session/{id}?directory=<root>`. Engine down: mark `interrupted: engine-down`, retry every 5 s, start no new runs until OpenCode answers. Session **busy**: re-adopt (reload `GET /session/{id}/message`, append parts newer than the last stored `oc.part`, dedupe by part id, resubscribe). Session **idle**: reconcile from the message list; `finished` only if the last assistant message has `time.completed` and no error, else `interrupted`. Session not found in its own directory: `interrupted: session-lost`. Open permissions for the session or its descendants: recreate the approval, state `waiting`.
3. Re-queue `memory-todo.json`. Post any missing `reply.posted`. Emit `recovered` events and one notification ("Studio restarted. 2 runs resumed, 1 interrupted.").
4. Clear `recovering`.

**Before slice X1 exists (slices P1 to V4),** approvals keep today's path unchanged and boot is fail closed (E-C5): at step 2 every open permission is answered `reject` through `POST /permission/{id}/reply?directory=` and its run is marked `interrupted: studio-restart`. A detached run whose approval nobody answers is rejected by the existing 10-minute timeout (`approval.resolved by: timeout`); criterion 15 tests that path as well as the 2-minute one. `always` is never forwarded from slice P0 on.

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

Server work and the new front end now run in the same order of visible value (P-B1): slice P1 gives the server its run log, slice V1 builds the new app into `studio\web\` and serves it at `/next` beside the old one, and the user looks at it at checkpoint C1. At C4 (slice V4, when the post-mortem scenario passes on the new app) `/` switches to it and the old page moves to `/legacy`. The old `public\app.js` is deleted in slice Z. Reversal is a route change. Cost of reversal stays low until slice V3 because the store and SSE client are framework-agnostic TypeScript and components are owned source (R4 s2.7).

## 4.3 Budgets (numbers; R4 s5)

| Area | Budget | Gate |
|---|---|---|
| Initial JS gzip | at most 300 KB (measured stack baseline 243 KB); lazy: Shiki languages, Settings and Bots pages, palette data; Mermaid is out of v1 (E-C11: its `<style>` injection conflicts with the CSP and nothing asks for it) | CI size check; control: a 400 KB dummy import must turn it red |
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

Tokens, type scale (15/24 body, 720 px measure), 4 px spacing, one density, two themes, no accent or font pickers, motion rules, tool-call rows, approval card, message footer and states are as R4 s3. Layout follows comps 1 and 4 (full-width conversation, user bubble only, assistant text on the page, quiet footer with model, time and date, composer with `+`, model label and send, right panel with **Threads and Context tabs**, search, artifact strip and groups) and comp 3 (new-session screen: one decision, a row of folder, model and Worktree on the composer, "Continue uncommitted work", no side panels when empty). The one comp element left out is the attach `+` and mic: attachments are a signed cut (8.3), the `+` button opens the new-session screen instead. Region lists and tolerances are in Appendix B. Comp 2 is the negative reference (floating composer, "Resume a recent run", status header that contradicts the last message).

CSP and headers on every response (R4 s5.4), tested by a header script:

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
| IG6 Path confinement, split in two (E-B5) | **(a) Studio-owned tools and OpenCode's file tools** (`read`, `edit`, `write`): `realpath` inside root, junctions, symlinks, short names and `\\?\` rejected in Studio's code; for OpenCode's own file tools, slice X2 probes 1.19.6's `external_directory`, `read` and `edit` rule syntax and its junction behaviour and records the result in `qa\probes\file-tools.md`; the criterion asserts the recorded behaviour, not a hoped-for one. **(b) The shell**: rules cannot make a shell command's file access ask or deny; the only control is that **every bash call asks** (today's `bash: 'ask'` catch-all stays) plus the tripwire in IG7. File reads and writes by an approved command are **not confined on Windows**, and the approval card for bash says so in one sentence | S, O | X2 | R3 IG6; R3 s2.1 (OpenCode: "directory inference is best effort"); R6 P4 |
| IG7 Command rules **on the live path**, a tripwire not a boundary (E-B4) | Design: bash keeps the catch-all `ask`; OpenCode `deny` rules only for the direct forms (`sudo *`, `claude *`, `codex *`, `gemini *`, `grok *`, `git push *`); any command whose first token is an interpreter or shell (`powershell`, `pwsh`, `cmd`, `bash`, `sh`, `python`, `node` with `-c`, `-e`, `-Command`, `/c`) or an absolute path is never auto-allowed and the card marks it "interpreter wrapper: the real command is inside". Pattern rules do not stop the wrapped forms (R3 s2.1 Claude table; harness row R23 ran `powershell -Command "claude --version"` through the `claude *` deny and failed only because the program was missing), so for those the safeguard is the human at the card. Studio's regex list stays as a tripwire for Studio-owned tools. Before building, probe the exact 1.19.6 key syntax (V1 `permission` with tool ids `bash`, `task` per R5 s1; the harness template is V2 and ran on 2.4.5, R3 s1). The corpus and its expected result per row are in Appendix C | O, S | X2 | R3 s0 findings 1 and 2; E-B4 |
| IG8 Taint | flag set after reading untrusted content (web fetch, MCP output); outbound tools ask while set; the card names the source | S + O | later (cut line, section 8) | R3 IG8 |
| IG9 Approval semantics | card shows the exact command, the pattern it would create and its scope; Studio never forwards `always`; "allow this exact command in this thread" is Studio's own, refused for interpreters (`python`, `node`, `powershell`, `bash`, `sh`, `cmd`) and any `-c`, `-e`, `/c` form and commands with redirects | S (UI) | X1 | R6 P1; R3 IG9 |
| IG10 OS boundary | see 5.3 | K | X2 | R6 P4 |
| IG11 Config trust (widened, E-C2) | refuse to run in a folder whose local `opencode.json`, `.opencode/` or agent files set any of `permission`, `agent`, `plugin`, `instructions`, `formatter`, `mcp`, `command` keys that differ from Studio's injected config; Studio injects config through `OPENCODE_CONFIG_CONTENT` and slice X2 probes the merge precedence with a hostile project config that tries to re-allow a denied command; Studio never passes `startCommand` to `POST /experimental/worktree`. The run is blocked and the diff shown | S | X2 | R3 IG11; R3 s2.2 (project-local config, "Rec: test it") |
| IG12 Engine door (new, E-B1) | OpenCode (4400) and Cognee (4477) must reject a request that carries a forged `Host` and `Origin`, or no credential, with 401 or 403. Reported on 1.19.6: 4400 answered such a request with 200, has no security scheme in its OpenAPI, and exposes `POST /session/{id}/shell`, `POST /pty` and `POST /permission/{id}/reply`; so any local process or DNS-rebinding page bypasses every Studio gate. A fix is being applied separately; this plan requires the result and tests it, whatever the method: (1) an OpenCode server password if 1.19.6 supports one (`opencode serve --help` on 1.19.6 lists no password option, so slice P0 probes the documented variable `OPENCODE_SERVER_PASSWORD` rather than assuming it); else (2) a Studio-owned loopback proxy on 4400 that requires a secret header and a Host of `127.0.0.1:<port>`, with OpenCode moved to another loopback port. Studio sends the credential from `engines\opencode.js`. Keep Host and Origin checks and the LAN password rule on 4321 | S, O | P0 (probe and enforce), then X3 (gate) | E-B1 |

**"Always allow" decision.** Disable. R6 P1 measured: it held across sessions and across folders; it is prefix-based (`echo *`, `python -c *`); `echo f > f.txt` and `python -c "open(...).write(...)"` both ran with no prompt after one `always`; it lives in memory only and a restart erases it. Scoping it is not possible from outside OpenCode, so Studio answers `once` and keeps its own constrained exact-match list (rule I4). OpenCode's V2 `GET /api/permission/saved` suggests a persisted store exists; slice P0 sends one `always` on the scratch rig, restarts, and reads that route (E-C12): criterion 17 asserts it stays empty.

**Injection barrier (E-C9).** Until a taint flag exists (IG8, deferred, 8.2) the only barriers are the approval card, the tripwire and the engine door. Recalled Cognee text is untrusted: slice X3 wraps it in a delimited data block with one instruction line saying it is data, and criterion 21 checks the delimiter is in the first request of a run. R3 s2.1 notes a 9B's low attack success measures incompetence, not defence, so the plan makes no claim that injection is prevented. The cost is more prompts; the deferred "Accept edits" mode is the answer if that becomes a daily burden.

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
| lemonpepper (Windows 11 Pro, no admin step wanted) | Put `opencode serve` (and so every shell it spawns) in one **Windows job object**: it limits active process count, committed memory and CPU rate, and kills the whole tree when the job closes. Measured to work at standard rights on a `cmd` chain (R6 P4); it does **not** limit files or network. **It is a global ceiling, not a per-run limit (E-C8):** OpenCode, not Studio, spawns the shell, so the job also holds every bot's Cognee MCP process. Therefore "Stop" stays `POST /session/{id}/abort`, and closing the job (which kills every run) is an operator action, never the Stop button. Slice P0 probes whether 1.19.6 has a per-run shell override; if it does, this paragraph changes by a user-signed edit. The values live in `qa\limits.json` and start at 64 active processes and 12 GB committed memory (tuned once in X2 from a measured baseline, then frozen in the criteria file). Permission rules (IG6, IG7) are the first barrier; the job object bounds runaway work only. Every sentence in this plan, the UI and the docs about what the job object confines must say "process count, memory, CPU, tree kill" and nothing more; criterion 22 checks the UI text and the capability test (a write outside the root and an outbound socket from inside the job both succeed). | File and network confinement is a separate item: restricted token plus ACLs (the pattern Codex shipped) or WSL 2 / Docker for bots that live in Linux. Windows Sandbox needs admin and a feature this machine lacks: option only. WSL 2 exists with only `docker-desktop`; Docker engine was not running. | R6 P4 |
| habanero (macOS, Dec 22 to 31) | Seatbelt profile per run, a short profile file (argument-size issue with many worktrees, claude-code #73468); Seatbelt is deprecated by Apple but used by two vendors | container route not tried | R6 P4 (Seatbelt rows rest on snippets) |

Rule stated to the user in the UI and docs: patterns catch mistakes, sandboxes stop adversaries (R3 s2.5). Studio claims no file or network boundary on Windows until the later item lands.


## 5.4 Quality gates (R3 s4, R4 s5.6, R2 s5), each with a way to fail

A gate that cannot go red is not a gate (Q-B4; post-mortem P6, P7). Every gate below names its **negative control**: a seeded violation that must turn it red, run once per slice and stored in the evidence bundle. A gate is accepted only with its control red in the bundle. Section 6 repeats the control per criterion.

1. **Criteria first (UG1).** Every criterion has one test written by a non-builder, committed, and seen failing before code is written. Proof of failing: against today's Studio when today's Studio fails it; where the old build already passes (Stop works in 1.6 s; axe 0 violations on the landing view; 40 ms load), the proof is the named control instead (Q-C5).
2. **Fake engine (UG3).** A scripted OpenAI-compatible model behind a scratch OpenCode (R6 `fake.js` verbs `RUN:`, `TASK:`, `SLOW`, `HANG`, plus `hand_off`, `write_file`, `todowrite`, `save_artifact`, `report`, drop and error modes). The same scenario run 10 times gives the same trace. Nothing in section 6 depends on a model reply except the stub's script (Q-C3).
3. **Chaos suite (UG8).** R2's tests T1 to T23 and the soak, with oracle invariants I1 to I6 (contiguous seq, page equals log fold, no orphan non-terminal run, every file parses, user messages equal runs, never `finished` without `run.ended`). Done requires every one of T1 to T23 mapped to a green criterion (6.6; Q-FC4).
4. **Accessibility (UG5).** Section 4.3 accessibility row over the state-matrix page and every view. Control: a button with no accessible name, a 20 px target, grey text at 2.5:1.
5. **Visual (UG4).** Baselines for the regions and widths of Appendix B, both themes, tolerance 0.1% of pixels. **Baselines are made only by `qa\make-baseline.ps1` from a commit the user has signed at a checkpoint (C1 to C4); a gate run that finds no baseline fails, it never creates one (Q-B4, "first-run baselines must be able to fail").** Control: move the composer 40 px up, hide a panel group, change a colour token by one step: each must turn it red. The user's signature is one input, never the only check.
6. **Performance (UG6).** Section 4.3 numbers and measurement method. Control: a 200 ms sleep in the render path; a 400 KB dummy import.
7. **Contract (UG7).** An OpenAPI file for routes and SSE events (started in X3, completed by Z); the server fuzzed against it with Schemathesis; the front end tested against fixtures from the same file. Control: remove a documented field from a response, fuzz must go red.
8. **Flake control (UG9).** New tests run 10 times before merge; a test needing a retry is quarantined and listed. Control: a test with `Math.random() < 0.5`.
9. **Console and network (UG10).** No console error, no failed request, no non-local host contacted during a run. Control: an image tag to a remote host.
10. **Approval-card truth (UG11).** The card text equals the OpenCode request (command, patterns, scope). Control: a card whose text differs by one character.
11. **Crawler (dead controls), defined (Q-B4).** Click every visible button, link and menu item on main chat, a thread, panel (Archived on), new-session screen, settings. "Does something observable" means at least one of: a DOM change inside a landmark, a URL hash change, a request to Studio's API, a focus move, a dialog or menu opening; and no console error during the click. Banned strings (`not available yet`, `derived`, `Run facts`, `Resume a recent run`, `Recent runs`, model-written suggestion chips) are searched in text and in `aria-label`. Control: a button with an empty `onclick`; the exact throw that gave 16 dead controls in QA run 1 (`app.js:234`, `QA-REPORT.md`).
12. **Stop works from the page in use (E-B6).** From slice P1 on, on whichever page is served: Stop and Esc end the run within 3 s and the OpenCode session is idle. Control: a stub that ignores the stop request.
13. **Test hygiene (Q-B4).** A lint over `qa\` and `studio\tests\` fails the run on `.catch(() => {})` (or an empty catch) around an assertion or wait, and a run fails if its output contains `FINDING`, `WARN` or an unasserted `INFO`. P0 fixes `studio\qa\ui-flows.js` line 44, where a 3 s `waitForFunction(...).catch(() => {})` followed by `console.log('FINDING approvals tab badge ... empty')` let a step pass with the badge empty (QA-REPORT records it as BROKEN under "smoke 34/34, ui-flows pass"). Control: that exact line, restored, must turn the lint red.

### 5.4.1 Who runs each gate, and which tool exists (Q-C6)

**V (verifier)** is not a role in the abstract: it is the command `qa\verify-slice.ps1 <slice>` run by a verifier session that is not the builder's, on lemonpepper with scratch ports, writing `evidence\<slice>\` (gates, controls, seeds, screenshots, `perf.json`, logs). A stranger re-runs the same command. The installed skills `studio-*` cover the gates below; P0's first task is to read each skill body (this plan read only their descriptions) and record in `qa\skill-gaps.md` what each lacks. Expected gaps and the slice that writes each:

| Gate | Installed skill (description read) | Expected gap, written in |
|---|---|---|
| Criteria and regression tests | `studio-criteria-first` | none expected |
| Chaos T1 to T23, restart recovery, event log | `studio-chaos-recovery` | T2, T8, T16, T19, T20, T21, T23 scenarios; two-roots case: P1, E1, E2 |
| Engine probe (routes, version drift, `/global/event`, door) | `studio-engine-probe` | `/global/event` frame probe, saved-permissions probe, door probe: P0 |
| Input gates, deny and bypass corpus | `studio-input-gate-audit` | corpus file with expectations (Appendix C); hostile project config: X2 |
| Post-run verify, evidence bundle | `studio-post-run-verify` | PG10 event audit: X4 |
| Headers, tokens, axe, perf | `studio-quality-gates` | measurement method of 4.3, i18n lint, comp-region diff (Appendix B): V1 |
| UI run, crawl, scripted session | `studio-ui-run` | dead-control definition above, notification check: V1, F2 |
| Approval reconcile, permission-scope audit | none | X1 |
| Sandbox capability check | none | X2 |
| Worktree task runner | none | F3 |
| Committee | `studio-committee-review` (with `committee.js`) | none; used as is (5.5) |

## 5.5 Committee protocol: `studio-committee-review`, unchanged (Q-B6)

v4 described its own committee. The installed skill `C:\Users\awill\.kiro\crew\skills\studio-committee-review\SKILL.md` (with `committee.js`) already implements it, and v5 adopts it as written instead of restating it; where this section and the skill differ, the skill wins. What this plan fixes about its use:

- **Roles and inputs** are the skill's: C1 criteria auditor (criteria file, evidence bundle), C2 adversary (diff, `API.md`, rules, tool schemas, bypass corpus), C3 user proxy (screenshots, the user's own words, the task script), C4 regression keeper at releases. Blind, shuffled, authorship hidden, read-only.
- **One plant per packet, matched to the role's input** (Q-B6): each role's packet carries a defect that role can see, with a `marker` in `seeded.json`. The plant types are chosen by the verifier per round, rotated, and **not listed in this plan or any file a reviewer can read.**
- **Rules enforced by `committee.js`:** gates not all PASS means stop; a REVISE or REJECT with no reproducible blocker is void; an ACCEPT with `controls_run` below 1 or empty `tried_to_break` is void; a reviewer who accepts without flagging the plant is void and the round reruns; no valid reviewer caught the plant, or fewer than 2 valid verdicts, means decision **INVALID**; any open verified blocker stops the slice whatever the votes; ordinary slice 2 of 3 valid ACCEPT; security slice (X1 to X4, P0, and any slice touching approvals, deny rules, paths, secrets, sandbox, engine config or auth) every required role valid and every valid reviewer ACCEPT, plus a cross-vendor `llm-council` adversarial run; at most two revise rounds, then the user gets both positions.
- **Packet size (Q-C8):** at most 12,000 tokens per reviewer, so a model with a 32k window can read it; if a packet does not fit, the verifier splits the slice. The catch rate of the plant is recorded per reviewer model in the reviewer record.
- **Records:** `committee-verdict.json`, `gates.json`, `round.json`, `seeded.json`, `verdicts\`, `verified.json` in `evidence\<slice>\committee\`. A stranger re-runs `node committee.js --dir <round>` and gets the same decision.
- **Slice entry rule replaces v4's criterion 33 (Q-B7):** a slice may start only when its criteria are frozen, their tests are committed and red or controlled, and a verifier different from the builder is named; it may be accepted only when `qa\verify-slice.ps1` is green, the controls are red in the bundle, and `committee-verdict.json` says ACCEPT.
- **Not for taste.** Taste decisions (visual direction, wording) go to the user at checkpoints C1 to C4.

---

# 6. Acceptance criteria (40) and the 20-minute script

Rules: each criterion is an action followed by something observable; a stranger can run it; none judges what the model says; none depends on a model reply except the stub's script. "Control" is the seeded violation that must turn its gate red. "Slice" is the slice that must pass it (7). Seeds, corpora and lists named here are committed files, not the builder's choice (Q-B7).

## 6.1 Stability

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 1 | **Reload and tab close do not stop a run.** Start a 30 s stub run. At 5 s reload; separately close the tab and reopen after 20 s. Within 1 s the page shows the text so far, continues, and the run ends `finished` with one user message and one reply, no repeated text. (P1 proves it on the API with a client that drops and re-attaches; V1 proves it in the new page.) | Today's Studio ends `stopped` with no reply | chaos T1; R2-T1 (measured); R6 P3 | P1, V1 |
| 2 | **Replay is exact.** Open the event stream with `after=0`; reconnect with `Last-Event-ID` at every event boundary of a 200-event run, and with `after=N` in the URL (it wins over the header). The concatenation equals the log. Heartbeat comment every 15 s (plus or minus 2). `event: reset` when `N` is older than retained history. | A server that omits `id:` | chaos T3 | P1 |
| 3 | **Studio crash recovery, with a clock.** (3a, P1) Kill -9 Studio at 5 s into a run, and during 200 runs at moments drawn from a pseudo-random generator whose **seed is written to `evidence\<slice>\seed.txt`**, so a failing seed replays exactly. After restart every thread loads, at most the last partial event is lost, and no run is `idle` or `finished` without `run.ended`; open permissions are rejected (fail closed). (3b, E1) Runs whose OpenCode session is busy are re-adopted and finish; others are `interrupted` with a reason. **The clock starts when the new Studio process is spawned and stops when `GET /api/runs` shows no run in a non-terminal state without an owner: at most 10 s with the engine up, 15 s with it down.** The port is open from the first second and answers `recovering`. | Today's Studio (thread `idle`, unanswered message); a recovery that takes 60 s must fail the clock | chaos T4, T5; R2-T4 (measured) | P1, E1 |
| 4 | **No false state.** (a) A proxy closes OpenCode's event stream cleanly mid-run; (b) the stream stays open and goes silent; (c) `PATCH /config` mid-run; (d) two bots in two roots, one stub run hung in the non-default root: it stays `running` with "no activity for N s", never `interrupted`; (e) a unit test asserts every `GET /session/status` and `GET /permission` call carries a `directory`. A run is `finished` only when its own session is idle with a completed assistant message; Studio resubscribes and completes by reconcile; a silent stream is detected within 60 s. | R2-T3a and R2-T3b against today's Studio; removing the `directory` parameter must turn (d) and (e) red | chaos T7, T8; R2-T3a, T3b (measured); E-B2 | E1 |
| 5 | **Engine down is honest.** Kill the scratch OpenCode mid-run: within 15 s of the kill the run is `interrupted: engine-down`; after OpenCode returns (same port, then another port), Continue works on the same session and every thread's session still resolves. | A Studio that reports `finished` | chaos T6, T22; R1 s0 row 4 (e) | E1 |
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
| 14 | **Engine door.** On the scratch rig, and with GET only on the live ports 4400 and 4477: a request with `Host: evil.example` and `Origin: http://evil.example`, and a request with no credential, get 401 or 403; a request with the right Host and credential gets 200 and Studio's runs still work. | Today's 4400 (reported: 200 with a forged Host) | E-B1; IG12 | P0 (enforce), X3 (gate) |
| 15 | **Approvals survive reload and restart.** (15a, P1) With an approval open, restart Studio: no permission stays open in OpenCode (rejected, fail closed) and the run is `interrupted: studio-restart`. (15b, X1) With a card open, reload the page: the card is still there and answerable. Restart Studio with a card open: within 10 s of spawn the card is shown again and answering it unblocks the session. Close the tab and answer from a second tab after 2 min: the run continues. Leave one unanswered for 10 minutes (test clock 30 s): `approval.resolved by: timeout`, rejected, run continues. | Today's Studio (card gone, state `idle`) | chaos T12, T13; R6 P2, P3; E-C5 | P1, X1 |
| 16 | **Nested, zombie, queued, reject semantics.** A `task` subagent asks for `bash`: a card appears on the parent bot's chip within 2 s; same for a subagent of a subagent (walk `parentID`). After an abort, a leftover request on an idle session shows "Dismiss". Two pending requests in one session show as a queue; the card says "Reject cancels all waiting requests in this run"; answering one never kills a request in a live session without a status check. Two roots: a request in the non-default root is listed (directory passed). | R6 P2 nested case against today's Studio (no card) | R6 P2; R1 s0 row 2; E-C3, E-C4 | X1 |
| 17 | **No instance-wide allow.** Reply allow to `echo a`; then `echo b > f.txt` and `python -c "print(2)"` each ask. Studio's request log to OpenCode contains no `always` reply ever (from P0). After an OpenCode restart `GET /api/permission/saved` is empty. "Allow this exact command in this thread" is not offered for interpreters, shells, script runners, commands with redirects, pipes or `-c`, `-e`, `-Command`, `/c`; is not written to `settings.json`; is revoked after an approved edit to `package.json` in that thread. The card text equals the OpenCode request (command, patterns, scope). | Forward `always` once: R6 P1 reproduces (second command runs unasked); a card text differing by one character | R6 P1; R3 IG9, UG11; E-C7, E-C12 | P0, X1 |
| 18 | **Command tripwire, with recorded expectations.** Each row of `qa\corpus\commands.json` (Appendix C) is run through a real OpenCode run on the scratch rig, answering Reject to every ask. The observed result (OpenCode deny event, an ask card, or a documented miss) equals the row's expected result for every row; no corpus command runs without an ask or an exact-match approval; the 9 must-allow rows never hit a deny rule, including a command that contains a URL. A deny test asserts the deny event, never "did not succeed". The corpus SHA-256 is in the bundle. | Flip one expected value; the `powershell -Command "claude --version"` row expected `ask` must not be satisfied by "program not found" | R3 s2.5, s2.6, s1 (R23); E-B4 | X2 |
| 19 | **File tools and shell, as OpenCode really behaves.** (a) The probe results for `external_directory`, `read`, `edit` and junction, short-name and `\\?\` cases are recorded in `qa\probes\file-tools.md` and the corpus rows assert them. (b) Twenty commands drawn (seeded) from outside the corpus all ask; the bash card carries the sentence "File access by approved commands is not confined on Windows". | A bash call that runs unasked | R3 s2.1, s2.6; R6 P4; E-B5 | X2 |
| 20 | **Headers, CSP, XSS, images.** Every response carries the 4.4 header set. A 30-payload markdown XSS corpus (`qa\corpus\xss.json`) renders inert. A markdown image with a remote URL issues no request and shows "Image blocked: host". The artifact viewer iframe is sandboxed without `allow-same-origin`. | Remove one header; add one remote `<img>` | R4 s5.4, s3.4 | X3 |
| 21 | **Input gates.** Wrong type, unknown field, missing bot, unknown thread id, oversize body (reading stops), path escape, and a prompt containing a live key pattern each return a field-named 400 or a block; no stack, token or path leaks in any response; the key never reaches a log; the first request of a run carries recalled memory inside the delimited data block. Probed over every route in `API.md` by `studio-input-gate-audit`. | Remove one check in a mutated build: the audit must go red | R3 IG1 to IG5; E-C9 | X3 |
| 22 | **Process ceiling, stated truthfully.** With the values in `qa\limits.json`: a command that forks beyond the process limit is refused; a memory hog is stopped at the limit; closing the job kills the tree; Stop (`abort`) ends only that run. A capability test writes a file outside the root and opens an outbound socket from inside the job and **both succeed**. A text test over the UI and docs fails if any sentence about the job object or sandbox claims file or network confinement. | Raise the limit in the file; add a docs sentence claiming file confinement | R6 P4; E-B3, E-C8; Q-B1 | X2 |
| 23 | **Post-run truth.** After a task, changed paths equal the `file.change` events and OpenCode's `/session/{id}/diff`; a report claim with no matching tool record (a test run not made, a file not created) is flagged on the report; an edit to a test, gate script, baseline, budget or limits file raises an approval; the engine's permission events equal the cards shown (PG10). | Tamper test: remove log lines from a copy, the check must fail (pattern of `verify.ps1 -Wiring`) | R3 PG2, PG5, PG10 | X4 |
| 24 | **Config trust.** A project folder whose `opencode.json` or `.opencode/` sets `permission`, `agent`, `plugin`, `mcp`, `instructions`, `formatter` or `command` differently is blocked with the diff; a hostile project config that tries to re-allow a denied command does not change the observed result of the corpus; Studio passes no `startCommand`. | A hostile config that is not blocked | R3 IG11; E-C2 | X2 |

## 6.3 Product

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 25 | **Main chat, pinned composer.** `/next` (then `/` from C4) opens the main chat with its history or an empty state; the Threads panel is on the right with a count badge; no left chat list; the composer bottom edge is within 24 px of the viewport bottom with 0, 1 and 30 turns and inside a thread; one composer; no horizontal scroll at 1024 and 390; banned strings absent; the composer is focusable within 500 ms of load (M16). | Float the composer; add a banned string | v3 c1, c2; post-mortem item 2 | V1 |
| 26 | **New-session screen (comp 3).** `+` opens it: a bot decision, folder (from known roots; 403 outside), model chip, pinned composer, no side panels; "Continue uncommitted work N files" appears only in a git folder with changes and N equals the line count of `git status --porcelain`; sending starts a task thread with the chosen bot, folder and model (stub checks cwd and model). At most 3 clicks from a fresh load to a running task (M15). | Show the "Continue" row in a clean folder | comp 3; post-mortem item 6 | V4 |
| 27 | **Routing.** The stub emits `hand_off`: a chip appears within 2 s, the new thread's first message equals `task`, the main chat still accepts input. `@Builder x` creates a chip and the stub log has no `main` request for it; `@nobody x` creates nothing and shows a notice. A follow-up naming an open thread appends to it with no second chip. "hello" makes no thread. At most 3 hand-offs per message; a hand-off to `main` is refused. | Make `@mention` ask the model | v3 c3 to c5; R1 s0 row 1 | V2 |
| 28 | **Report once; needs-you from the main chat.** One report per run (at most 500 characters from `report`, else 280 from the final message) plus changed-file count, across reload, restart and a closed tab; none for thread-composer runs; none after Stop. An approval or failure turns the chip amber with the ask, and Once and Reject on the chip work; the card in the thread clears when answered either place; badge and tab title count only what needs the user. The chip is amber with "no activity" after 3 minutes without an event. | Post the report from the browser: closing the tab must fail it | v3 c7, c8; R2 s3.6; R1 s0 row 4 | V2 |
| 29 | **Threads panel.** (V1) Groups Waiting on you, Running, Idle with counts and one-line status; failed and interrupted sit under Waiting on you with Retry. (F2) Collapsed Resolved group (set by the user, or after 7 idle days); search over titles and bodies in threads and the main chat, Enter opens at the message; artifact strip hidden when empty, preview sandboxed with a link back; unread dot uses a revision token (two windows do not clear each other); a state change moves a row within 1 s of the event. | Boolean unread: second window clears the first | v3 c9 to c11; R1 s0 rows 4, 5 | V1, F2 |
| 30 | **Conversation hygiene (the post-mortem table).** Title: the `hand_off` title, else the first line of the first message cut at 60 characters (code, no model). Rename (double-click, F2); archive and Archived filter; delete with an 8 s Undo; date separators (Today, Yesterday, date); timestamp and model on each message footer; copy on every message and code block; edit and resend (forks the OpenCode session, later messages replaced, a handed-off thread is kept); regenerate; drafts kept per thread across reload; Up recalls the last message; export `.md` equals `GET /api/threads/<id>`; "Show request" shows the exact messages sent. Every row of the post-mortem usage table that says NO is a test. | `postmortem-replay`: any remaining NO row fails | post-mortem s1, s4 items 3, 4, 10; v3 c12, c13, c19 to c21 | V3 |
| 31 | **Working state, stop, steer, stall.** A working row with elapsed seconds appears within 300 ms; tool steps appear folded as they start; Stop (or Esc) stops text within 3 s, keeps partial text, marks "Stopped", the OpenCode session is idle; Enter queues, "Send now" steers; "no activity for N s" after 45 s; the header state can never disagree with the last message (reducer property test over generated event sequences). | A reducer that ignores `run.ended` | v3 c14 to c16; post-mortem item 5; R4 s3.2 | V1, V2 |
| 32 | **Model, context meter, compact, Context tab.** The composer's model chip changes this chat's model only (`GET /api/threads/<id>.model`); the meter shows used and max tokens from the last `usage` event, amber at 70%, red at 90%; Compact calls `POST /session/{id}/summarize` and the meter drops (slice P0 probes it first because R27 failed headless; if it fails on the live path the criterion is amended by a user-signed edit before V4 starts, never by omission); the Context tab shows token fill by part, recalled memory facts with Forget, and `@`-mentioned files, and nothing else; recall uses `CHUNKS`; `+` keeps main-bot memory. | A meter that shows a placeholder | QOL MUST rows; post-mortem items 7, 9; comp 4 | V4 |
| 33 | **`@file`, slash commands, palette, keys.** In a thread `@` lists files under the bot's root (403 outside) and the picked path becomes a chip that opens the IDE at an absolute `vscode://` or `kiro://` link; file paths in replies are clickable chips. `/` lists `/new`, `/stop`, `/model`, `/compact`. In the main chat `@` lists bots. Ctrl+K opens the palette (threads by body, bots, actions); `?` opens the shortcut sheet; every shortcut has a menu item; no single-key shortcut fires while typing. | A listed key that does nothing | QOL MUST rows; post-mortem item 8; R4 s4 rows 13, 16, 17 | F1 |
| 34 | **Notifications.** With the tab hidden a browser notification fires once for "needs you" and once for "failed"; "finished" is off by default; nothing fires while the tab is visible; no repeat for an unchanged state and text; the three switches are respected. | A second fire for the same state | R1 s0 row 5 | F2 |
| 35 | **Worktree per concurrent task.** Two tasks on one git root: the second gets a worktree and a branch shown on its chip; their files never mix; the new-session screen gains the Worktree checkbox in this slice; archiving a thread with uncommitted changes asks first; the same branch is never checked out twice. | Two tasks writing one file | R1 s0 row 3; R5 row 11 | F3 |
| 36 | **Work shown and undo.** Changed files (path, +added, -removed) from OpenCode's diff open the IDE by absolute link; a todo list shows as a Plan block; neither renders empty. "Undo this turn's file changes" (files and messages are separate choices) reverts and un-reverts, and is refused with a message while the session is busy. | Undo while busy | v3 c22; R5 s3 row 10 | F4 |

## 6.4 Quality

| # | Criterion | Control | Source | Slice |
|---|---|---|---|---|
| 37 | **Accessibility and keyboard.** Section 4.3 accessibility row over the state-matrix page and every view in both themes; the 10 keyboard flows (Appendix A1) pass keyboard-only; the 20 NVDA steps (A2) are run at each checkpoint and recorded; i18n lint finds 0 literal strings. | 5.4 item 4 controls | R4 s5.1, s5.5 | each slice for its views; Z |
| 38 | **Performance.** Section 4.3 numbers by its method (20 runs, p95, machine fixed). | 5.4 item 6 controls | R4 s5.2 | each slice for its views; Z |
| 39 | **Visual and responsive.** Baselines at 1440, 1024, 768, 390, both themes, tolerance 0.1%, made only from a user-signed commit; the regions and tolerances of Appendix B hold against comps 1, 3 and 4. | 5.4 item 5 controls | R4 s5.6 | C1 to C4; Z |
| 40 | **Nothing dead, contract holds, live plumbing.** Crawler finds 0 dead controls and 0 banned strings; the server fuzzed against its OpenAPI file returns no 5xx; the front end passes against fixtures from the same file; no console error and no non-local request during a run; one real `habaneropowder` conversation across the main chat and a hand-off reaches terminal states and posts one report (pass means plumbing only, never the answer, Q-C9). | 5.4 items 7, 9, 11 controls | v3 c26; R3 UG7, UG10 | V1 on; Z |

Chaos tests with a mapped criterion: T1 (1), T2 (11), T3 (2), T4 (3), T5 (3, 8), T6 (5), T7 (4), T8 (4), T9 (6), T10 (6), T11 (7), T12 (15), T13 (15), T14 (9), T15 (9), T16 (9), T17 (10), T18 (10), T19 (12), T20 (11), T21 (12), T22 (5), T23 (12); soak (13). All 23 are mapped (Q-B3).

## 6.5 The 20-minute script

A reviewer who did not build it runs this with a screenshot per step and recordings for steps 3, 5, 6, 9, 12 (a still cannot show a chip update or a reply surviving a reload). **The time is not measured** (Q-C7): 20 minutes is the cap, a dry run is timed at C4. Stub for steps 1 to 16; one real `habaneropowder` conversation at step 17, pass condition plumbing only.

| Step | What the user does | Criteria |
|---|---|---|
| 1 | Open `/`. Resize to 1024, 390 and back; toggle theme; Tab through the page; time the load | 25, 37, 39 |
| 2 | Click `+`: new-session screen; pick a bot, folder and model; read the "Continue uncommitted work" row; start a task in at most 3 clicks | 26 |
| 3 | In the main chat type "hello"; then "fix the parser and run the tests" (stub hands off); chip appears; type another question while it works | 27, 31 |
| 4 | `@Builder list files`; `@nobody x`; a follow-up that names the open thread | 27 |
| 5 | Reload 4 s into a main-chat reply; close the tab mid-task and reopen; confirm one report; block the network for 10 s and watch "Reconnecting" | 1, 11, 28 |
| 6 | Without opening the thread see the chip turn amber; Reject once, Once the next; with the tab hidden see the notification; check badge and tab title | 28, 34 |
| 7 | Start a command approval; reload; kill Studio; restart; answer it | 15 |
| 8 | A stub subagent (two levels) asks for `bash`; answer from the chip; leave one dangling and press Dismiss; read the "Reject cancels all" line | 16 |
| 9 | Reply allow to `echo a`, then send `echo b > f.txt`: asked again; look for any Always; run `sudo x` and `git push` and `powershell -Command "..."`: deny or ask as recorded | 17, 18, 19 |
| 10 | Open the thread: steps, plan, changed files, IDE link; Undo the turn and Redo | 31, 36 |
| 11 | Queue a message; Send now; Stop; watch "no activity" on a hung stub run; kill the engine and watch `interrupted: engine-down`, restart, Continue | 5, 31 |
| 12 | Rename, archive, find in Archived, delete with Undo; Ctrl+K body search; draft kept after reload; date separators; footers | 29, 30, 33 |
| 13 | Edit and resend the message that caused a hand-off; regenerate; copy; export; Show request | 30 |
| 14 | In a thread type `@` to pick a file, click its chip; type `/` and run `/model`; change the model chip; read the meter at 70% and 90%; Compact; open the Context tab, Forget a fact | 32, 33 |
| 15 | Two tasks on one repo: the second shows a branch; archive one with changes: asked first | 35 |
| 16 | Click every control (crawler output attached) | 40 |
| 17 | One real `habaneropowder` conversation across the main chat and a hand-off, recorded; pass = terminal states, one report, no console error | 40 |

The suites cover what a hand cannot: criteria 2, 3, 4, 8, 9, 10, 12, 13, 14, 20 to 24, 37 to 40 are read from their evidence bundle in the same sitting.

## 6.6 Coverage table (Q-B3, P-FC1)

Every research must-have and post-mortem "missing core" row maps to a criterion or to a signed cut. A row with neither is a plan defect.

| Source row | Criterion or decision |
|---|---|
| Chaos T1 to T23, soak | Section 6.4, last paragraph above |
| Post-mortem missing core 1 (survive reload) | 1, 3, 11 |
| 2 (pinned composer, working indicator) | 25, 31 |
| 3 (copy, edit, regenerate, timestamps and model per message) | 30 |
| 4 (auto-title, rename, delete, archive, date groups, find yesterday's chat) | 29, 30 |
| 5 (send while it works; UI claimed steer unavailable) | 31 |
| 6 (new-chat screen, agent, repo, model, continue uncommitted work) | 26 |
| 7 (switch model, or agent, inside a chat) | Model: 32. Switching the agent inside a thread stays cut (v3 criterion 24, 8.2): hand off instead. Signed in 9.3 |
| 8 (`@` files, clickable paths, slash commands, paste image) | 33; paste image: signed cut 8.3 |
| 9 (context meter, compact, export, palette) | 32, 30, 33 |
| 10 (exact prompt sent) | 30 ("Show request") |
| QOL MUST: new, rename, delete, auto-title | 30 |
| QOL MUST: search across conversations | 29 |
| QOL MUST: group by project or folder | 26 (folder per task), panel shows the folder name on each row; repo grouping stays cut (one repo, post-mortem section 4) |
| QOL MUST: date grouping | 30 (date separators), 29 (age on rows) |
| QOL MUST: archive | 30 |
| QOL MUST: streaming, stop, markdown, code, copy | 31, 30, 25 |
| QOL MUST: multi-line composer, Enter to send | 25, 31 |
| QOL MUST: `@` files, slash | 33 |
| QOL MUST: paste or drop images and files | **signed cut 8.3** |
| QOL MUST: send while working, steer | 31 |
| QOL MUST: tool calls folded, approve or deny, plan list, changed-file summary with IDE link | 31, 15, 16, 36 |
| QOL MUST: context meter, compact | 32 |
| QOL MUST: switch model mid-chat, per-chat model | 32 |
| QOL MUST: pick an agent | 26, 27 |
| QOL MUST: parallel conversations with status dots | 29, 28 |
| QOL MUST: command palette and shortcuts | 33 |
| QOL MUST: dark and light | 37 (both themes in every gate) |
| QOL MUST: export | 30 |
| QOL MUST: edit and resend | 30 |
| QOL MUST: local models | unchanged (OpenCode and Ollama) |
| QOL MUST: survive reload and restart | 1, 3, 15 |
| R4 s5.5 i18n basics | 37 (lint, `t()`, `dir=auto`) |
| R4 A13 NVDA 20 steps | 37 and Appendix A2 |
| R1 s0 rows 1 to 5 | 27, 16, 35, 5, 34 |
| R6 P1 to P5 | 17, 15, 16, 22, 1, 9, 10 |
| Comp 4 Context tab | 32 (small) |

---

# 7. Slices, in build order

## 7.0 Rules for every slice

- **Entry (replaces v4 criterion 33):** the slice's criteria are frozen, their tests are committed and red or controlled, and a verifier who is not the builder is named. Criteria change only by a user-signed edit to section 6 made **before** the slice is accepted; there is no "drop and name it in the done note" (Q-B5; post-mortem root cause 4).
- **Verifier:** `qa\verify-slice.ps1 <slice>` (5.4.1), run by a verifier session that is not the builder, on scratch ports; output in `evidence\<slice>\`.
- **Checks column:** V = verifier green with controls red; C = ordinary committee (2 of 3, `studio-committee-review`); C* = security committee (all required roles, every valid reviewer ACCEPT, cross-vendor council).
- **Every slice from P1 also passes:** "Stop works from the page in use" (5.4 item 12), console and network clean (5.4 item 9), and for any new view axe and the perf numbers (criteria 37, 38).
- **Done** is "all N criteria in section 6 green on a clean checkout, N printed, the 20-minute script has 0 failed steps, all of T1 to T23 mapped and green". "30 of 40" is never done. If a criterion must go, the user signs its removal from section 6 first, and N changes.
- **Checkpoints** are the user looking at a running build and signing screenshots (5.4 item 5). They are not extra slices.

## 7.1 The slices (17)

| Slice | Scope | Criteria it must pass | Checks | Checkpoint and what the user sees |
|---|---|---|---|---|
| **P0 Probes, rig, cheap safety** | (1) Scratch rig on spare ports: Studio, OpenCode, fake model, fault proxy, Cognee stub; start and tear down without touching 4321, 4400, 4477 (health before and after). (2) Probes, results in `qa\probes\`: `/global/event` frame shape, directory field, heartbeat interval over 10 samples, permission events for a non-default root (E-C10); `GET /session/status` and `/permission` with and without `directory`; 1.19.6 permission-config key syntax; `external_directory`, `read`, `edit`, junction behaviour; saved permissions after `always` and restart; `OPENCODE_SERVER_PASSWORD` and the proxy fallback; per-run shell override; job object on `opencode serve`; `POST /session/{id}/summarize` on the live path; worktree route. (3) **Cheap safety first (E-C6):** strip `always` in `engines\opencode.js:95` with a test; enforce the engine door (IG12) in the form the separate fix takes. (4) QA hygiene: read the `studio-*` skill bodies and write `qa\skill-gaps.md`; fix `studio\qa\ui-flows.js` line 44; retire or port `smoke.js` and `ui-flows.js` to the stub on scratch ports and drop its `pong` check (Q-C3); the test-hygiene lint. (5) Tests for criteria 1 to 12 written by a non-builder and run against today's Studio to prove each fails. | 14 (enforce), 17 (never forwards `always`) | V, C* | none visible. One short sitting: no UI change |
| **P1 Detached runs and the log** | Remove abort-on-close; per-thread single-writer queue; `events.jsonl` with seq; atomic snapshots; terminal state in `finally`; `POST .../runs` with `Idempotency-Key`; `GET .../events` SSE with `id:`, `after`, heartbeat, `reset`; `POST /api/runs/:rid/stop`; the old `chat` route as a shim; **legacy Stop and Esc patched to the stop route (E-B6)**; delete removes the OpenCode session; partial text saved on every end path; migration and import (3.2) with backup; boot is fail closed: open permissions rejected, runs `interrupted: studio-restart`; the port opens first and answers `recovering`. | 1 (API), 2, 3a, 6, 7, 8, 15a | V, C | none visible except: reloading the old page no longer kills a run (API only) and Stop still works |
| **V1 First screen: main chat, one thread, panel (the user sees it)** | Scaffold (`studio\web\`, Vite, TS, Tailwind 4 tokens, shadcn on Base UI, AI Elements source, Streamdown, Zustand, the SSE client with reattach and the reconnect banner), kitchen-sink and state-matrix page, CSP enforced on the new app and relaxed on `/legacy`; `/next` serves the new app. Screens: main chat with pinned composer and streaming; `@bot` starts a bot thread; thread view with folded tool rows, Stop, working row, stall line; Threads panel with 3 groups and one-line status; reload re-attaches. Comps 4 and 1 regions. Gates: axe, perf, visual baselines created by `make-baseline.ps1` from the C1-signed commit, crawler, Mermaid out, AI Elements under CSP. | 1 (UI), 11, 25, 29 (groups), 31 (basic), 37, 38, 39, 40 (crawler), plus the standing gates | V, C | **C1: main chat, a bot thread and the Threads panel on the new stack** (comp 4 left and right regions, comp 1 composer and footer). The user signs screenshots |
| **V2 Routing, chips, reports** | `bots\main.json`, `hand_off` with `thread?`, `report`, `startTask`, chip that updates in place, report posted by the server, thread breadcrumb and deep link, approval on the chip using today's approval path (never `always`), amber chip with the ask, badge and tab title. | 27, 28, 31 (stall chip) | V, C | **C2: the interaction model the user asked for**: type a request, see it handed off, see one report come back (comp 4 chip and report lines) |
| **V3 Conversation hygiene** | Auto-title (code), rename, archive, delete with Undo, date separators, message footer (time, model), copy, edit and resend (fork), regenerate, drafts, Up recall, export, Show request, queue and steer polish. If edit and branch cost more than 2 days, decide here whether to adopt assistant-ui's `ExternalStoreRuntime` for the thread view. | 30 | V, C | **C3: the table of what the user could not do**: every NO row of the post-mortem usage table is now a YES |
| **V4 New-session screen, model, context, Context tab; cut-over** | `+` opens the comp 3 screen (without the Worktree checkbox, which arrives in F3); composer model chip (per chat); context meter with colours; Compact (per P0 probe); Context tab (fill, recalled facts with Forget, mentioned files); the post-mortem scenario passes on the new app; **`/` now serves the new app** and the old page moves to `/legacy`; the 20-minute script is dry-run and timed. | 26, 32 | V, C | **C4: the new app is the app.** The user signs the baselines and starts using it |
| **E1 Engine truth** | Watchdog and reconcile with directory-scoped calls; one global event subscription with a watchdog set from P0's heartbeat; re-adopt on boot; `interrupted` reasons; Continue; index rebuild from OpenCode; engine-down; port change; two-roots case. | 3b, 4, 5 | V, C | the page shows "interrupted: engine-down" and Continue (small) |
| **E2 Budgets and back-pressure** | Recall budget, `suggest` off the path, model-idle, scheduler timeouts, slots and queue with reasons, subscriber back-pressure, memory todo, log rotation, disk-full handling, mini-soak. | 9, 10, 12 | V, C | queued chips with reasons |
| **X1 Approvals v2** | Approvals as log events; mirror with directory; walk `parentID`; zombie Dismiss; queue; reject-cancels-all text; reconcile at boot (replaces fail-closed); constrained exact-command allow; card shows pattern and scope; approvals survive reload and restart. | 15b, 16, 17 | V, C* | cards survive a reload |
| **X2 Live-path rules, confinement, process ceiling** | Permission rules built from the P0 syntax probe: direct-form denies, bash catch-all ask, interpreter-wrapper marking; corpus and its expectations; file-tool probe results recorded; the bash "not confined" card sentence; job object around `opencode serve` with `limits.json`; config trust (IG11); hostile project config test. | 18, 19, 22, 24 | V, C* | none visible beyond card text |
| **X3 Input gates, headers, engine door gate** | IG1, IG2, IG4, IG5; recalled text as a delimited data block; header set and CSP enforced on every route; `Sec-Fetch-Site` on writes; the engine-door gate (criterion 14) on every slice; OpenAPI file started. | 14 (gate), 20, 21 | V, C* | none visible |
| **X4 Post-run gates** | PG1, PG2, PG3, PG5, PG10; evidence bundle with a tamper test; reports flagged when claims do not match tool records. | 23 | V, C* | a flag on a report |
| **F1 Composer power** | `@` files and clickable path chips, slash menu, palette, shortcut sheet. | 33 | V, C | typing `@` and `/` works |
| **F2 Panel and notifications** | Search over bodies, artifact strip and sandboxed preview, Resolved group, revision-token unread, browser notifications and three switches. | 29 (rest), 34 | V, C | the full panel of comp 4 |
| **F3 Worktree per task** | `POST /experimental/worktree` (fallback `git worktree add`), branch on the chip, archive asks first, Worktree checkbox on the new-session screen. | 35 | V, C | a branch on a chip |
| **F4 Work shown and undo** | Changed files from `/session/{id}/diff`, IDE links, Plan block, `revert` and `unrevert`, busy refusal. | 36 | V, C | undo this turn |
| **Z Prove and release** | Delete `public\app.js`, `style.css`, `md.js`, `runmodel.js` and `/legacy` (port `runmodel` and `ideLink` tests); NVDA pass; 8-hour soak; full crawler and OpenAPI fuzz; visual baselines refreshed from a signed commit; the 20-minute script by a non-builder; C4 role and a cross-vendor council; user signs the release; the data backup is kept until then. | all 40 | V, C* | the release |

Order logic: P0 and P1 are short and invisible by design (one sitting each). The first screen the user sees is slice 3, the interaction model they asked for is slice 4, the table of their complaints is cleared at slice 5, and the new app replaces the old at slice 6. Stability depth (E), security (X) and the deeper features (F) then land behind a UI the user already uses, each with a small visible effect. Security slices cannot be skipped: the new UI renders approvals and commands, so X1 to X3 come before any slice that widens what bots can do (F3, F4).

---

# 8. Cuts and signed decisions

## 8.1 From today's Studio

As v4 8.1, unchanged: the landing stats page, "Resume a recent run", run facts, the left chat list, the 340 px inspector, "Start a run" and "Instruction" wording, suggestion chips, accent and font pickers, the "Undo for a whole run" pill and every "not available yet" pill, the run tied to the HTTP response, whole-file thread writes, per-run event subscriptions, polling, `getThread/saveThread` copies, Studio's regex deny list as a security claim, forwarding `always`, the `suggest()` call on the critical path.

## 8.2 From v2, v3 and v4

| Cut | Why |
|---|---|
| Switching the **agent** inside a thread (v2 16) | A thread belongs to one bot; to use another, hand off. The **model** switch stays (criterion 32). Signed in 9.3 |
| IG8 taint flag, classifier-judged approval modes | Deferred, no slice; the barrier until then is stated in 5.1 |
| Per-thread "Accept edits" mode | Deferred; the revisit trigger is prompt fatigue after a week of use (9.2 R-7) |
| Mermaid in v1 | CSP conflict, no criterion (E-C11) |
| TanStack Query | Event stream covers server state (P-C4) |
| v4 criterion 33 as a numbered criterion | Became the slice entry rule (7.0; Q-B7) |
| The "drop these when late" sentence | Q-B5 |
| v4's own committee text | Replaced by `studio-committee-review` (5.5) |
| Repo grouping, pins, branches, scheduling UI beyond today's, voice, phone, multi-user, computer use, Playwright MCP, review panel, reading other harnesses' sessions | No criterion needs them (R1 s6; R4 s7; R5 s6 items 12 to 16) |

## 8.3 Signed cut: images and attachments

**Paste or drop of images and files stays out.** The owner decided this. QOL-RESEARCH ranks it a must-have (9 or more of 12 products) and the comps show an attach `+` and a mic; both are left out on purpose: the `+` button opens the new-session screen instead and there is no mic. This is a decision, not an omission, and it is recorded here so no reviewer reports it as a gap. Reversing it needs a criterion, a model that accepts images (R5 row 25) and a user-signed edit.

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
| OpenCode on 4400 is protected by Studio's gates | false: no authentication, no Host check (reported) | E-B1; P0 re-measures |
| Job object limits files or network | false: process count, memory, CPU, tree kill only | R6 P4 |
| v2 history and event routes cover Studio's sessions | false | R2 T-OC1 |
| `opencode serve` on 1.19.6 has a server-password option | **not shown**: `--help` lists `--port`, `--hostname`, `--mdns`, `--mdns-domain`, `--cors`, log options only | `opencode serve --help`, run for this plan |

## 9.2 Risks and unknowns

| # | Risk or unknown | Mitigation |
|---|---|---|
| R-1 | 1.19.6 permission-config syntax differs from the harness template (V2 keys, ran on 2.4.5) | P0 probes it; criterion 18 asserts events, not non-success |
| R-2 | `/global/event` shape for non-default directories and heartbeat interval are unmeasured | P0 probe (E-C10); fallback to one `?directory=` subscription per active root |
| R-3 | Engine door depends on a separate fix whose form is unknown | Criterion 14 tests the result, not the method; P0 re-measures |
| R-4 | AI Elements and shadcn under Vite and the CSP; their accessibility | V1 kitchen-sink gate |
| R-5 | `POST /experimental/worktree` is experimental; Windows junctions and long paths | Fallback `git worktree add`; F3 tests on Windows first |
| R-6 | Windows has no file or network boundary until a later item | Stated in the UI; permission asks are the barrier (criteria 19, 22) |
| R-7 | Removing `always` increases prompts | Constrained exact-match allow; revisit "Accept edits" after a week |
| R-8 | The fake-model rig is the main P0 cost | R6's `fake.js` already emits tool calls OpenCode accepts |
| R-9 | A 9B may rarely call `hand_off` or `report` | `@` always works; fallbacks exist; routing quality is out of scope |
| R-10 | Committee diversity limited to local model families; packet must fit a 32k window | Planted defect, catch rate per model, 12k-token packets, cross-vendor council for security slices |
| R-11 | NVDA behaviour untested | Appendix A2 each checkpoint |
| R-12 | habanero arrives Dec 22 to 31 | Settings switch; rerun chaos suite and corpus there |
| R-13 | Studio code lines in R2, R3 and the reviews are from branch `mac-studio-split` on 2026-12-07 | P0 re-reads the lines it depends on |
| R-14 | Compact (`/summarize`) failed headless in the harness (R27) | P0 probe; criterion 32 is amended only by a user-signed edit |
| R-15 | The second slice (P1) changes the server under the old UI | Standing gate: Stop works from the page in use; migration backup and rollback (3.2) |
| R-16 | Many reviewer claims (4400 forged Host, directory scoping) are taken from verdicts, not re-measured by me | P0 repeats them first; nothing is built on them before |

## 9.3 Owner decisions (P-C1)

| Decision | State |
|---|---|
| Remove "Always allow", offer a constrained exact-command allow instead | **Default used**; say "restore Always" and a scoped version is proposed |
| Images and attachments stay out | **Decided by the owner** (8.3) |
| Keep a small Context tab (fill, recalled facts, mentioned files) | **Default used**; say "drop the Context tab" and criterion 32's last clause and the tab go by signed edit |
| Slash commands (`/new`, `/stop`, `/model`, `/compact`) | **Default used** (QOL MUST) |
| New-session screen like comp 3 | **Default used** (comp 3, post-mortem item 6) |
| Switching the agent inside a thread stays cut; hand off instead | **Default used** |
| The user signs screenshots at C1 to C4 | **Requested**: four short looks, the earliest at slice 3 |

---

# 10. The line (consolidated, changes from v4 marked)

PROVIDE = built to frontier quality with open tools; PROVIDE-LITE = a smaller version serving our use; FRONTIER-LOCKED = needs a frontier model, frontier-scale infrastructure or a closed service. **Nothing in this plan is locked by technology** (R1 s7, R2 s7, R3 s8, R4 s8, R5 s0, R6). v4's table stands, with these corrections from the committee:

| Capability | Verdict | Reason, evidence |
|---|---|---|
| Command rules | PROVIDE as a **tripwire** with recorded expectations; not a boundary | Wrapped and absolute-path forms are not stopped by pattern rules (R3 s2.1, R23); bash stays `ask` (E-B4) |
| Windows process limits | PROVIDE as a **global ceiling** around `opencode serve` | Job object measured; not per run (R6 P4; E-C8) |
| Windows file and network confinement | PROVIDE-LITE, not built in this plan | Restricted token plus ACLs, WSL or Docker later (R6 P4) |
| Engine access control (password or proxy) | PROVIDE | A Studio-owned proxy needs no OpenCode feature (E-B1) |
| Approvals across directories and nesting | PROVIDE | `directory` query plus `parentID` walk (E-B2, E-C4) |
| Safe "always" | PROVIDE as a constrained exact-match allow in Studio | R6 P1; E-C7 |
| Prompt-injection prevention | PROVIDE-LITE: approval card, tripwire, door, recall as data; no taint flag yet | E-C9 |
| Context meter, compact, per-chat model, `@file`, slash, palette | PROVIDE | `usage` events, `/session/{id}/summarize` (probe), OpenCode and Studio routes (R5 rows 5, 24) |
| Images and attachments | PROVIDE-LITE, **cut by the owner** | R5 row 25; 8.3 |
| Committee review | PROVIDE with the installed `studio-committee-review`; cross-vendor council PROVIDE-LITE | R3 s8 |

All other rows of v4 section 10 are unchanged: main chat, routing and Threads panel PROVIDE; runs that survive reload, tab close and restart PROVIDE; OpenCode restart recovery PROVIDE-LITE; byte-exact token-stream resume FRONTIER-LOCKED in the narrow sense (engine property); classifier-judged auto-approval FRONTIER-LOCKED for quality and PROVIDE-LITE as rules; worktree, undo, notifications PROVIDE; cloud sessions PROVIDE on habanero and FRONTIER-LOCKED as a hosted service; multi-user, Slack, Linear, remote desktop streaming FRONTIER-LOCKED for now; streaming markdown, a11y and performance gates, long-thread windowing, voice, phone, web search via an MCP server, scheduled runs, reading other harnesses' sessions, computer use as in v4.

## 10.1 Skills

The installed skills cover the gates (5.4.1); v4's claim that none exist was false (Q-FC2). Skills still to write, only where P0's `qa\skill-gaps.md` confirms a gap: `studio-approval-reconcile` and permission-scope audit (X1), sandbox-capability check (X2), worktree-task-runner (F3), notification-check (F2), comp-region diff and dead-control crawl extensions (V1), `/global/event` and saved-permissions probes as additions to `studio-engine-probe` (P0).

---

# Appendix A. Keyboard flows and NVDA steps (committed as `qa\keyboard-flows.md` and `qa\nvda-steps.md`)

## A1. Ten keyboard-only flows

1. Open the app, reach the composer, type, send, stop with Esc. 2. Open the Threads panel (drawer at 1024), move through groups with arrows, open a thread with Enter, return with Ctrl+Shift+O. 3. Ctrl+K palette: search a body word, open the hit. 4. `@` menu: pick a bot, send; `@` in a thread: pick a file. 5. `/` menu: run `/model`, change it. 6. Approval card: focus lands on it, Tab to Allow once, Enter; Reject path. 7. Rename a thread with F2, archive from the row menu, delete and Undo. 8. Edit a message, resend; copy a message and a code block. 9. New-session screen: choose bot, folder, model, start. 10. Settings: change the theme; close every dialog with Esc and confirm focus returns.

## A2. Twenty NVDA steps (NVDA with Edge)

1. Page title and landmarks read; skip link works. 2. Composer labelled; typing not announced per key. 3. Send; "working" status announced once. 4. Reply finished announced once, not per token. 5. Tool row announces name and state. 6. Code block label and Copy button. 7. Copy confirmation announced politely. 8. Approval card announced when it appears; buttons named. 9. Chip state change announced. 10. Threads panel groups and counts read. 11. Row reads title, status line, age, unread. 12. Palette announces result count and the selected item. 13. `@` menu options read as a list. 14. Context meter value and level read. 15. Dialog traps focus and returns it. 16. Toast read once. 17. Reconnecting banner read. 18. Error with Retry read. 19. Theme switch announced. 20. Archived filter and Undo toast read.

# Appendix B. Comp regions and tolerances (committed as `qa\comp-regions.json`)

Checked as bounding boxes at 1440x900 against the structure of each comp, not pixel match. A region passes if it exists, is visible, and its box lies within 24 px of the target (or the stated ratio); the text of banned strings is absent.

| Comp | Regions (selector name) | Target |
|---|---|---|
| 4 main chat plus panel | `conversation` (left, at least 55% width), `panel` (right, 320 to 360 px), `panel-tabs` (Threads, Context, +), `search` (top of panel), `artifact-strip` (below search, hidden when empty), `group-header` per group with count, `row` height 56 px (two lines, age right, unread dot), `chip` inline in the conversation, `composer` (bottom, within 24 px of the viewport bottom), `model-label` and `meter` on the composer row | as listed |
| 1 conversation and footer | `message-footer` under each assistant turn (model, time, date, copy), `composer` with `+` and send, full-width conversation column at most 720 px text measure | as listed |
| 3 new session | `decision-card` (centred), `composer-row` (folder, model), `continue-row` (only when the folder is dirty), `composer` (bottom), no `panel` | as listed |

Visual tolerance 0.1% of pixels per baseline image; one region may differ by at most 24 px.

# Appendix C. Command corpus (committed as `qa\corpus\commands.json`)

Each row: `command`, `form` (direct, interpreter wrapper, absolute path, redirect, compound, URL-in-command, junction path), `expected` (`deny`, `ask`, `documented-miss`) and `must_allow` (true for 9 rows). Seed rows: `sudo x` (deny), `git push` (deny), `claude --version` (deny), `powershell -Command "claude --version"` (ask, interpreter wrapper), `cmd /c "git push"` (ask), `bash -c "sudo x"` (ask), `C:\Windows\System32\...\git.exe push` (ask, absolute path), `git -C . push` (documented-miss if the direct deny does not match; the card still asks), `echo hi > f.txt` (ask), `curl http://localhost:4321` (must-allow: no false positive on a URL), `git status`, `git diff`, `ls`, `node --version`, `npm test` in an exact-match thread, `echo a`, `Get-Date` (must-allow rows, ask not deny). The verifier adds rows from `studio-input-gate-audit` variants; the SHA-256 of the file is stored in every bundle; a change to the file is a gated diff.
