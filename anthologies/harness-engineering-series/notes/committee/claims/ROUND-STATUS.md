# Committee round status

Method: 3 blind checkers per round (C1 evidence, C2 adversary, C3 user proxy), 2 rounds, fresh helpers each. A claim passes only if all 3 say true in both rounds. Evidence: `roundA\C?\verdict.json`, `roundB\C?\verdict.json`.
Plants: round A decoy XA ("4321 answers GET / with 200 and no cookie"), caught false by C1, C2, C3. Round B decoy XB ("meter reports server_up false"), caught false by C1, C2, C3. Both rounds valid.

| Claim | Round A (C1/C2/C3) | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| K1 stays signed in, restarts on change | T/T/T | T/T/T | **TRUE** | 6 of 6 true. |
| K2 Viewport matches /slots and /metrics | F/T/F | T/F/T | **FALSE** | tok/s is computed from /slots decode changes; /metrics tok/s reads 0. Split votes. |
| K3 meter counts every token, per caller | F/F/F | F/F/F | **FALSE** | Proxy only; "direct" is an estimate; no "manual" caller; totals since 18:20:40 exceed usage.jsonl. |
| K4 Factory ~2M tok/h, ~98% pass, refills from commits | T/F/T | T/F/T | **FALSE** | C2 in both rounds: job-level pass is 96.9%; refill only when pending < 8, not seen. |
| K5 Day replay totals = local history files | F/F/F | F/F/F | **FALSE** | Totals come from the habanero recorder; local files are stale (last write 20:23:44). |
| K6 three "today" totals | queued | queued | PENDING | |
| C1-C8 REPLAY-EVIDENCE.md (3139a91) | queued | queued | PENDING | |

Lower-panel claims: MOOT (user removed the panels).

## Corrected sentences

- K2: The live Viewport on 4321 shows real habanero data: 4 slots (same task ids as /slots) and queue (processing 4, deferred 0) match /slots and /metrics. Its tok/s is Studio's own figure from /slots decode changes (about 205-212 vs 215 measured), not /metrics, whose tok/s gauge reads 0.
- K3: The meter (8099 /api) counts tokens for requests through its proxy, per named key (factory, studio; no "manual" row today). It shows all other traffic as one "direct (unattributed)" estimate (server /metrics minus proxied, no request count, counted since 2026-12-08 18:20:40). Factory figures match usage.jsonl exactly over windows inside the log (e.g. 90 s: 14 requests, identical tokens), not since 18:20:40.
- K4: Since 19:23 Factory kept habanero at about 2.1M tokens/hour (prompt plus completion; 0.63M generated), with 98.4% of calls (740 of 752) passing their check; job level is 96.9% (808 done, 26 failed). It adds jobs from new commits only when fewer than 8 are pending, and that refill was not observed.
- K5: Day replay on 4321 plays history from the habanero recorder (100.99.221.23:4390); range totals equal the sum of the recorder's records. The local `%USERPROFILE%\.studio\history` files are a stale copy (last write 20:23:44) and match only ranges ending before then. The recorder total includes about 13 duplicate-id pairs (about 2.7% double count).


# Batch 2: K6 and C1-C8 (REPLAY-EVIDENCE.md, 3139a91)

Evidence: `roundA2\C?\verdict.json`, `roundB2\C?\verdict.json`. Decoys: XC (round A) and XD (round B), caught false by all 6 checkers. Both rounds valid. B-C2 hit a rate limit and was rerun once.
FINDING: Studio restarted mid-round. Start time 20:43:53 at the start of the B-C2 rerun, 21:04:46 at its end (build ac7d1c6d unchanged). `node --watch` respawned, likely because repo files changed.

| Claim | Round A (C1/C2/C3) | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| K6 three "today" totals | F/F/F | F/F/F | **FALSE** | None of the three is the day total. |
| C1 no silent blanks | F/F/T | F/F/F | **FALSE** | A recorder fault shows in the replay bar, not where the scene would be. |
| C2 self-restart, stays signed in | T/T/T | T/T/T | **TRUE** | 6 of 6. Mid-round restart seen, and the signed-in tab was unaffected. |
| C3 recorder on habanero | F/F/F | F/F/not checkable | **FALSE** | 13 duplicate records; samples about every 10 s, not 1 s. LaunchAgent needs ssh (not checkable). |
| C4 replay 1x-600x, jump, slider, timeline | T/T/not checkable | T/F/T | **FALSE** | Only from 16:33 (45 backfill rows); slot-exact only from 20:09:49. A-C3 could not make jump or timeline leave Live. |
| C5 totals equal records, meter and Factory | F/F/F | T/F/F | **FALSE** | Equal records only. Not equal meter or Factory for the whole day. |
| C6 /api/viewport/flows | F/F/F | F/F/F | **FALSE** | Live tok/s is per route, not per origin. Records carry 13 duplicates. |
| C7 per-slot speed within 15% of /slots | T/T/F | F/F/F | **FALSE** | 69 of 72 busy-slot readings fit; misses at turnover and stalls. Every slot shows one shared figure. |
| C8 lower panels off | F/F/F | F/F/F | **FALSE** (substance holds) | The panels are off, but the tab still shows tiles, chips, a legend and a table, so "only the scene and controls" is wrong. |

## Corrected sentences

- K6: None of the three is the total. Seen counts requests Studio watched finish since 20:19:24. Meter named callers counts Factory and Studio traffic through 8081 since 18:20:40, cache included. Server since restart is habanero's counters since 18:20:40. Habanero processed at least 4.60M tokens today at 21:09 (4,536,050 from counters since 18:20:40, plus 59,172 earlier Studio requests, plus about 657k prompt tokens served from cache).
- C1: When the server is older than the page, the key is refused, Studio is down or habanero is down, the tab says so in the scene area. A recorder fault shows only in the replay bar and timeline. A version stamp is on the page.
- C3: A recorder on habanero writes one record per request it sees (13 currently duplicated) plus counter samples about every 10 s, as daily JSONL kept 45 days. The LaunchAgent restart is not checkable without ssh.
- C4: Replay plays a chosen time of today only from 16:33 (45 backfill rows), and slot-exact only from 20:09:49.
- C5: Range totals equal the sum of the recorder's records. For ranges after 20:23:56 in one window they matched the meter and Factory exactly (A-C1), but not in other windows (4% off). Whole-day totals do not match the meter or Factory.
- C6: The flows API returns per origin x route rows (tokens in/out, requests, items done, items per M tokens, null with reason). Live tok/s is per route only.
- C7: In steady decoding, Studio's per-slot speed is within 15% of /slots (69 of 72 readings). It misses at stalls and turnover, and all slots show the same figure.
- C8: The lower panels are off. The tab shows the scene, replay controls, status tiles, chips, legend and range table.

## Open: F1-F4
Queued; not started. Needs the builder to hold Studio edits while the rounds run.


# Batch 3: L1-L14, N1, F1-F4, re-claims (LIVE-EVIDENCE.md, 1660d41): ROUND A ONLY

Round B skipped by the owner (these claims are superseded by overnight rework). So no claim here is final: status is "round A only". Evidence: `roundA3g1\C?\`, `roundA3g2\C?\`. Decoys L15 (/studio gives 200) and L16 (traversal accepted): both caught false by all 3 checkers in their group, so round A is valid.
Votes are C1/C2/C3 (T true, F false, N not checkable).

| Claim | Round A | Reading |
|---|---|---|
| L1 landing on Viewport, /studio 302 | T/T/T | holds |
| L2 Live default, toggle | T/T/F | Live also shows replay speeds 1x/10x/60x/600x; sim speeds only in Simulated |
| L3 /api/viewport/live | T/F/T | history is at most 1 point per second, added only when /live is called, empty after restart |
| L4 screen = API = raw | F/T/F | screen = API. Factory tokens do not equal runs/usage.jsonl (5,555,879 from recorder) |
| L5 no-data shown dim with reason | N/F/T | "Cursor, OpenAI, Kiro" line says only "no data", no hover reason |
| L6 orbs from real completions | N/F/N | meter-key attribution not running from this PC; not seen on screen |
| L7 day history strip | T/F/F | day picker lists only today; no past day exists |
| L8 totals at cursor = records | T/T/T | holds |
| L9 600x = 1,800 s in 3 s | T/T/N | holds where checked |
| L10 Factory drawer | T/F/T | md.js does not escape quotes in link URLs (output Markdown) |
| L11 output route path rules | T/T/T | holds |
| L12 habanero bot pinned | T/F/T | a reply-chip call went to Ollama at 22:33 (before guard 22:42); OpenCode provider list still held old entry |
| L13 other tabs, clean console | T/T/T | holds |
| L14 watch reload, stays signed in | T/T/T | holds |
| N1 console 404 and 502 on landing | F/F/F | REFUTED. Console empty, all requests 200; only a 404 on /favicon.ico (no icon link, no route) |
| K6 re-claim, one day total | T/F/T | 6,682,331 = counters since 18:10 restart plus 45 earlier Studio requests; cache-hit tokens are counted though not processed; pre-18:10 traffic unseen |
| C1 re-claim | F/F/F | recorder-down message wording and placement differ from claim |
| C3 re-claim | F/F/F | recorder v history-3, samples about every 1.1 s (not per second exactly); LaunchAgent is install-mac.sh, not observed live |
| C6 re-claim | F/F/T | route exists; "unmeasured" says Kiro has no usage file while ~/.kiro/crew/usage/tokens/*.jsonl exist |
| C7 re-claim per-slot speed | N/N/N | not checkable |
| F1 duplicates removed | N/F/N | v2/v3 passes 8 tests, served day is one per request; the 48 pairs / 192,046 / 5.5% not re-derivable (pre-clean file is a backup on the Mac) |
| F2 manual repoint | T/N/T | holds where checked; one not checkable |
| F3 nothing reads stale PC copy | T/T/T | holds |
| F4 refill tested, fires live | N/N/N | Factory stopped; live part not checkable |

Corrected sentences for the claims above are in each `verdict.json` under `corrected`.
Next: 3 overnight threads (Viewport chat-56, Factory chat-58, Bots chat-57). On receiving each OVERNIGHT.md claim list I run 2 blind rounds with tight checker counts (target 06:30).


# Overnight: Viewport claims C1-C10 (VIEWPORT-OVERNIGHT.md, fd94ace)

Evidence: `roundOA\C?\verdict.json`, `roundOB\C?\verdict.json`. Checker ids V1-V10 = builder C1-C10. Decoys: V11 (round A, "/api/viewport/live returns 500") and V12 (round B, "Kiro 0 credits"): both caught false by all 3 checkers, so both rounds valid. 6 checkers total, run side by side.
FINDING: Studio restarted during the rounds (23:44:12, 23:48:39, 23:49:45, 23:53:20, 23:56:09). Live working tree differs from fd94ace (app.js, index.html, server.js, viewport.js, uncommitted). `layers.html` was identical to fd94ace for OB C3. Claims were judged at fd94ace code where they differed.

| Claim | Round A (C1/C2/C3) | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| C1 landing renders, no banner, 0 console errors, 0 4xx/5xx | T/T/T | F/T/T | **FALSE** | `/api/viewport/history/days` returned 502 once (23:45:55, during req-check). Restart-related. |
| C2 Kiro turn fires an orb | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| C3 Kiro credits from day file match the card | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| C4 one cost line per source, equals records x prices | F/T/T | F/F/F | **FALSE** | Cursor and OpenAI share one "no data" line, so 3 lines for 4 sources. Claude and Kiro figures do match. |
| C5 4,564 credits and ~$54 not reproduced | F/F/T | F/F/F | **FALSE** | The ledger holds about 3,158 to 3,160 credits for Dec 6 to 8 (still growing), not about 2,940. |
| C6 detail panels list real requests, counts equal sources | F/T/T | T/T/T | **FALSE** | Round A C1: the panels list the newest 200 rows; Cursor, OpenAI and offline-device panels have no list. |
| C7 clicking a row moves the cursor and closes the panel | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| C8 keyboard | F/T/T | F/F/T | **FALSE** | Space on a focused chip opens it instead of playing; L does nothing while a button has focus; keys do nothing in Simulated. |
| C9 offline callers collapse, vs-yesterday | T/T/T | T/F/T | **FALSE** | In replay all three devices show all 8 chips (online unknown). |
| C10 nothing invented | F/F/T | T/F/T | **FALSE** | Results card line "Cursor, OpenAI: no data" has no reason; Kiro orb size uses an invented 400 tokens per credit (size only, not shown as a number). |

## Corrected sentences (overnight)

- C1: Landing `/` signed in renders the scene with no fault banner, 0 console errors and 0 4xx/5xx in 4 of 4 render-check runs; when the history recorder is unreachable, `/api/viewport/history/days` returns 502 (seen once).
- C4: The Claude and Kiro cost lines each equal the raw records x `data/prices.json`, live (629k / about $0.46; about 1,517 credits / about $30 at 23:45) and at the 8:30 PM replay (349 credits / about $6.98). Cursor and OpenAI share a single "no data" line, so there are three source lines for four sources.
- C5: The owner's 4,564 credits and about $54 Claude are not reproduced locally and nothing was forced: the ledger starts 2026-12-06 and holds about 3,158 credits for Dec 6 to 8 as read at 23:47 (still growing); Claude 629k tokens is about $0.46 at list price.
- C6: The Kiro, Claude, home, Factory, Studio and result panels show an "N requests" count that equals its source (Kiro 421 = day-file lines; home 1,777 = history/day requests) and list the newest 200 rows; the Cursor, OpenAI and offline-device panels have no request list.
- C8: Enter on a focused chip, route or result opens it and Esc closes it; strip arrows step; Space plays or pauses and L goes live when focus is on the page or strip, but L does nothing while a button has focus, and Space on a focused chip opens its detail; no sideways scroll at 1280 px; keys do nothing in Simulated mode.
- C9: In the Live view, callers the server reports offline or off the tailnet collapse to a one-line card; in replay all three devices show all 8 chips. The vs-yesterday line shows only parts with data, and `GET /api/viewport/live?at=<now-86400>` returns `coverage_at` and `results.cost`.
- C10: Cursor and OpenAI show "no data yet" with a reason on hover; limesalt and cinnamonsugar show "offline" / "not on the tailnet" (reason on hover only). The Results card line "Cursor, OpenAI: no data" has no reason, and Kiro orb size uses an invented 400 tokens per credit (size only).

Pending: Bots and Factory claim lists (chat-57, chat-58).


# Overnight: Bots (BOTS-OVERNIGHT.md, code at 3a6a3b8 / 03b08ac)

Evidence: `roundPA\C?\verdict.json`, `roundPB\C?\verdict.json`. Checker ids B1-B10 are the builder's claims plus your checks (a) B6 security floor, (b) B1 home-model answer, (c) B7 backups, (d) B8 bot files. Decoys: B11 (round A, "API accepts bash") caught false by all 3; B12 (round B, "no backups") caught false by all 3. Both rounds valid. Write tests ran on private copies; live was GET-only except C3's `test-` bots through the UI.
Notes: live `studio\bots` holds 5 files (builder, habanero, opencode-builder, qa-smoke-mlaa3, scribe). Test-bot cleanup: see PA/PB C3 verdict files for the exact ids created and removed.

| Claim | Round A (C1/C2/C3) | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| B1 creating a bot makes one that answers on the home model | T/N/T | T/T/T | **TRUE** (one not checkable in round A) | 5 of 6 true, 1 not checkable. |
| B2 preview uses unsaved edits; scratch copies not in /api/bots | T/T/T | T/F/T | **FALSE** | GET /api/bots/zz-try-<id> and /detail return the scratch copy; the file can persist up to an hour. |
| B3 real vs test runs counted separately (101 of 111) | F/F/F | F/F/F | **FALSE** | Now 121 of 135 tagged; 101 not re-derivable; one thread of test-repo-helper-qzi0 is untagged. Nothing was deleted. |
| B4 phone width and keys | N/F/F | T/F/T | **FALSE** | Runs tab scrolls sideways at 390 px (25, 107, 30 px; scrollWidth 415 > 390). Keys work. |
| B5 numbers match sources | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| B6 security floor cannot be widened | F/F/F | F/F/F | **FALSE** | Almost all widenings refused. Gaps: the API saves 4 Object.prototype names as tools (`__proto__`, `constructor`, `toString`, `hasOwnProperty`); the work-folder check is lexical (no realpath), so a junction or symlink inside a base folder is not covered. |
| B7 backups before save and delete | T/T/T | T/T/T | **TRUE** | 6 of 6; backup dirs and log lines exist for real bots (not for test-/zz-). |
| B8 5 real files equal 3a6a3b8 | T/T/T | T/F/T | **FALSE** | C2 in round B disagreed. Files are byte-identical to 3a6a3b8; the live list matches. But one "real" file is the QA fixture qa-smoke-mlaa3, so 4 real bots + 1 fixture. |
| B9 incident and guardrail | T/T/N | T/F/T | **FALSE** | bots-clean.js refuses when more than 3 ids match in total (test-/zz- and named together), and some zz-try scratch threads were deleted. |
| B10 timed tasks | T/T/T | T/F/F | **FALSE** | 3 clicks, about 26 to 44 s (most 29 to 38); ability change is 1 click but "remember" is switched off for home-pinned bots; top token user shows via 7-day fallback. |

## Corrected sentences (Bots)

- B2: Scratch copies (zz-try-*) are excluded from /api/bots and /api/bots/overview, and the preview writes the unsaved form to one. But GET /api/bots/zz-try-<id> and /detail return the scratch copy, and the file can persist up to an hour if the tab closes without the DELETE.
- B3: At tagging time 101 of 111 threads were tagged as test; now 121 of 135 are tagged and 14 are not (8 of them Builder's real runs). One thread of test-repo-helper-qzi0 is untagged. Nothing was deleted.
- B4: At 390 px there is no sideways scroll on the gallery, bot Usage, Threads, Outputs, Rules and Edit tabs, create view or Talk drawer, but the Runs tab of a bot with runs scrolls sideways. The keys ("/", "c", Enter, Escape) work as claimed. At 320 px the gallery and drawer overflow by 18 px.
- B6: The Bots API refuses or drops every tried widening (bash, edit, webfetch, task tools; folders outside the base folders or inside Studio, harness, memory or secrets; UNC, drive root, frontier route, other models, provider/engine/permission/floor fields). Two gaps remain: it saves four Object.prototype names as tools, and the work-folder check is lexical, so a junction or symlink inside a base folder is not covered.
- B8: The 5 files in `studio\bots` (4 real bots plus the QA fixture qa-smoke-mlaa3) are byte-identical to 3a6a3b8, and the live /api/bots list matches them.
- B9: A cleanup deleted all five bot files; four real ones were restored from git and qa-smoke-mlaa3 was rewritten; no thread of a real bot is missing (only zz-try scratch threads were deleted). `qa/bots-clean.js` is a dry run unless `--yes` and refuses when more than 3 ids match in total.
- B10: Creating a repo-summariser bot from a template and talking to it takes 3 clicks and about 26 to 44 s with a real answer; an ability change is 1 click and saves ("remember" is off for home-pinned bots); the status band shows the top token user on arrival with 0 clicks (7-day fallback, stated on screen).

Pending: Factory claim list (chat-58).


# Overnight: Factory (FACTORY-OVERNIGHT.md claims C1-C16, build 0bc4723, list commit b6f847d)

Evidence: `roundFA\C?\verdict.json`, `roundFB\C?\verdict.json`. Ids W1-W16 = builder C1-C16; X1-X4 are my must-checks. Decoys: X3 (round A, "GET /api/factory/start starts Factory") caught false by 3 of 3; X4 (round B, "plaque reads RUNNING") caught false by 3 of 3. Both rounds valid.
Process: the checkers began on 2e36f1d with a draft list, then were steered to 0bc4723 and the real list mid-round. Round B C3 finished before the steer and was steered again; its verdict was re-written on defs7. Results that could depend on 2e36f1d versus 0bc4723 are not separated in the verdict files: treat them as judged on live code, which matched 0bc4723 for the Factory page. Studio restarted during round B (02:52:24), findings stable across it.
Factory was never started. A live check at the end found no `supervisor.ps1` or `pipeline.py` process.

| Claim | Round A (C1/C2/C3) | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| W1 (C1) rail lamp | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W2 (C2) plaque from /api/factory/status | F/F/F | F/F/T | **FALSE** | Running also needs the relay to answer; running with no relay is `error`; supervisor without runner is `starting`; REPLAY, SIMULATED and NO DATA words exist. Reads STOPPED now. |
| W3 (C3) station counts from events.jsonl | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W4 (C4) entitlements-relational STALLED | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W5 (C5) M-MONO-016-s1 waiting on Zo at Accept | F/T/F | T/F/T | **FALSE** | The last failure in the loop is Judge I1 (line 44), after the Verify failure (848 of 853), so Verify is not "the previous failure". |
| W6 (C6) home tokens 6.1M | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W7 (C7) frontier 91k, "not logged" | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W8 (C8) cards 65 = 62+3, 21/29/15 | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W9 (C9) batch 1,343/1,323/20 | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W10 (C10) plant room | T/F/T | F/T/F | **FALSE** | "down (expected: stopped)" shows only when the plant row is tall enough (1600x1000), not at 1280x800. |
| W11 (C11) replay | F/T/T | T/T/N | **FALSE** | Batch jobs, Cards and Evidence drawer tabs do not follow the replay clock (round A C1). Round B did not reproduce it. Judged false because the strict rule needs all 6 true. |
| W12 (C12) Simulated mode | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W13 (C13) Start/Stop need confirmation | F/N/F | F/F/N | **FALSE** | The dialog needs a button click, not typed text. Bodies without the confirm word give 400; non-JSON gives 415; malformed or null JSON gives 500 (a bug). Whether it was pressed tonight cannot be checked: no log. |
| W14 (C14) added routes GET and read-only | F/F/F | F/F/F | **FALSE** | `card` returns the diff plus reason, judge verdict and folder path from result.json; packet id `..` gives 404 not 400. Still no file served outside the folder. |
| W15 (C15) qa check green | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| W16 (C16) keys | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| X1 Factory not running; page never lit without a process | F/F/F | F/F/F | **FALSE** | Factory IS stopped (no process, pid 95704 dead, STOP present, autostart off). But the page lights running/amber for any python/powershell process whose command line merely contains `supervisor.ps1` or `pipeline.py run`, so a lookalike process fakes it. A failed process list shows red error. |
| X2 nothing starts Factory by itself | T/F/T | T/T/T | **TRUE with one dissent** | Round A C2 dissented. Others found no auto-start path other than POST start with the confirm body. |

## Corrected sentences (Factory)

- W2: In live mode the plaque shows the state from `GET /api/factory/status` (running = a `pipeline.py run` process and the relay answers; error if the runner is up with no relay; starting = supervisor without runner; stopped = no supervisor and no runner); replay shows REPLAY, Simulated shows SIMULATED, a failed status call shows NO DATA. It reads STOPPED now.
- W5: M-MONO-016-s1 is waiting on Zo at Accept: its last line is accept/wait with no times. The page names the Verify failure (848 of 853) as the cause, but the last failure in the loop is Judge I1 (line 44), after it.
- W10: Runner dark, Relay :4000 down, habanero 4 slot lamps lit when /slots is not idle, Frontier dark, labelled "live now". The words "down (expected: stopped)" appear only when the plant row is at least 60 px high (1600x1000, not 1280x800).
- W11: Replay plays recorded lines on a folded time axis, lands on Now at the last record, and the header, tiles and story drawer follow the replay time. The Batch jobs, Cards and Evidence drawer tabs may stay fixed at the time they were opened (reproduced in round A, not in round B).
- W13: Start and Stop each need a click on Yes in a confirmation dialog (no typed text) and run only start.ps1 or stop.ps1 via POST /api/factory/{start,stop}. A body without the confirm word gets 400, a non-JSON type 415, and malformed or null JSON 500 (a bug). Stop is disabled while stopped. Whether either was pressed tonight cannot be checked.
- W14: The five routes are GET only and read-only. `packet` serves only `*.md` inside a story folder; `card` returns the diff text plus reason, judge verdict and folder path from result.json; invalid names give 400 and packet id `..` gives 404.
- X1: Factory is stopped now. The page shows running or amber for any python or powershell process whose command line contains `supervisor.ps1` or `pipeline.py run`, whether or not it is Factory.


# Re-check: Bots fixes (round A only, at 0c17314; fixes began ff41568)

Evidence: `roundRA\C1..C3\verdict.json`. Owner asked for round A only. Decoys R5 ("API still saves `__proto__`") and R6 ("Runs tab scrolls 100 px or more") caught false by 3 of 3, so the round is valid. Not final: no round B.
Note: C2 saw that the fix is in the code now; R5 would have been true only on a commit before the fix.

| Claim | Round A (C1/C2/C3) | Result | Reason |
|---|---|---|---|
| R1 built-in names refused as tools (`__proto__`, `constructor`, `toString`, `hasOwnProperty`...) | T/T/T | **TRUE** | 400 'unknown tool: ...' on create, update and try; nothing saved. |
| R2 junction pointing outside a base folder refused | T/F/T | **FALSE (one dissent)** | Refused on create, update and try. But the check runs only at save or preview: a folder that is real at save and later swapped for a junction to an outside folder is accepted at use (`botRoot()`, `/api/file` and the file tools only `path.resolve` the stored string). Symlinks could not be tested (no privilege). |
| R3 scratch previews 404 by id | F/F/T | **FALSE** | Lowercase id gives 404, but `GET /api/bots/ZZ-TRY-<id>` (and `ZZ-try-<id>/detail`) returns 200 with the scratch bot: the 404 guard is case sensitive and the lookup lowercases. Scratch files are swept after about 5 to 6 minutes idle. |
| R4 Runs tab no sideways scroll at 390 px | T/T/T | **TRUE** | scrollWidth 390 for document and #page on every real bot (old CSS: 674). |

## Corrected sentences

- R2: A work folder that is a junction pointing outside the base folders is refused on create, update and try (realpath at save time). A folder swapped for an outside junction after saving is accepted at use. Symlinks were not tested.
- R3: GET /api/bots/zz-try-<id> and /detail return 404 for lowercase ids; an upper-case id still returns 200 with the scratch bot. Scratch files are removed after about 5 minutes idle.

Pending: Factory fixes (X1 process match, W13 400s and press log, W14 id validation), after the Factory thread reports.


# Re-check: Factory fixes (build 81436cf) and Bots R2/R3 (5a70746), round A only

Evidence: `roundYA\C1..C3\verdict.json` (plus test scripts and raw results in each folder). Decoys Y5 ("malformed JSON still gives 500") and Y6 ("status shows running on live") caught false by 3 of 3, so round A is valid. Owner asked for round A only: results are not final. All POST and junction tests ran on private copies (deleted afterwards). Factory was never started and no POST went to live. Factory is still stopped on live (status: stopped).
Bots R2/R3 were added as Z1/Z2 and judged at 5a70746 (the live `server.js` and `bots-api.js` equal 5a70746).

| Claim | Round A (C1/C2/C3) | Result | Reason |
|---|---|---|---|
| Y1 (X1) lookalike process does not show RUNNING | T/T/T | **TRUE** | Fix holds on the private copy; live status is stopped. |
| Y2 (W13) bad JSON gives 400 (never 500); presses logged | T/T/T | **TRUE** | Refusals and presses land in `factory-control.jsonl`. |
| Y3 (W14) id `..` gives 400; card returns only id/diff/reason/verdict | F/F/T | **FALSE** | `..`, `.`, empty, encoded, backslash and absolute ids all give 400. But card returns the keys `id`, `diff`, `reason`, `judge` (verdict is inside `judge`; no top-level `verdict`). The `reason` text can contain a path, and `packet` returns the packet file's full path in `path`. |
| Y4 (W10) relay label shows at 1280x800 | T/T/T | **TRUE** | Screenshots at both sizes. |
| Z1 (R2) work folder re-checked on real path before every run | F/F/F | **FALSE** | Run start, create, update and try re-check it; a junction swapped after save is refused at run. But `GET /api/file` and `botRoot()` (and the file tools) are not re-checked: after a swap `/api/file` still returned an outside file with 200. Symlinks not checkable (no privilege). |
| Z2 (R3) scratch previews blocked case-insensitively | F/F/T | **FALSE** | The four case forms give 404, but `zz_try_abc`, `ZZ_TRY_abc`, `zz.try.abc`, `zz%20try%20abc` and `zz--try-abc` still return 200 (also `/detail` and `/history`) because the block regex runs on the raw path and the handler slugs it first. Live exposure up to 5 minutes while a preview exists. |

## Corrected sentences

- Y3: `GET /api/factory/packet` and `/card` return 400 for `..`, `.`, empty, encoded, backslash and absolute ids. `card` returns the keys `id`, `diff`, `reason` and `judge` (verdict is inside `judge`); `reason` text can hold a path. `packet` serves only `*.md` in a story folder and returns the file's full path.
- Z1: At 5a70746 the work folder is re-checked on its real path at the start of each run and on create, update and try. It is not re-checked in `GET /api/file`, the file tools or `botRoot()`: after a junction swap `/api/file` still serves an outside file.
- Z2: `GET /api/bots/<id>` and `/detail` give 404 for `zz-try-<id>` in any letter case, but the scratch bot is readable through spellings that slug to it (`zz_try_<id>`, `zz.try.<id>`, `zz--try-<id>`, `%20`).

Open: Bots R2/R3 still fail; one more fix round is needed (apply the realpath check in `botRoot()` and `/api/file`, and slug the id before the scratch-block test).


# Re-check: Bots safeBotRoot and strict ids (1eb446d), Factory path redaction (26a10cc to 87d179c), round A only

Evidence: `roundQA\C1..C3\verdict.json`. Decoys Q4 ("GET /api/bots/zz.try.abc returns 200") and Q5 ("packet returns a `path` field") both caught false by 3 of 3: round A valid. Not final (round A only).
Build note: the checkers read the live server at tree HEAD 1eb446d (it contains 26a10cc), restarted 03:43:50; C3 also scanned `status` after 1bfb649. 87d179c (relay URL fix) was folded into Q3 by steer; C1 got the update in flight, C2 and C3 had already finished, so only C1 and C3's late status read cover it. The status scan found no path in any run.

| Claim | Round A (C1/C2/C3) | Result | Reason |
|---|---|---|---|
| Q1 (R2) one safeBotRoot for run, /api/file, botRoot, OpenCode folder; served paths realpath-checked | F/T/F | **FALSE** | Two paths skip it: the OpenCode steer (`engines/opencode.js` line 14) sends the stored `thread.ocDir` without a re-check, and a bot with no root of its own gets `rootDir()` (the Studio default) unchecked. Run, tools, system prompt, `/api/file` and `botRoot()` do go through it. |
| Q2 (R3) strict id on every /api/bots/:id route | N/T/T | **NOT PASSED (2 of 3)** | `zz_try_abc`, `ZZ_TRY_abc`, `zz.try.abc`, `zz--try-abc`, `zz%20try%20abc` and 20 more odd ids all give 400 or 404 on 10 routes; real bots load. C1 could not check write routes and preview (its private copy was gone). |
| Q3 (W14) no absolute paths in any Factory API response except file contents | T/T/T | **TRUE (round A)** | 22+ GETs, all docs and 62+ cards scanned; no path hit. `packet` keys: id, name, bytes, lines, modified, text. `card`: id, diff, reason, judge{verdict, reasons}. Only hits were URLs and `/dev/null` inside diff text. |

## Corrected sentences

- Q1: At 1eb446d the bot work folder goes through `safeBotRoot` for runs, tools, the system prompt, `GET /api/file`, `botRoot()` and the OpenCode turn. The OpenCode steer sends the stored `thread.ocDir` unchecked, and a bot with no root of its own gets the Studio default folder unchecked.
- Q2: Every `/api/bots/<id>` route refuses ids that are not lowercase letters and digits joined by single hyphens (400 or 404, never 200). Write routes and the preview were checked by two of three checkers only.

---

# FINAL OVERNIGHT SUMMARY (all areas)

Rule: a claim is TRUE only if all 6 checks (3 in each of 2 rounds) say true. Re-checks done in round A only are marked "A only": they are not final under the two-round rule.

## Viewport (VIEWPORT-OVERNIGHT.md, fd94ace)

| Claim | Final | One-line reason |
|---|---|---|
| C1 landing renders clean | FALSE | One 502 on `/api/viewport/history/days` (restart-time). |
| C2 Kiro turn fires an orb | TRUE | 6 of 6. |
| C3 Kiro credits match the day file | TRUE | 6 of 6. |
| C4 one cost line per source | FALSE | Cursor and OpenAI share a line: 3 lines for 4 sources. |
| C5 owner's numbers not reproduced | FALSE | Ledger holds about 3,158 credits for Dec 6 to 8, not about 2,940. |
| C6 detail panels equal sources | FALSE | Panels list the newest 200 rows only. |
| C7 click moves the replay cursor | TRUE | 6 of 6. |
| C8 keyboard | FALSE | Space on a chip opens it; L does nothing while a button has focus. |
| C9 offline callers collapse | FALSE | In replay all 3 devices show all 8 chips. |
| C10 nothing invented | FALSE | Results line has no reason; Kiro orb size uses 400 tokens per credit. |

## Earlier batches (K, C, L, F)

| Claim | Final | One-line reason |
|---|---|---|
| K1 signed in across restart | TRUE | 6 of 6. |
| K2 Viewport matches /slots and /metrics | FALSE | tok/s is Studio's own figure from /slots; /metrics gauge reads 0. |
| K3 meter counts every token | FALSE | Proxy only; direct is an estimate; no manual caller. |
| K4 Factory about 2M tok/h, about 98% pass | FALSE | Job level pass is 96.9%; refill not observed. |
| K5 Day replay equals local history | FALSE | Totals come from the habanero recorder. |
| K6 three today totals | FALSE | None is the day total; at least 4.60M by 21:09 on Dec 8. |
| Replay C2 self-restart, stays signed in | TRUE | 6 of 6. |
| Replay C1, C3 to C8 | FALSE | See the batch 2 table. |
| L1, L8, L11, L13, L14, F3 | TRUE (A only) | 3 of 3 in round A; no round B. |
| L2 to L7, L9, L10, L12, N1, F1, F2, F4, re-claims | See batch 3 | Mixed or not checkable; N1 refuted (only a `/favicon.ico` 404). |

## Bots (BOTS-OVERNIGHT.md, 3a6a3b8 / 03b08ac)

| Claim | Final | One-line reason |
|---|---|---|
| B1 new bot answers on the home model | TRUE | 5 of 6 true, 1 not checkable. |
| B2 preview uses unsaved edits | FALSE | Scratch copy readable by id (fix still failing, see Q2). |
| B3 real vs test runs | FALSE | 121 of 135 tagged now; one test-bot thread untagged. |
| B4 phone width and keys | FALSE at the time; fixed (R4 true, A only) | Runs tab scrolled sideways; now 390 px. |
| B5 numbers match sources | TRUE | 6 of 6. |
| B6 security floor | FALSE at the time; R1 now true (A only), Q1 still false | Built-in names fixed; OpenCode steer and default root unchecked. |
| B7 backups before save and delete | TRUE | 6 of 6. |
| B8 5 real files equal the commit | FALSE | 4 real bots plus the QA fixture; files are byte-identical. |
| B9 incident and guardrail | FALSE | Script refuses above 3 ids total; zz-try scratch threads deleted. |
| B10 timed tasks | FALSE | "remember" off for home-pinned bots; 7-day fallback on the status band. |
| R1 built-in names refused | TRUE (A only) | 3 of 3. |
| R4 Runs tab at 390 px | TRUE (A only) | 3 of 3. |
| Q2 strict ids on every route | NOT PASSED | 2 of 3 true, 1 not checkable. |

## Factory (FACTORY-OVERNIGHT.md C1-C16, 0bc4723)

| Claim | Final | One-line reason |
|---|---|---|
| W1, W3, W4, W6, W7, W8, W9, W12, W15, W16 | TRUE | 6 of 6 each. |
| X2 nothing starts Factory by itself | TRUE (one dissent in round A) | No auto-start path found by 5 of 6. |
| W2 plaque from status | FALSE | Running also needs the relay; other state words exist. |
| W5 waiting on Zo, Verify is the previous failure | FALSE | Last failure is Judge I1 (line 44). |
| W10 plant room label | FALSE at the time; Y4 now true (A only) | Label now shows at 1280x800. |
| W11 replay | FALSE | Some drawer tabs do not follow the clock (reproduced once). |
| W13 confirmation dialog | FALSE at the time; Y2 now true (A only) | Bad JSON now gives 400; presses logged. |
| W14 added routes | FALSE at the time; Q3 now true (A only) | Paths stripped; keys id, diff, reason, judge. |
| X1 Factory not running; page never lies | FALSE at the time; Y1 now true (A only) | Lookalike process no longer shows RUNNING. |

## Still false or not passed (open list)

1. Bots Q1: OpenCode steer sends `thread.ocDir` unchecked; a bot with no root gets the Studio default folder unchecked.
2. Bots Q2: 2 of 3 true, one checker could not check write routes and preview. Needs one more checker pass.
3. Viewport C1, C4, C5, C6, C8, C9, C10 (see table).
4. K2, K3, K4, K5, K6 and the batch 2 claims C1, C3 to C8: corrected sentences in the sections above.
5. W2, W5, W11 (Factory) and the Bots claims B2, B3, B8, B9, B10 as worded.
6. No re-check has had a round B. Every "A only" row is unproven under the two-round rule.


# Round 2 of re-checks (04:17 CST): Viewport fixes round A, Factory/Bots fixes round B

Evidence: `roundPVA\C1..C3`, `roundTB\C1..C3`. Decoys P10, P11 (3 of 3 each) and T8, T9 (3 of 3 each) caught false: both rounds valid.

## INCIDENT (TB C3, my committee): the REAL Factory was started for about 75 seconds
Factory had been stopped by the owner. At 03:52:57 CST a private-copy test (T2) ran the real `start.ps1`, because Studio's `viewport.js` line 27 reads `settings.whlDir`, not the `WHL_ROOT` setting the copy used, so the lab copy still pointed at the real Factory. Effects (from `roundTB\C3\INCIDENT-factory-started.md`): 2 supervisors, a relay and litellm, and a runner ran real jobs for about 75 s; `usage.jsonl` grew from 1343 to 1348 rows (5 real job rows); `runs\pid`, `summary.json` and `run.out.log` changed. The checker recreated `pipelines\STOP` at 03:53:47 and killed the relay by exact PID. Checked at 04:18: no `supervisor.ps1` or `pipeline.py` process runs, STOP exists, the live `factory-control.jsonl` was not touched, the "Factory nightly" task is Disabled. My rule "never start Factory" was broken by my own test design. Not restored: the old STOP timestamp (04:45Z) and the 5 job rows.
Lesson for future private copies of Studio: set `whlDir` in the copy's settings (not only the env var) and check the copy cannot reach the real Factory before any POST.

## NEW SERIOUS FINDINGS
1. **Unauthenticated crash (TB C2, reproduced twice):** `GET /api/bots/%E0%A4%A` with no key throws `URIError: URI malformed` at `server.js` line 481 (`decodeURIComponent(url.pathname)`), and the Studio process exits; every later request fails until Studio restarts. Same at 1eb446d and HEAD. Live Studio answered 200 at 04:18, so it was a private copy, but live has the same code.
2. **Factory start by a "text/plain" chunked POST (TB C3):** `POST /api/factory/start` with a non-JSON or missing content type sent chunked (no content-length) and body `{"confirm":"start"}` returns 200 and runs the real script. There is no 415. This is how the incident happened. A cross-site page could send the same request from a browser (a simple request); whether the Studio cookie is `SameSite` and blocks it is not checked.
3. **Default folder is too wide (TB C3 and C2 on T10):** the default bot folder goes through `safeBotRoot` in a relaxed mode that may contain Studio. All 5 live bots use the default `F:\Programming\alonzo-anthologies`, and `GET /api/file?bot=habanero&path=anthologies/harness-engineering-series/studio/package.json` returned 200 (so any live bot can read Studio code and data through `/api/file`).

## Viewport fixes, round A (builder C-ids in brackets)

| Claim | Round A (C1/C2/C3) | Result |
|---|---|---|
| P1 [C1] landing clean, history stale-serve, resilient.js | T/T/T | **TRUE (A only)** |
| P2 [C4] one cost line per source, equal to records x prices | T/T/T | **TRUE (A only)** |
| P3 [C5] owner figures not reproduced; ledger sums | T/T/N | **NOT PASSED** (local ledger part true: Dec 6 512.3, Dec 7 1,108.4, Dec 8 1,649.8 = 3,270.5; owner's 4,564 and $54 are outside this PC) |
| P4 [C6] detail panels list requests | F/F/F | **FALSE** (Factory chip opens a jobs drawer, not a request list; Claude lists 0 requests today) |
| P5 [C8] keyboard | T/F/F | **FALSE** (in Simulated mode Enter still opens a panel and Esc closes it; Space, L, arrows do nothing) |
| P6 [C9] offline callers collapse in Live and replay | T/T/T | **TRUE (A only)** |
| P7 [C10] nothing invented | T/F/T | **FALSE** (Simulated still sizes Kiro orbs from an assumed 2,800-token average; replay hover for Cursor/OpenAI is empty) |
| P8 [C11, C12] strip default span; paused replay frozen | T/T/T | **TRUE (A only)** |
| P9 [C13-C15] Frontier figure equals Total; home tokens; syntax check | T/F/T | **FALSE** (at $0 spend there is no Total line) |

## Factory and Bots fixes, round B

| Claim | Round A | Round B (C1/C2/C3) | Final | Reason |
|---|---|---|---|---|
| T1 [X1] lookalike process does not show RUNNING | T/T/T | T/F/T | **FALSE** | Any powershell/python command line containing the exact text `-File <pipelines>\supervisor.ps1` or `<pipelines>\pipeline.py run` (even in a comment) still counts. |
| T2 [W13] bad bodies give 400 never 500, presses logged | T/T/T | F/T/F | **FALSE** | No 415 exists; chunked non-JSON content type with the confirm word is accepted and runs the script (finding 2). |
| T3 [W10] relay label at 1280x800 | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| T4 [W14/Q3] no absolute path in Factory responses | T/T/T | T/F/F | **FALSE** | `/api/viewport/factory/status` returns `start_command` with the absolute `start.ps1` path, and POST start/stop returns and logs `ran` with the absolute path. |
| T5 [R1] built-in names refused as tools | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| T6 [R4] Runs tab no sideways scroll at 390 px | T/T/T | T/T/T | **TRUE** | 6 of 6. |
| T7 [Q2] strict ids on every route, writes and preview | N/T/T | T/F/T | **FALSE** | Malformed percent id crashes Studio unauthenticated (finding 1). All other ids gave 400 or 404. |
| T10 [Q1] one safeBotRoot incl. steer and default folder (3dbbab5) | not run | T/-/F | **FALSE (A only)** | steer re-check and tests hold (156 and 17 passed), but the default folder is relaxed (finding 3). |

## Corrected sentences
- T1: A process is counted as Factory when its command line contains `-File <pipelines>\supervisor.ps1` or `<pipelines>\pipeline.py run` anywhere, even in a comment; a bare mention of the file name alone is not.
- T2: Malformed JSON, JSON null, a non-JSON content type with a content-length, and a body without the confirm word each give 400 (no 415, never 500). A non-JSON or missing content type sent chunked with the confirm word is accepted with 200 and runs the script. Every press is logged.
- T4: The five routes (status, stories, belt, floor, packet, card) carry no absolute path outside file contents. `/api/viewport/factory/status` and the start/stop responses still return the absolute `start.ps1` path.
- T7: Every `/api/bots/<id>` route refuses non-strict ids with 400 or 404, except an id with a malformed percent sequence, which crashes the Studio process.
- T10: At 3dbbab5 runs, tools, the system prompt, `/api/file`, the OpenCode directory and the steer all go through `safeBotRoot` or `safeStoredDir`; the default folder goes through a relaxed mode that may contain Studio, so live bots can read Studio files.
- P4: Panels for Claude, Kiro, home, Studio and result cards list requests with "newest N shown"; the Factory chip opens a jobs drawer instead.
- P5: Enter opens a focused item and Esc closes it in Live and Simulated; Space, L, arrows and Home/End work in Live only.
- P7: Live Kiro orbs use credits; Simulated mode sizes Kiro orbs from an assumed 2,800 tokens; replay hover for Cursor and OpenAI is empty.
- P9: When Frontier spend is above $0 the big figure equals the Total line; at $0 there is no Total line.

## UPDATED FINAL VERDICTS (override the earlier "FINAL OVERNIGHT SUMMARY" where they differ)
Two-round TRUE (6 of 6 or 3 of 3 in each of two rounds):
- Viewport: C2, C3, C7.
- Bots: B1, B5, B7, R1 (built-in names), R4 (Runs tab at 390 px).
- Factory: W1, W3, W4, W6, W7, W8, W9, W10 (relay label, A and B), W12, W15, W16, X2.
- Earlier: K1, Replay C2.
One round TRUE only (round B not run): Viewport C1, C4, C9, C11, C12.
FALSE or not passed: Viewport C5 (not checkable), C6, C8, C10, C13 to C15; Bots Q1, Q2 (crash), B2, B3, B8, B9, B10; Factory X1/T1, W13/T2, W14/T4, W2, W5, W11; K2 to K6; Replay C1, C3 to C8.


# Late-night re-checks (04:46 CST): BX1, BX4, BX5, BX8, BX11

Evidence: `roundBXA/BXB`, `roundFXA/FXB`, `roundQBA/QBB`, `roundXAA/XAB`, each `C1..C3\verdict.json`. Decoys caught in every round (BX2/BX3, BX6/BX7, BX9/BX10, BX12/BX13). Three checkers hit API rate limits and were rerun once. No Factory request was sent anywhere in these rounds and Factory showed no process at 04:27.

| Claim | Round A | Round B | Result | One-line reason |
|---|---|---|---|---|
| BX4 malformed percent URL gives 400, server stays up (d7a14be) | T/T/T | T/T/T | **TRUE (6 of 6)** | Finding 1 is fixed. |
| BX5 Factory start/stop: 415 non-JSON (also chunked), 403 foreign Origin or Sec-Fetch-Site, SameSite=Strict (d7a14be) | T/F/T | T/F/not checkable | **NOT PASSED** | Judged from code only: no start or stop request was sent (lab safety rule 4 could not be confirmed). The C2 votes of both rounds object to log coverage: foreign-Origin and keyless refusals are not logged, and a keyless call gets 401 before 415. The 415/403/SameSite parts were not contradicted. |
| BX1 default-bot /api/file refuses studio, harness, memory, secrets paths incl. `..\`, mixed case, junctions (c5c07e0, conductor wording) | not run on this wording | T/T/T | **TRUE (one round, 3 of 3)** | Lab: all 403; fake key path 403 (status and size only, no body saved); controls 200. Live runs newer code (49806ca) and gave the same 403s. Gaps noted: a hard link inside the work root returns 200 (needs run_command, BX8); symlinks untested. The earlier BX1 votes at c5c07e0 (A F/F/F, B F/T/T) judged the run_command wording, now BX8. |
| BX8 every run_command needs the user's approval, so the text match is not the gate (c5c07e0) | F/F/F | F/F/F | **FALSE (6 of 6)** | Default is ask (OpenCode bash "*":"ask"; direct approval ask; card shows the exact command; bound to a request id; 10 min timeout). It is not "every": saved Always allow (`settings.alwaysAllow`, keyed by bot and tool, not by command), a `settings.approvals` override, the OpenCode "always" reply, and `POST /api/tools/run_command/run` with the Studio key all run it with no card. The Bots API cannot set a run_command permission. |
| BX11 default-bot /api/file and file tools refuse any .git path (any depth, case) and anything under ~/.studio; root, tool root and OpenCode dir (turn and steer) pass _safe (fec8883) | F/NC/F | F/T/T | **FALSE as worded** | All real spellings refused: `.git`, any case, any depth, backslash, `%2e%67it`, `GIT~1`, junctions, `~/.studio` via junction or `..`. But `.git.`, `.git ` and `.git::$DATA` are not refused by name: they return 404 "no such file" (or EPERM on write), and nothing is served. A `~/.studio` junction is refused as "escapes work root", not by the ~/.studio floor. Live 403/200 results were not checkable by two roles (401 without the key). |

## Corrected sentences
- BX5: POST `/api/factory/start` and `/stop` refuse non-JSON content types with 415 (also chunked) and a foreign Origin or a Sec-Fetch-Site other than same-origin with 403, once the Studio key is present; a keyless call gets 401 first and a foreign Origin gets 403 from the global guard before the handler logs it. `studio_k` is `HttpOnly; SameSite=Strict`. Judged from code only.
- BX8: A bot's run_command asks for approval by default and the card shows the exact command. It runs with no card after a saved Always allow, a `settings.approvals` override, an OpenCode "always" reply, or `POST /api/tools/run_command/run` by anyone holding the Studio key.
- BX11: Via a default-root bot, `/api/file` and the file tools refuse any path with a segment exactly `.git` at any depth and case (also backslash, percent-encoded and `GIT~1` forms) and any path that escapes the work root into `~/.studio`. The variants `.git.`, `.git ` and `.git::$DATA` are not refused by name; they return 404 or fail on write, and nothing is served. The system-prompt root, tool root, OpenCode directory (turn and steer) all pass `botRoot`/`safeDir` to `_safe`.
- BX1 (secrets/studio/harness/memory): as worded, with the notes: a hard link inside the work root is not refused, and symlinks were not tested.
