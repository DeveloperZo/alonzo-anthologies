# Factory tab: overnight report (Gatekeeper, item it_d1dfff6e)

Written 2026-12-09, Studio branch `mac-studio-split`, live at http://127.0.0.1:4321 (rail: Factory). Factory stayed STOPPED all night; nothing here started it.

## Final summary (editing stopped 2026-12-09 about 04:00 local; last build commit listed in the change table)

- Shipped: the rail lamp, the story-belt floor (`public/factory.html`), five read-only routes plus `/api/factory/status`, all free of absolute paths, and the claims C1-C16 below.
- Quality: 32 blind critic rounds. Best: round 29 (9 on five axes, motion 8). Last: round 32 (8, 8, 8, 8, 8, 9). The all-9 "excellent" bar was never met.
- Final checks: `qa/factory-check.js` at 1600x1000 and 1280x800 against live 4321, signed in: console errors 0, HTTP errors 0, plaque STOPPED, rail badge "Factory stopped". Screenshots `factory/it37-*.png`.
- Factory stayed STOPPED. Start and Stop were never pressed with a confirm. Nothing was pushed.
- Committee: X1, W13, W14 (with the status route), W10, W11, W2/W5 fixed; see the change table at the end.

## What the owner asked for, and where it is

| Ask | Where it is now |
|---|---|
| Factory icon on the left rail, status from falsifiable information | Rail icon `Factory` with a lamp: dim red = stopped, amber = running/starting, bright red = error. The lamp's state comes only from `/api/factory/status` (process list, relay health, files). |
| The conveyor belt: packages stop at real gates, home or frontier tokens, end passed/failed, can stay blocked | `public/factory.html`. Each story rides its own belt through the nine ForgeAgent stations (Designate, Define, Compile, Execute, Judge, Verify, Accept, Deploy, Observe), with the dashed return track from Observe to Compile for loop 2, and the Done / Stopped pallets, as the old board drew them. Every mark comes from `Factory\packets\<story>\events.jsonl`. |
| Visibility of status and outputs/artifacts | Hover anything for its record; click a story for a timeline drawer (one row per station, one mark per line), its packet files (read-only), evidence (process check, PID file, relay, usage log, STOP file, autostart, queue) and the cards and batch jobs with their outputs. |
| Not text-based; visuals and simulation | One headline line and a few numbers; the rest is drawn. A Simulated mode (labelled) walks invented stories through every station and both loops. |

## What the floor shows (recorded mode, now)

- `entitlements-relational`: STALLED 6 DAYS. Last line: Execute `logic-10` passed on try 6, Dec 2, 11:23 PM (2026-12-03T05:23:33Z), then no line. Its crate is grey with a clock; its lane has an amber edge.
- `M-MONO-016-s1`: WAITING ON ZO at Accept, after Verify failed (848/853 tests). This is the floor's one hero: its callout and its Accept tile glow plum.
- Home tokens 6.1M (stories 375k + cards 630k + batch 5.1M), frontier 91k (card judges only), 98.5% home. Define and Judge in stories say "not logged": they ran in Claude Code, not through the relay, so no token count exists.
- Plant room: Runner dark, Relay :4000 down (ECONNREFUSED), habanero's 4 slots, Frontier dark. Fans and rollers turn only while work runs, so a stopped Factory is still.
- Other lines (folded, click or `o`): Cards (runner.py) and Batch jobs (pipeline.py) as mini belts with their gates and pass/fail counts.
- Replay strip: every record on a folded time axis (idle gaps folded), with each day's totals underneath. First open plays the latest story's run for 10 s, then rests on Now.

## Claims and their evidence

| Claim on the page | Source | Checked |
|---|---|---|
| STOPPED | `Get-CimInstance Win32_Process` finds 0 supervisor, 0 runner; `runs\pid` 95704 not alive; `pipelines\STOP` present; autostart disabled | `/api/factory/status`, every 8 s |
| Relay down | `GET http://127.0.0.1:4000/health/liveliness` refused | same |
| Story states | `Factory\packets\entitlements-relational\events.jsonl` (64 lines), `Factory\packets\M-MONO-016-s1\events.jsonl` (47 lines) | critics 4, 5, 9, 11 re-read the last lines |
| Story Execute 375k home tokens | sum of tokens_in + tokens_out on M-MONO-016-s1 execute lines: 249,052 + 125,622; entitlements-relational's execute lines carry none (hatched foot on its tile) | critic 5 |
| Batch 1,343 jobs, 1,323 passed, 20 failed, 5,054,515 tokens | `Factory\pipelines\runs\usage.jsonl` | critics 4, 8 |
| Cards 65 runs, 21 / 29 / 15 | `result.json` in `Factory\runs` (62) + `Factory\smoke\root\runs` (3) | critic 5 counted 62 in one folder; the page now names both |
| Frontier 91k | `judge-usage.jsonl` per card run (exact) | critic 8 |
| Outputs | `pipelines\out\<kind>\<id>.md`, read-only, path-checked; card diffs from `runs\<id>\diff.patch`; packet `.md` files only | server routes below |

Routes added (all GET, read-only): `/api/factory/stories`, `/api/factory/packet`, `/api/factory/floor`, `/api/factory/belt`, `/api/factory/card` in `factory-belt.js`. Start and Stop are the existing `POST /api/factory/{start,stop}` and need a typed confirmation in a dialog; neither was pressed.

## Research and comparison

`factory/research/RESEARCH.md`: dated sources and screenshots for Factorio, Satisfactory, shapez, Mini Motorways, GitHub Actions, Buildkite, CircleCI, Argo, Temporal and Linear, with ranked decisions. Taken on purpose: fixed stations with the story as a moving token; five distinct non-running looks (waiting on a person, stalled, failed, paused, not reached); retries as one node with an attempt badge; one hero state; motion only where work happens; day history on the replay strip.

Old vs new (blind critics, same three tasks): where is story X and why is it stuck; home vs frontier tokens; what finished on the latest day. Old board: 40-60 s and low confidence or unanswerable on all three. New floor: about 8, 10 and 12 s, with answers that matched the records. The old board's screenshots are in `factory/research/old-v1-*.png`.

## Critic scores per round

Rounds 1-7 used one brief (6 axes named per round), rounds 8+ the fixed axes the conductor set (clarity, hierarchy, motion, beauty, detail, honesty; one change per axis under 9). Each round was a fresh critic who had not seen earlier reviews.

| Round | Verdict | Scores |
|---|---|---|
| 1 | good | glance 7, state 7, tokens 7, motion 6, polish 7, honesty 8 |
| 2 | good | 7, 7, 8, 7, 7, 8 |
| 3 | good | 8, 7, 7, 6, 7, 7 |
| 4 | good | 7, 8, 7, 6, 7, 8 |
| 5 | good | 7, 7, 7, 6, 6, 8 |
| 6 | good | 7, 7, 6, 6, 7, 8 |
| 7 | good | 7, 7, 6, 6, 6, 8 |
| 8 | good | clarity 8, hierarchy 8, motion 8, beauty 8, detail 8, honesty 8 |
| 9 | not yet | 8, 8, 7, 8, 9, 9 |
| 10 | not yet | 8, 8, 8, 8, 7, 9 |
| 11 | good | 8, 8, 8, 8, 9, 9 |
| 12 | good | 8, 8, 8, 8, 8, 8 |
| 13 | good | 9, 8, 8, 9, 8, 8 |
| 14 | not yet | 8, 8, 8, 8, 9, 8 |
| 15 | good | 8, 8, 8, 8, 9, 9 |
| 16 | good | 8, 8, 8, 8, 8, 9 |
| 17 | good | 8, 8, 8, 8, 8, 9 |
| 18 | good | 9, 8, 8, 8, 9, 8 |
| 19 | good | 8, 8, 8, 8, 8, 8 |
| 20 | good | 8, 8, 8, 8, 9, 9 |
| 21 | good | 8, 8, 9, 8, 9, 9 |
| 22 | good | 9, 8, 8, 9, 8, 9 |
| 23 | good | 8, 8, 8, 9, 8, 9 |
| 24 | good | 8, 8, 8, 8, 9, 8 |
| 25 | good | 8, 8, 8, 9, 8, 9 |
| 26 | good | 8, 8, 8, 8, 9, 9 |
| 27 | good | 8, 8, 8, 8, 9, 8 |
| 28 | good | 8, 8, 8, 8, 9, 8 |
| 29 | good | 9, 9, 8, 9, 9, 9 (best round: five axes at 9, motion 8) |
| 30 | not yet | 8, 8, 7, 8, 8, 8 (found the STARTING flicker, fixed in `565c246`) |
| 31 | good | 9, 9, 8, 9, 8, 8 |
| 32 | good | 8, 8, 8, 8, 8, 9 (a short pass, 1m 25s: it did not trace numbers or capture hovers on the canvas) |

No round reached 9 on all six axes, so the "excellent" bar was not met.

Every round's JSON and screenshots: `factory/critic-<n>.json`, `factory/critic-<n>/`. My own live checks per iteration: `factory/it<n>-*.png` (rail, floor, drawer, replay frames, simulated, opening), from `qa/factory-check.js` against live 4321, signed in; console errors 0 and HTTP errors 0 on every committed iteration.

## Before / after

- Before: `factory/it0-page.png` (a table of evidence rows and a job list).
- First belt: `factory/it1-floor.png`.
- After: `factory/it37-floor.png` and `factory/it37-1280x800-floor.png` (final), `factory/it13-floor.png` (round 13), `factory/it8-opening.png` (intro replay), `factory/it10-rail.png` (inside Studio).

## Known gaps

- Frontier tokens for story Define and Judge do not exist in the records; the page says "not logged" rather than guessing.
- The relay is down, so if Factory were started now its runner would fail; the page shows this but does not fix it.
- Replay shows recorded lines only; a step's inner progress (e.g. tokens streaming) is not recorded, so a running step shows as a lit gate with sparks, not a progress bar.
- Keyboard: `o`, `e`, `1`-`9` and the drawer; individual tiles are not tab stops (hover and click only).
- No critic has yet scored every axis 9 or more.

## Claims list for the committee (first written for build `0bc4723`; later builds in the change table, branch `mac-studio-split`)

Each claim is falsifiable; the check says how to break it. Live page: http://127.0.0.1:4321/factory.html (sign in with `qa/auth.js` `studioAuth(...).login(page, '/factory.html')`), and in Studio at http://127.0.0.1:4321/#factory. Use `#still` to skip the once-per-session intro. Read-only throughout: never press Start or Stop.

| # | Claim | Check (how to falsify) |
|---|---|---|
| C1 | Studio's left rail has a "Factory" entry whose badge is a lamp: dim red when stopped, amber when running or starting, bright red on error, grey when status fails to load. | Open `/#factory`; read `#n-factory` style and `title`. It must say `Factory stopped: no supervisor and no runner process` now. Compare with `GET /api/factory/status` `.state`. |
| C2 (rev. `81436cf`) | The page's state word (plaque) comes only from `GET /api/factory/status`. RUNNING needs all three: a process running Factory's own `...\Factory\pipelines\pipeline.py run` (exact path), the PID in `runs\pid` alive and equal to that runner, and the relay answering `/health/liveliness`. A runner without those reads ERROR with the reason; a process that only mentions the script names (a search, a grep) counts for nothing. STOPPED = no supervisor (`-File ...\pipelines\supervisor.ps1`, exact path) and no runner. It reads STOPPED now. | `Get-CimInstance Win32_Process`; `/api/factory/status` `.state` and `.why`; `#plw`. Start a shell whose command line merely contains the script path: state must not become RUNNING (checked: stays stopped). |
| C3 | Every station and tile count comes from `Factory\packets\<story>\events.jsonl` lines up to the shown time. Execute shows ✓17 ✕38 = entitlements-relational (6 pass, 17 fail) + M-MONO-016-s1 (11 pass, 21 fail). | Count `result` per `step` in both files; hover the Execute arch ("how the counts add up"). |
| C4 | entitlements-relational is shown STALLED: its last line is Execute `logic-10`, try 6, `pass`, finished 2026-12-03T05:23:33Z (Dec 2, 11:23 PM CST), with no later line; its caption reads "last: logic-10 passed on try 6, then nothing" and the badge ticks its age. | Last line of its `events.jsonl`; the lane caption; badge text changes minute by minute. |
| C5 (rev. `81436cf`) | M-MONO-016-s1 is WAITING ON ZO at Accept: its last line is `accept` / `wait` (no times in the file, placed after the previous line and marked untimed). In that loop Verify failed with 848 passed of 853, and after it Judge rejected I1; the callout and caption say "Verify failed (848/853 tests), then Judge I1 failed". It is the only story with a full glowing callout, and it is listed first. | Last two Verify/Accept lines of its `events.jsonl`; visual check that only one callout glows. |
| C6 | Home tokens 6.1M = stories 375k (tokens_in + tokens_out on M-MONO-016-s1 execute lines; entitlements-relational's execute lines carry none) + cards 630k (worker "Tokens:" lines in each card run log, rounded to 0.1k) + batch 5.1M (prompt + completion over 1,343 `usage.jsonl` rows = 5,054,515). | Sum the files; hover the home-token number for the stated sources and line counts. |
| C7 | Frontier tokens 91k come only from card judges (`judge-usage.jsonl`); story Define and Judge show "not logged" because no token counts exist for them. The share bar caption reads "98.5% of 6.1M logged: home" and its hover says the real home share is lower. | `judge-usage.jsonl` sums; grep story `events.jsonl` define/judge lines for `tokens_in` (all null). |
| C8 | Cards: 65 runs = 62 `result.json` in `Factory\runs` + 3 in `Factory\smoke\root\runs`; ✓21 ✕29 II15, where blocked = runner error or judge error (harness fault, not the work). | Count `outcome` in the result files; hover the Cards gates. |
| C9 | Batch jobs: 1,343 rows, 1,323 passed, 20 failed (mechanical check), all on 2026-12-08; each job's output opens read-only from `pipelines\out\<kind>\<id>.md`. | `usage.jsonl`; open a job in the drawer's Batch jobs tab and compare the text with the file. |
| C10 | The plant room shows Runner dark, Relay :4000 "down (expected: stopped)", habanero 4 slot lamps (lit only when `/slots` reports busy), Frontier dark, labelled "live now"; during a replay it says "at <time>" and infers machines from records at that time. | `/api/factory/status` relay check (`ECONNREFUSED` now); `/api/viewport/live` `home.slots`; label under PLANT. |
| C11 (rev. `81436cf`) | Replay plays recorded lines only, on a folded time axis (idle gaps folded); a replay that reaches the last record lands on Now. The header, tiles, story timeline, and the drawer's Cards and Batch jobs lists follow the replay time and say "as of <time> (replay)" or "now"; the Evidence tab is always live and says so ("this is now, not the replay time ..."). | Scrub to a time with the drawer on Cards, Batch jobs and Evidence; compare the lists with records up to that time. |
| C12 | Simulated mode is labelled in three places (plaque SIMULATED, a dashed banner, "no recorded time" on the strip), invents its stories (`sim-story-A/B/C`), closes any open drawer, and disables the replay controls. | Toggle `#m-sim`; check the labels and that no real story id or file path appears on the floor. |
| C13 (rev. `81436cf`) | Start and Stop each need a confirmation dialog and run only Factory's own `start.ps1` / `stop.ps1` via `POST /api/factory/{start,stop}` with `{"confirm":"start"}` or `{"confirm":"stop"}`. Any other body, including malformed JSON and `null`, is refused with 400 (never 500). Every press, refused ones too, is appended to `studio\data\factory-control.jsonl` (time, which, result) and the last one shows in Evidence ("Last Start or Stop press from Studio"). Stop is disabled while stopped. Neither was pressed with a confirm tonight. | `POST /api/factory/start` with `{bad`, `null` and `{}` → 400 each (checked: 400, 400, 400; three "refused" lines in the log); open Evidence and read the last press. |
| C14 (rev. `87d179c`) | All Factory routes added tonight are GET and read-only: `/api/factory/{stories,packet,floor,belt,card}`. Story and card ids must start with a letter, digit or `_` and contain no `..` (else 400). `packet` serves only `*.md` inside a story packet folder and returns `id`, `name`, `bytes`, `lines`, `modified`, `text` (no path). `card` returns `id`, `diff` (the contents of diff.patch), `reason` (from result.json) and `judge` = `{ verdict, reasons }` (the verdict sits inside `judge`). No response of these five routes, nor of `/api/factory/status`, carries an absolute filesystem path: free text (reasons, gate details, judge reasons) has any drive-letter or UNC path cut to its basename; structured source pointers are relative to the folder above williams-home-library (`williams-home-library\Factory\packets\<story>\events.jsonl`). File contents (`text`, `diff`) are returned as written. `/api/factory/status` keeps every check, PID, time and result; only its paths are reformatted (e.g. `williams-home-library\Factory\pipelines\runs\pid`); URLs such as the relay's `http://127.0.0.1:4000/health/liveliness` are kept whole. | `packet?id=..&name=story.md` → 400; `card?id=..` → 400; search each of the five responses for `[A-Za-z]:\\` outside `text`/`diff` (checked: 0 in status, belt, floor, stories, packet, card; status still `stopped`, PID 95704); `card?id=arb-smoke-1&root=williams-home-library%5CFactory%5Csmoke%5Croot%5Cruns` → 200 with keys id, diff, reason, judge. |
| C15 | Live checks are green: `qa/factory-check.js` on live 4321, signed in, at 1600x1000 and 1280x800, shows console errors 0 and HTTP errors 0; the floor fits 1280x800 with nothing behind the bottom bar (Other lines scrolls into view when opened). | Run `node qa/factory-check.js <prefix> 1280 800` and `... 1600`. |
| C16 | Keys: `1`-`9` open stories in display order (Zo story is 1), `e` opens Evidence, `o` opens Other lines, Escape closes the drawer; clicking bare floor closes it. | Press the keys on `/factory.html#still`. |

Changes after `0bc4723` that alter a claim (claims above marked "rev." carry the new behaviour):

| Commit | What changed | Claims |
|---|---|---|
| `87a5d9a` | The crate rides back on the return track over about 1.6 s; plant states shown at every size (so "down (expected: stopped)" shows at 1280x800 too); brass-rimmed cabinets; the Zo header chip is outlined, not filled. | C10, C12 |
| `565c246` | Status: a shell that only mentions `supervisor.ps1` / `pipeline.py run` no longer reads as STARTING (the committee's round-30 flicker). | C2 |
| (this commit) | Header counters carry the floor's icons: "⧗ Waiting on Zo" and "◷ Stalled" (critic 32 clarity: the two read alike). Labels only. | C1 unchanged |
| `7676d7e` | Header counters carry the floor's icons: "⧗ Waiting on Zo" and "◷ Stalled" (critic 32 clarity: the two read alike). Labels only. | C1 unchanged |
| `d2613cd` | Simulation lights a home slot per story at Execute; plant says "a story step is on the home model" instead of a slot count it cannot know; Home tokens hover counts the token-bearing events.jsonl lines separately from all lines; opening the drawer hides the hover card until the pointer moves; share caption "logged: home". | C7, C10 |
| `1eb446d` + `1bfb649` + `87d179c` | `/api/factory/status` runs its response through the same `pub()` (format only; the server.js line was committed inside the Bots helper's 1eb446d); `pub()` no longer mistakes the `p:` in `http://` for a drive letter. | C14 |
| `26a10cc` | W14 re-check: no absolute paths in belt/floor/stories/packet/card responses; packet without path, with lines; card judge = {verdict, reasons}. | C14 |
| `81436cf` | Committee fixes X1, W13, W14, W11, W5: exact-path runner + pid alive and equal + relay for RUNNING; 400 on bad/null JSON and a press log shown in Evidence; id validation and card fields; drawer lists follow replay, Evidence says live; Verify-then-Judge-I1 wording. | C2, C5, C11, C13, C14 |

Committee notes W2 and W5 (wording): C2 now states that RUNNING needs the relay as well as the runner and its live PID; C5 now names both failures in order (Verify 848/853, then Judge I1).
