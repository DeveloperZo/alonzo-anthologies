# Viewport history, replay and the flows API: evidence

Branch `mac-studio-split`. Everything below is a **claim** for the verification committee, each with its evidence path. Paths are relative to `studio\`.

## 0. Claims

| # | Claim | Evidence |
|---|---|---|
| C1 | No silent blanks: when the server is older than the page, the key is refused, Studio or habanero is down, or the history recorder is unreachable, the tab says so in plain words where the scene would be. A version stamp (API number and build hash) is on the page. | section 2; `public\viewport.js` (`diagnose`, `showFail`); `evidence\replay\reload-check.json` |
| C2 | Studio restarts itself on a server change (`node --watch`), an open signed-in tab stays signed in, and the page reloads itself when the build changes (the `#viewport` route is kept). | `evidence\replay\signedin-check.json`, `signedin-*.png` |
| C3 | A recorder on habanero writes one record per request plus per-second counter samples, as daily JSONL kept 45 days, under a LaunchAgent that restarts it. | section 3 |
| C4 | Replay plays a chosen time of today from those records, at 1x, 10x, 60x and 600x, with jump-to-time, a slider and a clickable day timeline. | section 4; `evidence\replay\live4321-*.png`, `live4321.json` |
| C5 | Range totals equal the sum of the records, and in an overlap window they equal the 8081 meter and the Factory usage file. | sections 5 and 6 |
| C6 | `GET /api/viewport/flows` returns tokens in and out, items done, items per million tokens, and live tok/s per origin machine and route. Every number checked equals the raw records. | section 7; `evidence\replay\flows-sample.json`, `flows-check.json` |
| C7 | Live slot speed matches habanero's own `/slots` counters, slot by slot. | section 7.3 |
| C8 | The Viewport tab shows only the scene and the replay controls. The lower panels are off. | `evidence\replay\live4321-no-panels.png`; DOM check in section 8 |

## 1. Restart: none needed by the user

Studio runs from the Windows logon task `StudioServer` with `node --watch server.js` (`start.ps1`). It restarts itself when a server file changes. The Studio key is kept in `%USERPROFILE%\.studio\secrets\studio-key-4321` and reused across restarts. The login cookie lasts 365 days. The recorder runs on habanero as LaunchAgent `com.local.arbitrage.history`.

## 2. No silent blanks (C1)

| Failure | What the page says where the scene would be |
|---|---|
| Server older than the page (404, or API number too low) | "Studio's server is older than this page. Restart Studio to load the Viewport." |
| Key refused (401/403) | "Studio did not accept this browser's key. Open Studio's login link again ..." |
| Studio not answering, or the stream dropped | "Studio's server did not answer: ..." / "The connection to Studio's server dropped ..." |
| habanero down | "habanero not reachable: <error>" |
| habanero up but reports no slots | "habanero answered but reported no slots. Nothing below is real." |
| History recorder down | red line in the replay panel: "History is not available: history recorder not reachable at ...". This was observed: with the recorder stopped, `/api/viewport/history/totals` answered 502 with that text. The range totals retry every 3 s. |

The page footer reads "Page needs API 2. Server: API 2, build <hash>, up since <time>." The build hash covers `viewport.js` and `server.js`.

## 3. Recorder (C3)

`history/recorder.py`: stdlib Python, its own process. It only sends GET requests to habanero, and the 8080 server was never restarted.

- It polls `/slots` twice a second and writes one record per request: start, first token, end, slot, tokens read, tokens written, tok/s, partial flag.
- It samples `/metrics` once a second: read total, written total, processing, deferred.
- It joins each record to the 8081 meter (`/meter/stats`, viewer key). The caller and exact counts replace the polled ones (`how=meter`). No match within 25 s gives `how=direct`. Meter rows with no slot record are kept as `meter-only`.
- Files are `requests-YYYY-MM-DD.jsonl` and `samples-YYYY-MM-DD.jsonl`, rotated by local day. Files older than 45 days are deleted.
- **Installed on habanero** with `history/install-mac.sh` over ssh (`zo@100.99.221.23`). LaunchAgent `com.local.arbitrage.history` runs with `KeepAlive` and `RunAtLoad`, listens on `100.99.221.23:4390` (the Tailscale address, the same one llama-server uses), and keeps data in `~/.arbitrage/history/data`. Install output: `1371 0 com.local.arbitrage.history`. Health after install: `llama_ok: true, meter_ok: true, last_slot_age 0.1 s`. Today's records from the PC recorder were copied over first, and the PC logon task was then removed.
- Studio reads the recorder through its own server with the key `viewport-history-key` (server-side only). The page never calls 8099, 8081 or 4390.
- Backfill: `history/backfill.py` added 455 rows from Factory `runs/usage.jsonl` and Studio `ollama-log.jsonl` for the part of today before the recorder started (`how=backfill`, no slot number).
- **Not recoverable:** the meter's earlier per-request log, because the meter serves only its last 15 rows, and direct traffic before the recorder started.

shortcut: a direct request shorter than 0.5 s is not seen as a slot. It shows only in the counter samples.

## 4. Replay (C4)

The panel is "Replay the day". It has Live, Play/Pause, 1x/10x/60x/600x, a day picker, a jump-to-time box, a slider and a day timeline stacked by caller (click it to jump). Replay draws the same scene from the records.

Live 4321, signed in, `qa/vp-shoot.js`, 2026-12-08 20:22 to 20:23 CST (`evidence\replay\live4321.json`):

| Moment | Screenshot | On screen |
|---|---|---|
| Live | `live4321-live.png` | 204 tok/s, 4 of 4 slots, 15 % context |
| 4:33:16 PM (backfill only) | `live4321-backfill-morning.png` | 3 tok/s, 2 of 4 slots, 1 % context, with the note that the recorder was not watching |
| 8:09:56 PM | `live4321-recorded-busy.png` | 260 tok/s, 4 of 4 slots, slot 0 reading 1,474 and writing 1,767 at 112 tok/s |
| 8:22:56 PM | `live4321-recorded-quiet.png` | 101 tok/s, 2 of 4 slots, 6 % context |

At 60x for 3 s the replay clock moved 180 s.

## 5. Range totals equal the records (C5)

Totals for Whole day, Last hour and Custom are summed server-side from the records (a request counts where its end falls). The page sums the same records again and prints "Check passed" or "Check failed". All live runs printed "Check passed". The second reviewer checked independently against the recorder: Whole day was 769 / 1,971,810 / 812,008 on both, and Custom 20:10 to 20:20 was 112 / 302,923 / 114,546 on both.

## 6. Overlap with the meter and the Factory (C5)

`history/check_overlap.py` → `evidence\replay\overlap-check.json`. Window 20:10:35 to 20:13:05:

| Source | Requests | Read | Written |
|---|---|---|---|
| 8081 meter, change in `factory` | 28 | 82,712 | 28,311 |
| Recorder, caller factory | 28 | 82,712 | 28,311 |
| Factory `usage.jsonl` | 28 | 82,712 | 28,311 |

## 7. Flows API (C6, C7)

`GET /api/viewport/flows?from=<epoch s>&to=<epoch s>` (Studio key, like every `/api` route). Both parameters are optional: the default is today until now. The range can be at most 31 days. A request counts in the range its end falls in.

- `rows`: one per origin machine × route, with `tokens_in`, `tokens_out`, `requests`, `items_done`, `items_per_million_tokens`.
- `routes`: one reconciled total per route, plus `live_tok_s`.
- `unmeasured`: what has no data, and why.
- **Unmeasured values are null, never 0.** Each null carries a reason.

Where each part comes from:
- **Route `habaneropowder`:** the recorder's records.
- **Frontier routes:** Claude Code transcripts (`~/.claude/projects/**/*.jsonl`), named by exact model. Usage is taken per message id, keeping the largest value, because one message is written as several lines.
- **Items done:**
  - Factory: jobs whose check passed, from `Factory/pipelines/runs/usage.jsonl`.
  - Studio: runs that finished. These are logged from now on to `data/runs.jsonl` (new, one line per finished run). Earlier runs had no completion record, so the reason says so.
- **Origin:**
  - lemonpepper: requests sent with the Factory and Studio meter keys. Both programs run on this PC.
  - null: traffic sent straight to 8080, with a reason.

### 7.1 Sample response (live 4321, 2026-12-08 20:57 CST, `evidence\replay\flows-sample.json`)

```json
{
  "api": 2, "from": 1796709600, "to": 1796784259.884,
  "rule": "a request counts in the range its end falls in; tokens_in counts cached prompt tokens too",
  "rows": [
    { "origin": "lemonpepper", "route": "habaneropowder", "kind": "home", "tokens_in": 2174285, "tokens_out": 907362, "requests": 860,
      "items_done": 759, "items_parts": { "factory_checks_passed": 759, "studio_runs_finished": 0 }, "items_per_million_tokens": 246.3,
      "items_reason": "Studio runs are counted only since the run log started (no run finished yet); Factory jobs are counted for the whole range" },
    { "origin": null, "route": "habaneropowder", "kind": "home", "tokens_in": 13865, "tokens_out": 4763, "requests": 4,
      "items_done": null, "items_reason": "no completion record for traffic that skips the meter",
      "origin_reason": "sent straight to 8080, not through the meter, so nothing records who sent it", "items_per_million_tokens": null },
    { "origin": "lemonpepper", "route": "claude-opus-5-5", "kind": "frontier", "tokens_in": 627495, "tokens_out": 1654, "requests": 7,
      "items_done": null, "items_reason": "Claude Code writes no task-done signal; tokens only", "items_per_million_tokens": null }
  ],
  "routes": [
    { "route": "habaneropowder", "kind": "home", "tokens_in": 2188150, "tokens_out": 912125, "requests": 864, "live_tok_s": 212.4 },
    { "route": "claude-opus-5-5", "kind": "frontier", "tokens_in": 627495, "tokens_out": 1654, "requests": 7, "live_tok_s": null,
      "live_reason": "transcripts are written after each message; no live rate" }
  ],
  "recorder_from": 1796782189.8,
  "unmeasured": [
    { "route": "frontier models through the Factory relay (claude-fable, claude-opus, claude-sonnet, claude-haiku)",
      "reason": "the relay (LiteLLM) runs without a database and logs request lines only, no model or tokens" },
    { "route": "Kiro", "reason": "no readable usage file on this PC" },
    { "origin": "limesalt", "reason": "no records from it reach this PC yet" }
  ],
  "notes": []
}
```

### 7.2 Every number against the raw records (`history/check_flows_v1.py` → `evidence\replay\flows-check.json`)

The script recomputes every number without Studio's code, over today up to a fixed end 60 s in the past. All rows came out equal:

| Check | API | Raw |
|---|---|---|
| lemonpepper × habaneropowder: requests, in, out | 856, 2,164,999, 900,310 | 856, 2,164,999, 900,310 (recorder on habanero) |
| unknown origin × habaneropowder | 4, 13,865, 4,763 | 4, 13,865, 4,763 |
| route total habaneropowder: in, out | 2,178,864, 905,073 | 2,178,864, 905,073 |
| items done (Factory checks passed + Studio runs finished) | 755 | 755 |
| lemonpepper × claude-opus-5-5: requests, in, out | 7, 627,495, 1,654 | 7, 627,495, 1,654 (transcripts) |

### 7.3 Live speed (C7)

The second reviewer found live slot speeds about 20 % low: 41 to 42 tok/s on the page against 52 tok/s from `/slots`. The cause was an average of per-poll rates that counted the reading phase as 0. Now each slot's speed is its own `n_decoded` change over the last 2 s of writing, timed at the middle of each GET. The total is the sum over busy slots. Check: two raw `/slots` reads 2 s apart, against Studio's per-slot value read mid-window:

| Slot | Raw tok/s | Studio |
|---|---|---|
| 0 | 45.3 | 44.3 |
| 2 | 45.3 | 44.3 |
| 3 | 45.3 | 44.3 |

Slot 1 changed task inside the window and was left out. The values are within 15 % (`within_15pct: true`). Equal speeds across slots are real: llama.cpp decodes all busy slots in one batch per step. An earlier sum-based comparison (202.7 against 112.8) was invalid for the same task-change reason and was replaced.

### 7.4 Why the old Tokens table showed three different "today" totals

| Label on the old panel | Value | What it actually counted |
|---|---|---|
| Seen today | 584,539 | Requests this Studio process watched finish since it last started (8:19 PM and later restarts), from its own `/slots` polling. A partial window. |
| Meter today | 2,779,905 | Every request through the 8081 meter since midnight, prompt including cached tokens, plus a "direct" estimate from `/metrics`. This includes 4 to 8 PM, which the recorder only has from the logs. |
| Server since restart | 2,164,480 | llama-server's own `/metrics` counters since habanero last started. Cache hits are not counted as prompt, and the counter moves only when a request ends. |

The flows API now returns one total per route for a range, summed from the recorder's records. In the overlap window that total equals the meter and the Factory file (section 6). For the whole of today it is lower than the meter because the meter's per-request rows before 8:09 PM cannot be fetched.

## 8. Lower panels off (C8)

The Last 2 minutes, Tokens, Landed, Waiting, Services, Alerts and Factory stories panels are hidden. Their elements stay in a hidden block only so the render code has somewhere to write until the new design lands. Live 4321, signed in with the saved cookie (`qa/vp-panels.js`):

`visibleHeadings: ["REPLAY THE DAY","CALLERS","ROUTE","HABANERO ...","LANDED"], lowerPanelsVisible: [], sceneVisible: true, replayVisible: true, loginPage: false`

Screenshot: `evidence\replay\live4321-no-panels.png`.

## 9. Reviews so far (verdicts by others, quoted, not mine)

| Reviewer | Verdict | Findings and what changed |
|---|---|---|
| e9c4eeb2 | REJECT | Server restarted twice mid-review (my edits), and Last hour totals failed once during a restart. Totals now retry every 3 s. Live scene, cross-check with `/slots`, replay at 4 times, 60x play and Whole day totals passed. |
| 99bcdb9a | REJECT (partial) | Live slot speeds about 20 % low: fixed (7.3). The server restarted mid-review. The counter sentence was unclear: the panel is now off. Range totals, replay, speeds and the slider passed. Open: the Play label at the "now" cap and the time box staying stale after the slider. |

The committee review has not run yet.

## 10. Commits on mac-studio-split

`5b321cc` (Viewport v1), my history and replay commits `dec6ab4`, `4bbf8a4`, `12cd01b` (cookie edit, made by the conductor), the totals retry commit, `4dfcb91` (concept frame), panels-off, and the flows API commit (`git log --oneline -12` on the branch). Others' uncommitted edits (`settings.json`, `scripts/opencode-config.js`, `_KNOWLEDGE/*`) are untouched.

## 11. Not checked or open

- The Play label at the "now" cap and the time box after a slider move.
- Relay frontier tokens and Kiro usage: no data source.
- limesalt: nothing reaches this PC yet.
- Studio items are counted only from runs that finish after this commit.
- No unit test for the recorder's join logic. The overlap and flows checks cover it.
