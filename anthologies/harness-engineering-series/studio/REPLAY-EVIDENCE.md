# Viewport history and replay: evidence

Branch `mac-studio-split`. Status: built and checked on a private copy. **The live check on 127.0.0.1:4321 is pending the Studio restart (section 1).** Section 7 is filled in after it.

## 1. Restart step (the one thing the user does)

The live Studio (process started 6:04 PM) is older than the Viewport code. Stop it and start it again:

1. In the window running Studio press `Ctrl+C`.
2. Run `powershell -File F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\start.ps1`

That opens the new login link in the browser (the key is in `%USERPROFILE%\.studio\secrets\studio-login-4321.url`, never printed). The history recorder is already running as a logon task (`StudioViewportHistory`), so nothing else is needed.

## 2. What was wrong

The browser had the new page, the server had no `/api/viewport` (404), and the page drew an empty scene. Now:

| Failure | What the page says where the scene would be |
|---|---|
| Server older than the page (404, or API number too low) | "Studio's server is older than this page. Restart Studio to load the Viewport." |
| Browser key refused (401/403) | "Studio did not accept this browser's key. Open Studio's login link again ..." |
| Studio not answering / stream dropped | "Studio's server did not answer: ..." / "The connection to Studio's server dropped ..." |
| habanero down | "habanero not reachable: <error>" |
| habanero up but no slots | "habanero answered but reported no slots. Nothing below is real." |
| History recorder down or key missing | red line in the replay panel: "History is not available: history recorder not reachable at ...". Seen for real in this build: stopping the recorder made `/api/viewport/history/totals` answer 502 with that text. |

A footer line shows the version stamp: "Page needs API 2. Server: API 2, build <hash>, up since <time>." Server API number and a hash of the server file are in every snapshot.

## 3. The recorder

`studio/history/recorder.py`, stdlib Python, its own process (it only sends GET to habanero; 8080 was not touched).

- `/slots` twice a second: one record per request: start, first token, end, slot, read tokens, written tokens, tok/s, partial flag.
- `/metrics` once a second: counter samples (read total, written total, processing, deferred).
- 8081 meter (`/meter/stats`, viewer key) joined to each record: caller and the exact token counts replace the polled ones (`how=meter`). No match inside 25 s means `how=direct`. Meter rows with no slot record are kept as `how=meter-only`.
- Daily files `requests-YYYY-MM-DD.jsonl`, `samples-YYYY-MM-DD.jsonl` in `%USERPROFILE%\.studio\history`. Rotation is by local day; files older than 45 days are deleted.
- Survives reboots: `install-win.ps1` registers task `StudioViewportHistory` (at logon, restart every minute, no time limit). Installed and running on 127.0.0.1:4390; the key is `viewport-history-key` in the secrets folder.
- Studio's server reads it with that key (`/h/requests`, `/h/samples`, `/h/health`) and serves `/api/viewport/history/{days,day,totals}`. The browser only talks to Studio. Nothing in the page links to 8099 or 8081.

**Where it runs: on this PC, not the Mac.** I have no login to the Mac (ssh from here: permission denied), and habanero 8080 and the 8081 meter are reachable from here over Tailscale. `install-mac.sh` is written for the Mac LaunchAgent (same script, binds the Tailscale address). It is untested. To move it: run it on the Mac, copy `serve.key` to `viewport-history-key`, set `historyUrl` in Studio settings.

shortcut: a request shorter than 0.5 s that did not use 8081 is not seen as a slot; it shows only in the counter samples. Start and end times are good to 0.5 s.

### Backfill of today
`history/backfill.py` loaded what existed before the recorder started: 455 rows from Factory `runs/usage.jsonl` (exact start and end, landing, mechanical check) and Studio's `ollama-log.jsonl`, marked `how=backfill`. They have no slot number (the replay places them in a free lane and says "slot not recorded"). **What cannot be recovered:** the meter's per-request log lives on the Mac and the meter serves only its last 15 rows, so earlier meter requests from other callers and earlier direct traffic are not in history. The timeline shades the time before the recorder started as "not recorded (backfill only)". The model server's `/metrics` has totals only, no history.

## 4. Replay

Panel "Replay the day" in the Viewport: Live, Play/Pause, 1x/10x/60x/600x, day picker, jump-to-time box, a slider over the whole day, and a day timeline (tokens written per minute, stacked by caller: Factory, Studio, other via 8081, direct) that you click to jump. The same scene (callers, queue, 4 slots with context glass, token dots, landing bins, landed table) is drawn from the recorded requests. Dots run at the recorded rate in recorded seconds; at 10x and above only the clock speeds up.

Check: at 60x for 3 seconds the clock moved 181 s (expected about 180). The Waiting tile shows only the model's deferred count in replay; the Factory queue, services, alerts are "not kept in history" rather than invented.

## 5. Range totals equal the records

Totals for Whole day / Last hour / Custom are summed server-side from the recorded requests (a request counts in the range its end falls in). The page sums the same records again and prints "Check passed" or "Check failed".

Private copy, recorder file read directly vs `/api/viewport/history/totals`, same bounds:

| Range | File | API |
|---|---|---|
| Day so far | 502 req, 1,259,144 read, 547,565 written | 502 req, 1,259,144 read, 547,565 written |
| One hour | 457 req, 1,202,131 read, 545,406 written | 457 req, 1,202,131 read, 545,406 written |

## 6. Totals equal the meter and the Factory (overlap window, live recorder)

`history/check_overlap.py`, output `evidence/replay/overlap-check.json`. Window 20:10:35 to 20:13:05 (150 s), meter totals read before and after through the meter view:

| Source | Requests | Read | Written |
|---|---|---|---|
| 8081 meter, `factory` delta | 28 | 82,712 | 28,311 |
| Recorder, caller factory | 28 | 82,712 | 28,311 |
| Factory `usage.jsonl` rows in window | 28 | 82,712 | 28,311 |
| Meter `studio` delta / recorder | 0 / 0 | 0 / 0 | 0 / 0 |

The model server's own written-token counter moved 27,030 in the same window; the recorder's records sum to 28,311 (104.7 %). The counter only moves when a request ends, so a request that straddles the window edge lands on different sides. This line is not exact and I do not claim it is.

Studio traffic was zero in that window, so the Studio side of the match is only shown for backfill rows.

## 7. Screenshots (private copy, port 4391, own data; `evidence/replay/`)

| Time | Shot | Numbers on screen |
|---|---|---|
| live | `private-live.png` | 21 tok/s, 4 of 4 slots, 14 % context |
| 4:33:16 PM (backfill, before the recorder) | `private-backfill-morning.png` | 3 tok/s, 2 of 4 slots, 1 % context |
| 8:03:16 PM (recorded, busy) | `private-recorded-busy.png` | 192 tok/s, 4 of 4 slots, 10 % context, Slot 0 Factory pipeline reading 762, wrote 255 |
| 8:13:56 PM (recorded, quiet) | `private-recorded-quiet.png` | 51 tok/s, 1 of 4 slots, 2 % context |
| range after 1 h | `private-range-hour.png` | last-hour table with Check passed |

Raw page text for each: `evidence/replay/private.json`. Script: `qa/vp-shoot.js` (real Chromium, logs in with the link file, drives the page like a user).

## 8. Live check on 4321 and fresh reviewer

Pending the restart in section 1. After it: GET `/api/viewport` on 4321 must return `api: 2`; a screenshot of `http://127.0.0.1:4321/#viewport` must show the populated scene; replay at three times; a reviewer who did not build it checks both and records a verdict here.

## 9. Not checked
Mac LaunchAgent (untested, no Mac login). No automated unit test for the recorder's join logic (checked by the overlap run instead). Slot numbers for backfill rows are placed, not recorded.
