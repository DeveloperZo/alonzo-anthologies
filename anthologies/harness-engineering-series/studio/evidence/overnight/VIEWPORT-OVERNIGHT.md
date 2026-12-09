# Viewport overnight (2026-12-08 night)

## Final summary (2026-12-09 morning, no code changes in this wrap-up)

**Final checks on live 4321 (run 2026-12-09 about 04:40):** `qa/syntax-check.js` pass. `qa/render-check.js` pass (scene drawn, no errors). `qa/restart-check.js` pass (A and B). Screenshot of the live page: `evidence/overnight/final-viewport.png` (populated, no error banner, 0 page errors).

**What landed (latest commit e9e2a70, round 17):**
- Fixed the blank screen: a const was reassigned on every Kiro event. Kiro orbs now fire.
- Click a caller, route or result to see the numbers and a list of real requests.
- One cost line per source (Claude, Kiro, Cursor, OpenAI) and a total. Cursor and OpenAI say "no data" and why.
- Replay: day strip zoomed to recorded time, Whole day toggle, -1m/+1m, speeds, paused replay holds still.
- Keyboard: Space, arrows, L, Esc.
- Page survives Studio restarts (`resilient.js`, service worker, retry of failed reads).
- Calmer motion: steady flow sparks, caller tiles light with the route, Kiro chip holds 4 s.
- Tidier text: tooltips stay inside their column, hour labels readable, spend-trend counts whole minutes only.
- Round 17: drawer has a dim scrim; Results cards sit tighter.

**Latest fixed-axis critic scores (newest recorded: iterations 7 and 8; rounds 9 to 17 have no scores written down, and no round 18 results exist):** clarity 8.5, replay 8, motion 8.5, cost 8, drill-down 8, hover 8, polish 7, honesty 8. Nothing is at 9.

**Committee verdicts (`notes/committee/claims/ROUND-STATUS.md` was not found on disk; verdicts as given by the owner's handoff):** round A true: C1, C4, C9, C11, C12. False: C6, C8, C10, C13, C14, C15. Not checkable: C5. Claims that were false are NOT proven. Tonight's checks above do not replace the committee.

**Open limits:**
- Rounds 9 to 17 were not re-scored by a critic or re-run by a committee.
- The owner's 4,564 Kiro credits and about $54 Claude are not reproduced locally (ledger starts Dec 6).
- Per-app tok/s is not the same unit as the header tok/s.
- Keys do nothing in Simulated mode.
- Contrast is estimated, not measured.
- Stale history answers are marked in the API but not shown on screen.
- A syntax error saved while Studio watches code can leave it down until the next save.

Layout and style unchanged (Callers -> Routes -> Results, speakeasy). References: `VIEWPORT-REFERENCES.md`.

## What changed
1. **Blank/fault fix.** `takeEvents` in `public/poc/layers.html` reassigned a `const` for every Kiro (credits-only) event. That threw, stopped each poll, showed "Assignment to constant variable" and meant no Kiro orb ever fired. Now `let`. Before: `vp-render-0.png`. After: `vp-render-1.png`.
2. **Kiro orbs.** `qa/orb-check.js`: in 40 s on live, 1 Kiro event delivered, 1 Kiro packet on screen, 0 console errors.
3. **Drill-down (start simple).** Click any caller chip, frontier route row, home route or result card: right panel with the numbers behind it, same live data, Esc closes. `qa/detail-check.js` opens 4 targets, 0 errors. Screenshot `vp-detail-kiro.png`. Factory chip and Work done still open the Factory drawer.
4. **Cost lines.** One line per source plus "Total on the tab". Rates are in `data/prices.json` (source and date on hover). `qa/cost-check.js` recomputes from raw records x prices: live and replay at 8:30 PM both equal (`cost-check.json`).
5. **Small fixes from critic 1.** Kiro route reads "N cr today"; home slots labelled "slot 1-4".
6. **Console.** Landing load: 0 errors and 0 failed requests across render-check, orb-check, detail-check. The 404/502 was not reproduced (likely `/favicon.ico` and history 502 during recorder restarts, per handoff). Not changed in shared `index.html`.
7. `qa/render-check.js`: run after every save. Fails on no scene, no numbers, any console error/4xx/5xx, or the fault banner.

## Kiro credits reconciliation
Source: `~/.kiro/crew/usage/tokens/<day>.jsonl`, every Kiro Crew session on this PC (chats, workers, subagents, background). Ledger: Dec 6 512.3, Dec 7 1,108.4, Dec 8 about 1,320 by evening: about 2,940 over three days. The owner's 4,564 is not reachable from local data: the ledger starts Dec 6, and the Kiro usage page likely adds earlier days and Kiro use outside Kiro Crew (for example limesalt). Nothing was forced to match.
Claude: 629k tokens is ~$0.46 at list price because ~94% are cache reads ($0.20/M). The owner's ~$54 would need a different basis (Claude Code's own display, another span, another machine). Unknown.
Price gap: owner's implied ~$0.0079/credit vs list $0.02 (kiro.dev/pricing, 2026-12-08). The table is editable.

## Critic scores
Iteration 1 (fresh critic, saw only `vp-render-4.png`; could not read the other files): clarity 5-6, cost 4-7, drill-down 2-4 (judged before it saw the panel), polish 5-7, honesty 8 across Grafana, Datadog, Honeycomb, Langfuse, LangSmith, Helicone, Linear. Fixes taken: units on Kiro credits, total line, slot labels. Not taken yet: contrast raise on dim labels, flow-origin labels, bar hover titles. Only one iteration was run, not three: the owner reprioritised to Bots and Factory.

## Claims and evidence
| Claim | Evidence |
|---|---|
| Scene renders, no fault, 0 errors | `qa/render-check.js`, `vp-render-6.png` |
| Kiro orb fires | `qa/orb-check.js` output (1 event, 1 packet) |
| Cost lines match raw sources, live and replay | `cost-check.json` (equal: true) |
| Detail panel works | `qa/detail-check.js`, `vp-detail-kiro.png` |
| Replay matches at 8:30 PM | `cost-check.json` replay block; `qa/history-check.js` needs different arguments and was not rerun |

## Known gaps
Replay drag and Play were not re-driven by a user-like test tonight. Detail panel is a plain key-value list (no request list per caller). Contrast of dim labels is an eyeball estimate. Orb check saw one orb, not a rate. No tri-validation committee was run, so every claim above is unverified by that standard.

## Iterations 2 and 3 (fresh critic each; screenshots copied to a folder the critic could read)
Scores are clarity / cost / drill-down / replay / polish / honesty.

| Iter | Critic scores | Screenshots | Fixed after |
|---|---|---|---|
| 1 | 5-6 / 4-7 / 2-4 / n/a / 5-7 / 8 | before `vp-render-0.png`, after `vp-render-4.png` | units on Kiro credits, total line, slot labels |
| 2 | 7 / 7 / 5 / 6 / 8 / 9 | `vp-render-7.png`, `vp-1280.png` | spend line in hero card, -1m/+1m buttons, key hints, recent Kiro turns in the Kiro panel (those seen since page open) |
| 3 | 8 / 8 / 5 / 7 / 8 / 9 | `vp-render-8.png`, `vp-1280b.png`; after fixes `vp-render-9.png`, `vp-1280c.png` | visible key-hint line, "tokens: not logged by Kiro", "Click for details" hover, rounded credits in replay |

Added this round: keyboard (Tab reaches every caller, route, result; Enter opens; Esc closes; on the strip Left/Right step 1 min, Shift 10 min, Home/End; Space play/pause; L live), replay clock shows "N min ago", Play reads "Replay last hour" while live. `qa/kbd-check.js` at 1280 px: no sideways scroll, Enter opens, Esc closes, arrows give "11 min ago", L returns "Live". render-check, detail-check, orb-check all 0 errors after the last save.

Not done (critic asks, left): empty offline cards collapsed to one line, hero-card dead space, "yesterday at this hour" delta, per-request lists beyond Kiro turns seen this page, hover explanation on "not recorded". Drill-down stays at 5/10; the main gap versus Honeycomb and LangSmith is a real per-request list. Critics judged static screenshots only; they did not test motion. No tri-validation committee was run, so claims stay unverified by that standard.

## Round 3: per-request list, critic asks, motion pass
**Added**
- Detail panels (click a caller, route or result) now hold a per-request list: time, route, caller, tokens in / out (Kiro: credits), seconds, cost. Filter buttons (All, Home, Frontier, Claude, Kiro) and a text filter. Click a row: the replay cursor jumps to it and the panel closes. Server: `GET /api/viewport/history/list?day=&route=&q=&limit=` in `viewport.js` (`requestList`), from the recorder's records (home, cost "free"), Claude Code transcripts (cost at `data/prices.json`), and Kiro Crew's usage ledger (credits, seconds). A field a source does not keep is null and shows a dash. Screenshot `vp-requests-kiro.png`.
- Offline callers collapse to one line; "vs yesterday at this hour" line in the hero card (spend always when yesterday has any; tokens only when the recorder covered yesterday); hover note on the strip for "not recorded" and "meter log only".
- Critic 4 (motion and hover) fixes: strip tooltip clamped inside the page and shorter; panel docked below the strip so the strip and transport stay visible; "tok/s" and "cost" labels; chip title explains that app rates count prompt + written tokens.

**Critic 4 (frames in `evidence/overnight/motion/`)**: motion 7, hover 5, drill-down 7, replay usability 6, polish 7. The critic read 3 of 8 motion frames, so motion verdicts are partial. Not fixed: smoothing the per-app tok/s, fixed 60-minute sparkline window, a 2 s hold on the "steady / +14%" wording.

## Claims for the committee
| # | Claim | How to check |
|---|---|---|
| C1 | Landing `/` signed in renders the scene, no fault banner, 0 console errors, 0 4xx/5xx | `node qa/render-check.js out.png` (exit 0) |
| C2 | A Kiro turn makes an orb fire (the const bug is gone) | `node qa/orb-check.js`: kiroEventsDelivered >= 1 and maxKiroPacketsOnScreen >= 1 (needs a Kiro turn in the 40 s window) |
| C3 | Kiro credits cover chats, workers, subagents and background, from `~/.kiro/crew/usage/tokens/<day>.jsonl` | Sum the day file; compare to the Results card "Kiro N credits" (the parts are in the Kiro hover) |
| C4 | One cost line per source; Claude and Kiro lines equal the raw records x `data/prices.json`, live and at a replay time | `node qa/cost-check.js out.json` (`equal` true) |
| C5 | The owner's 4,564 credits and ~$54 Claude are NOT reproduced locally; nothing was forced | Ledger starts 2026-12-06 (about 2,940 credits Dec 6 to 8); Claude 629k tokens is ~$0.46 at list price |
| C6 | Detail panels list real requests; counts equal the sources | `qa/req-check.js`; compare the panel's "N requests" with `GET /api/viewport/history/list?day=<today>&route=kiro` and the day file line count (Kiro), `history/day` requests (home) |
| C7 | Clicking a request row moves the replay cursor to its time | `qa/req-check.js` afterJump clock is near the clicked row's time, panel closed |
| C8 | Keyboard: Tab+Enter opens, Esc closes, strip arrows step, Space plays, L goes live; no sideways scroll at 1280 px | `node qa/kbd-check.js 1280 out.png` |
| C9 | Offline callers collapse; vs-yesterday line shows only parts with data | Screenshot `vp-render-11.png`; `GET /api/viewport/live?at=<now-86400>` has `coverage_at` and `results.cost` |
| C10 | Nothing is invented: unmeasured shows "no data yet" or a dash with a reason | Inspect Cursor, OpenAI, limesalt, cinnamonsugar in the Live view |

**Known gaps and risks**
- Per-app chip rates (for example Factory 904 tok/s) count prompt + written tokens and can exceed the headline home tok/s (writing only). Explained in the chip title; not unified.
- The list shows the newest 200 rows of a day. Claude and Kiro keep no per-request tokens in/out or seconds respectively (dashes). Recent Kiro turns in the route panel are those seen since the page opened.
- After any save, `node --watch` restarts Studio; for a few seconds `/` can answer 500 or the iframe is missing. Two of my own check runs hit this and passed on retry. This is the likeliest cause of the owner's blank screenshot at 23:10, but it is unproven.
- No tri-validation committee has run. Critics saw screenshots and some frames, not the live page. Contrast of dim labels is unmeasured.

## Restart resilience (owner's 23:10 blank screen)
**Finding.** Studio restarts itself on every code save (`node --watch`). `qa/restart-check.js` measures it: the server is unreachable for about 100 ms, and the open page recovered by itself 253 ms after it was back, with 0 page navigations. A short outage alone does not explain a blank screen. Two other causes remain possible and are unproven: (1) a save that leaves a syntax error, where `node --watch` stops and waits for the next save, so Studio stays down until then; (2) a page load that lands in a restart and shows the browser's own error page. `node --check` before saving server files now guards (1) in my own edits. A supervisor that restarts a crashed node (in `start.ps1`, which is not mine) would remove it for good; not done.

**Fix (shell, under the lock).** `public/resilient.js`, loaded first by `public/index.html`:
- GET requests that fail (network error or 5xx) are retried with backoff for about 10 s; a calm bar says "Studio is restarting... back in a moment." and goes away on the first good answer. Writes are never retried.
- `public/sw.js` (service worker): a page load that fails or answers 5xx gets a small "Studio is restarting" page that polls and reloads itself.
- A watchdog reloads a blank Viewport or Factory frame.
- The Viewport page now says "Studio is restarting, back in a moment." instead of "Failed to fetch".
- Favicon link added (removes the likely 404).
- Server startup: `listen` already runs before `VIEWPORT.start()` and static files are served from the same handler; no server change made.

**Test.** `node qa/restart-check.js` (exit 0 on pass): A changes a watched file so Studio restarts with the page open, then restores it. Result: down at 217 ms, back at 317 ms, scene recovered 253 ms later, no reload. B makes the page load fail for 4 s: scene back 441 to 974 ms after the outage ended (limit 10 s). Both passed on three runs.

## Corrected claims after the committee round (supersede C1-C10 above where they differ)
The committee held C2, C3 and C7 and rejected the rest. Defects fixed in code, with the checks to rerun:

| # | Corrected claim | Check |
|---|---|---|
| C1 | Landing `/` signed in renders the scene with no fault banner, 0 console errors and 0 4xx/5xx. The history API now retries once after 400 ms and then serves the last good answer for the same path, marked `_stale` with its time, so a recorder blink no longer turns a page poll into a 502. If the recorder has never answered since Studio started, the 502 still stands. The Viewport frame also loads `resilient.js`, which retries failed GETs for about 10 s. | `qa/render-check.js`; `qa/replay-devices-check.js` errs empty |
| C2 | Kiro turns fire an orb, sized by credits (`2.5 + 1.4 x sqrt(credits)` px, capped at 7). No token count is assumed for Kiro anywhere; the old 400 tokens per credit is gone. | `qa/orb-check.js` |
| C3 | Unchanged (held 6 of 6). | as before |
| C4 | One cost line per source, four sources: Claude, Kiro, Cursor ("no data: usage stays on Cursor servers"), OpenAI ("no data: no client logs or API key on this PC"), plus a total. Claude and Kiro figures equal raw records x `data/prices.json`, live and in replay. | `qa/cost-check.js` (`equal` true), screen lines in its output |
| C5 | The owner's 4,564 credits and ~$54 Claude are not reproduced locally and nothing was forced. The ledger starts 2026-12-06: Dec 6 512.3, Dec 7 1,108.4, Dec 8 1,649.8, so **3,270.5 credits for Dec 6 to 8** as read at 00:09 on Dec 9 (the day files were still growing earlier: about 2,940 at 23:00 and 3,158 at 23:47). Claude 629k tokens is about $0.46 at list price. | sum the three day files in `~/.kiro/crew/usage/tokens/` |
| C6 | Detail panels for Claude, Kiro, home, Factory, Studio and the result cards list real requests from the sources and say "newest N shown"; "Show 200 more" pages up to 500, and the text filter narrows beyond that. Cursor, OpenAI and offline or no-data devices show a reasoned empty state ("No request list here: ...") instead of a list. | `qa/req-check.js`; open the Cursor chip panel |
| C7 | Unchanged (held 6 of 6). | `qa/req-check.js` afterJump |
| C8 | Enter on a focused chip, route or result opens it; Esc closes. Space plays or pauses and L goes live wherever focus is (chip, button or page), except inside a text field or select. Strip arrows step one minute (Shift ten), Home and End jump. No sideways scroll at 1280 px. Keys do nothing in Simulated mode (replay is a Live-mode feature). | `qa/kbd-check.js 1280 out.png`: `spaceOnChip.plays` true, `panelOpen` false, `LwithButtonFocus` "Live · now" |
| C9 | In Live, devices the server reports offline or off the tailnet collapse to one line. In replay, a device with no data at that time (limesalt, cinnamonsugar on Dec 8 at 8:25 PM) collapses too and says "no data at this time"; lemonpepper shows its six chips. The vs-yesterday line shows only parts with data. | `qa/replay-devices-check.js`: limesalt and cinnamonsugar collapsed, lemonpepper 6 visible chips |
| C10 | Cursor and OpenAI each show "no data" with a visible reason (and the full reason on hover); limesalt and cinnamonsugar show "offline", "not on the tailnet" or "no data at this time". Kiro orbs use credits, not an assumed token count. Per-app chip rates (prompt plus written tokens) are explained in the chip hover. | Inspect the Results card and `takeEvents` in `layers.html` |

Remaining known gaps: per-app tok/s is not unified with the headline home tok/s; Factory per-app rate smoothing and the 2 s hold on the "steady / +14%" wording are not done; keys do nothing in Simulated mode; the history fallback can serve a stale answer (marked in the response, not yet shown on screen).

## Iteration 5: all frames read (8 motion frames and 8 hover frames, `evidence/overnight/hover/`, critic read every file)
Scores, previous to now: motion 7 to 7, hover 5 to 6, drill-down 7 to 8, replay 6 to 6, polish 7 to 6.5. The 8+ target was **not reached** for hover, replay or polish.

What the critic found and what was done:
- Strip tooltip too narrow (one word per line): minimum width 280 px. Done.
- Tooltips showed raw file paths: path segments are dropped from the hover note (paths stay in the detail panel). Done.
- Home tooltip showed "0 tokens" while the card shows a dash: it shows a dash too. Done. Chip tooltip now says its rate counts prompt plus written tokens of the last 30 s (the header's tok/s counts written tokens only). Explained, not unified.
- "secs" column all dashes: hidden when every row lacks it. Done. Hover tooltip closes when a panel opens. Done.
- Strip markers too small: enlarged (spike 10 px, Kiro diamond 10 px, Factory bar 3 px). Done.
- Found by the detail check after my edits: the hover code read a missing element and threw (3 page errors); fixed with a guard, 0 errors on `qa/detail-check.js`, `qa/req-check.js`, `qa/hover-check.js`, `qa/render-check.js`.
- Not done: zoom the strip to the recorded span (about 75% of the day reads "not recorded"); a chip keeps easing for about a second after a replay is paused, so it can look unfrozen; the tokens sparkline switches between line and filled style as its scale changes; the Home tooltip has no sparkline when there is no history yet; "home 0 tok/s" in the header beside a Studio chip at 1,441 tok/s is a unit difference (explained in the chip tooltip).

## Iteration 6 (critic opened all 20 frames and the reference list)
Scores, previous to now: motion 7 to 7.5, hover 6 to 7, drill-down 8 to 8, replay 6 to 7, polish 6.5 to 7. The 8+ target is **not reached** for motion, hover, replay and polish.

Built this round (d0b4f67 and after): the day strip zooms to the recorded span by default with a "Whole day" toggle; chips freeze when a replay is paused (qa/freeze-check.js: chips, headline and clock identical over 4 s after a pause, frame p-paused.png); one sparkline style (filled area with a line, fixed scale floor); a stale-history banner when the recorder's last answer is served (not yet seen live, the recorder has not failed since); dim and muted text brighter; tooltip titles share one grammar ("Kiro � on lemonpepper", "Kiro � frontier route"); home slot tiles say idle, reading or writing.

Critic's remaining asks: show a caller going from no data to active during a replay (the 8 frames only show the same two callers); drop the "no activity in the last minute" line when it repeats the headline; add a "why" line to empty-state tooltips for Tokens tonight and Home.
Claims added: C11 the strip defaults to the recorded span and Whole day restores 24 h (HS.view in the page, toggle button); C12 a paused replay does not change any number for 4 s (qa/freeze-check.js exit 0).

## Iterations 7 and 8 (two critics each, the frame set split so each could open every image)
Fixed axes, previous to now: clarity 8 to 8.5, replay usability 7.5 to 8, motion 8 to 8.5, cost 8 to 8, drill-down 8 to 8, hover 8 to 8, polish 7 to 7, honesty 7 to 8. Nothing is at 9 yet. Each critic named one change per axis under 9; done after the second critic: caller tiles light at the same moment as the route (fast attack, slow decay), clicking a strip marker jumps to it, Kiro shows per-minute rates in replay, tooltips anchor beside the hovered item (left of the route and result cards), the Frontier card leads with spend (~dollars) and states that Kiro is billed in credits, a note under Home tokens says they are counted from recorded requests when the server counter spans midnight, muted text raised again.
Not done: a flow line from an active Kiro or Claude tile to its Frontier row in a paused frame; labels printed on the strip diamonds (tooltip only); a Claude panel row explaining turns with no request trace; pixel-measured contrast.

Claims added: C13 the Frontier card's large figure equals the Total on the tab row (qa/cost-check.js); C14 home tokens equal the sum of recorded requests when the counter spans midnight, and the card says so (GET /api/viewport/live: home.tokens equals esults.home, home.tokens_reason starts "summed from the recorded requests"); C15 
ode qa/syntax-check.js passes before every save (a syntax error in my own edit blanked the live Viewport for about 3 minutes tonight at about 00:20).
