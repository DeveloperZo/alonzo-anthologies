# Handoff from chat-52 (Gatekeeper worker), 2026-12-08 23:15 CST

Branch `mac-studio-split`. Everything below is on live Studio 127.0.0.1:4321, which restarts itself (`node --watch`). These are claims, not verified results; the committee has not checked the newest parts.

## Done (committed)

| What | Where | Evidence |
|---|---|---|
| Viewport = Studio's landing tab (layers.html in Studio's frame), Live by default, Simulated toggle | `public/poc/layers.html`, `public/app.js` (iframe tab), `public/viewport.css`, `server.js` (`/` serves Studio, `/studio` gives 302) | `evidence/live/LIVE-EVIDENCE.md` L1-L14 |
| `GET /api/viewport/live`: devices x apps, frontier, home, results, 1-s history, completions | `viewport.js` `live()` | `evidence/live/live-check.json` |
| Day replay in the new view: strip, drag line, Play 1x/10x/60x/600x, Live, day picker; `GET /api/viewport/live?at=` and `/api/viewport/live/day` | `viewport.js` `liveAt()`, `liveDay()`, `coverageKind()`; `layers.html` DAY HISTORY block | `evidence/live/history-check.json`, `history-*.png` |
| Factory drawer (Work done or the Factory chip): status, jobs, read-only outputs | `viewport.js` `factoryStatus/Jobs/Output`; `/api/viewport/factory/{status,jobs,output}`; `layers.html` FACTORY DRAWER block | `evidence/live/drawer-*.png`, `drawer-check.json` |
| habanero bot pinned to the home model through the 8081 meter (no Ollama, no memory service), with `@bot` routing | `bots/habanero.json`, `engines/opencode.js` (`pick`, pin check), `server.js` (skips recall and chips for pinned bots), `public/app.js` `send()` | `evidence/live/habanero-bot-check.json` |
| History recorder v3 on habanero (LaunchAgent), deduplicated, meter-log backfill | `history/recorder.py`, `backfill_meter.py`, `dedupe_file.py`, `test_recorder.py`, `FIXES-2026-12-08.md` | `FIXES-2026-12-08.md` status table |

## Half-done (code is live, NOT verified, in the last commit)

1. **Kiro activity fix.** Credits now come from Kiro Crew's usage ledger, which covers all sessions on this PC. The chip lights while a turn or step is active in the session logs. It shows `N turns/min · X credits/min`, and the stream width is credits/min x 8 (`CREDIT_W`). Verified: the chip lit and its numbers changed with activity. NOT working: no Kiro orb was ever seen on screen. The API does return kiro events (`/api/viewport/live?since=` lists them). The page debug script `scratch/vp/orbdbg.js` printed nothing, so check that `takeEvents` receives them, that `L.since` moves on, and that packets survive. `qa/kiro-check.js` still compares against the session log (crew-log), not the ledger, so update it.
2. **Cost lines.** The Results frontier card shows one line per source: `Claude 629k / ~$0.46` and `Kiro 1,153 credits / ~$23`, with source and date on hover. Kiro's hover also breaks credits into chats, workers, subagents and background. `qa/cost-check.js` recomputes from the raw records x `data/prices.json`, and it matched the screen live and at the 8:30 PM replay (`evidence/live/cost-check.json`, `cost-live.png`, `cost-replay-2030.png`). Prices (`data/prices.json`, gitignored, seeded by `viewport.js` `PRICES_SEED`):
   - Claude Opus 5.5: $4 in, $5 for 5-minute cache writes, $8 for 1-hour cache writes, $0.20 cache read, $20 out per MTok. Source: platform.claude.com/docs/en/about-claude/pricing, read 2026-12-08.
   - Kiro: $0.02 per credit (included credits on every paid plan; add-ons are $0.04). Source: kiro.dev/pricing, read 2026-12-08.
3. **The user's figures are not reached, and nothing was forced to match.**
   - Claude: 629k tokens at list price is about $0.46, because about 94% of them are cache reads at $0.20 per million. The user's ~$54 would need about $86 per million. Unknown source; maybe Claude Code's own cost display, another time span, or another machine.
   - Kiro: the usage ledger has 1,153 credits today, 512.3 on Dec 6 and 1,108.4 on Dec 7, so 2,773 for Dec 6 to 8. The ledger starts Dec 6. The user's 4,564 is likely Kiro's month-to-date usage page, which also covers days before Dec 6 and Kiro used outside Kiro Crew on this PC (for example limesalt).
   - Price: the user's ~$0.0079 per credit does not match the list $0.02.
4. **Kiro credit total across all sessions.** `~/.kiro/crew/usage/tokens/<day>.jsonl` is the source. It covers dashboard chats, workers (`chat-NN` slots), subagents (`surface: subagent`) and background jobs (`bg:*`). The session logs alone (crew-log turn/completed) gave only 834 for today, because they miss subagents and background jobs. Today: chats 289, workers 553, subagents 294, background 17. Parent-bot attribution per worker is not done; the slot names it (`member-<bot>` or `chat-NN`).
5. **Factory tab.** Server only, no UI yet:
   - `viewport.js` `factoryTab()` reads real checks (process list via CIM, runs\pid, relay `/health/liveliness`, usage.jsonl mtime and line count, STOP file, Startup folder) plus in-flight jobs, the queue, tok/s, and today and all-time totals with their sources.
   - It is served at `GET /api/factory/status`.
   - `factoryControl()` is behind `POST /api/factory/start|stop` and needs the body `{"confirm":"start"}` or `{"confirm":"stop"}`. This is a real action: start runs Factory's own start.ps1. No UI calls it. It was not tested, and Factory was not started.
   - Still to build: the rail icon with its badge (`public/index.html` rail button, `app.js` VIEWS and PAGES, badge poll), the Factory page, and the belt.
6. **Factory belt.** Not started. The original model is the old board's Factory belt:
   - Stations and the crate model: `F:\Programming\williams-home-library\board\board.js` lines 40-62 (`STATIONS`, `BINS`), `buildEvents()` lines 156-195, `stepCrates()` around line 317.
   - Its README section "The Factory belt" covers Designate, Define, Compile, Execute (home), Judge (frontier), Verify, Accept (Zo, waits), Deploy, Observe, and the Done/Stopped pallets.
   - Data: `Factory\packets\<story>\events.jsonl` (two exist: entitlements-relational and M-MONO-016-s1).
   - The batch pipelines (`Factory\pipelines\runs\usage.jsonl`) have only one gate, the mechanical check, and no judge.

## Open findings

- **Console 404 and 502 on landing** (user-reported). Not reproduced in headless runs (`evidence/factory/console-before.json`: none). Likely causes:
  - 404: `/favicon.ico`, because `public/index.html` has no icon link. Fix not applied: add `<link rel="icon" href="data:,">`.
  - 502: the history routes (`/api/viewport/history/*`, `/live/day`) when the habanero recorder did not answer, for example during the recorder restarts at 21:17 and 21:19. Studio answers 502 with `source: 'history'`.
- Studio restart at 21:04:46 with the same build: cause not proven (`FIXES-2026-12-08.md`). `server.js` now logs each watched file's mtime at boot to `data/logs/boot.jsonl`.
- `FIXES-2026-12-08.md` steps not applied: rename the stale PC copy `%USERPROFILE%\.studio\history`, and the manual-caller probe call.
- The habanero bot depends on the conductor's uncommitted edits to `settings.json` and `scripts/opencode-config.js` (habaneroUrl 8081, habaneroKeyFile). OpenCode was restarted once through the StudioServer task to read them.

## Where each data source is read

| Source | Path or URL | Read by |
|---|---|---|
| habanero slots, metrics, props | `http://100.99.221.23:8080/{slots,metrics,props}` (key in `%USERPROFILE%\.studio\secrets\habanero-api-key`) | `viewport.js` `pollSlots`, `pollSlow` |
| History recorder | `http://100.99.221.23:4390/h/{requests,samples,health,days}` (key `viewport-history-key`); files `~/.arbitrage/history/data` on habanero | `viewport.js` `hfetch`, `loadDay` |
| 8081 meter | `http://127.0.0.1:8099/api` (meter view); on habanero `~/.arbitrage/meter/requests.jsonl` | `viewport.js` `pollSlow`; recorder join |
| Factory | `F:\Programming\williams-home-library\Factory\pipelines\{runs\usage.jsonl, runs\pid, queue\*, out\<kind>\*.md, STOP}` | `factoryJobs`, `factoryOutput`, `factoryTab`, `live` (items) |
| Studio runs | `studio\data\runs.jsonl` (since 20:5x today), `data\ollama-log.jsonl` | `live` (chats), `enrich` |
| Claude Code | `~/.claude/projects/**/*.jsonl` (usage per message id, cache 1h/5m split) | `claudeRows`, `claudeCost` |
| Kiro credits | `~/.kiro/crew/usage/tokens/<day>.jsonl` | `kiroLedger` |
| Kiro activity | `~/.kiro/crew/crew-log/sessions/*/log.jsonl` (turn and step lines) | `kiroTurns` |
| Devices | `C:\Program Files\Tailscale\tailscale.exe status --json` | `tailscale()` |
| Prices | `studio\data\prices.json` | `prices()` |

## Files I touched in this pass

`viewport.js`, `server.js`, `engines/opencode.js`, `bots/habanero.json`, `public/app.js`, `public/index.html`, `public/viewport.css`, `public/poc/layers.html`, `public/version.json`, `history/*`, `qa/{live-check,history-check,drawer-check,habanero-bot-check,kiro-check,cost-check,console-check}.js`, `evidence/live/*`, `evidence/factory/console-before.json`, this file. Deleted: `public/viewport.js` (old scene), `public/poc/index.html` (selector), `history/install-win.ps1`.
