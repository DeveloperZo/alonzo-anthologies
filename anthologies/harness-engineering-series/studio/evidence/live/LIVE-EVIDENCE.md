# Viewport on real data, in Studio: claims for the verification committee

Work item it_2dc2f288. Branch `mac-studio-split`. Everything here was read on the live Studio at 127.0.0.1:4321, in a browser signed in with the saved cookie only (no login link opened in that browser). Each line is a claim, not a verdict. Paths are relative to `studio\`.

## Claims

| # | Claim | Evidence |
|---|---|---|
| L1 | `/` opens Studio on the Viewport tab. The tab is the approved view (`public/poc/layers.html`) inside Studio's frame. `/studio` answers 302 to `/`. The POC selector page is gone. | `evidence/live/live-check.json`: `landing` = `/#viewport`, view `viewport`, iframe true, no login page; `studio_redirect` 302 to `/`. `public/poc/index.html` deleted in 95ff6e7. |
| L2 | Live is the default. A Live/Simulated control sits in the header, and Barely/Moderate/All firing and the speeds show only in Simulated. | `live-check.json`: badge LIVE at load; after a click on Simulated and All firing the badge reads SIMULATED; after a click on Live it reads LIVE again. Screenshot `simulated-firing.png`. |
| L3 | One endpoint, `GET /api/viewport/live`, returns what the view draws: devices x apps, frontier providers, home (tokens, requests, tok/s, 4 slots, queue), results (totals, by app, by provider, items by kind, chats), a 1-s history, and the completions since the last poll. | `viewport.js` `live()`; sample values in section 2. |
| L4 | The numbers on screen equal the API, and the API equals the raw sources. | Section 2 table, from `live-check.json` (one moment, read together). |
| L5 | Sources with no data are shown dim and labelled "no data yet", with a reason on hover. None is invented. Cursor: no token counts in its local files. OpenAI: no client logs and no key. Kiro: credits per turn, no tokens. limesalt is offline and cinnamonsugar is not on the tailnet (from `tailscale status`). | `live-check.json` `chips` and `provs`; `live()` `frontier_reasons`. |
| L6 | Request orbs start from real completions: Studio's own `/slots` poll, attributed by the meter key once the meter matches, and by Claude Code transcripts. | `live()` `events`; `takeEvents` in `layers.html`. Unverified on screen: the check script sampled the orb count after the reply ended and missed the short orb (4.9 s request). |
| L7 | Day history: a strip under the headline shows tokens per minute for the day (home amber, frontier jade), brass ticks where items were done, and shading for "meter log only" and "not recorded". Drag or click to see that moment. Play runs at 1x/10x/60x/600x, Live returns to now, and a day picker covers past days. | `history-1840.png`, `history-2030.png`, `history-2200.png`, `history-playing.png`; `history-check.json` |
| L8 | At the cursor, the totals on screen equal the history records summed from midnight to that time. | `history-check.json`, 3 cursors (6:39 PM, 8:30 PM, 10:00 PM): home, frontier, total, requests and items all equal. Exact (unrounded) at 10:00 PM: API home 6,275,428 = records 6,275,428; requests 1,710 = 1,710; Claude 629,149 = 629,149; items 1,296 = 1,296. |
| L9 | Play at 600x moves the cursor 1,800 s in 3 s, and Live returns to now. | `history-check.json` `play600.moved_s` = 1800; `after_live.clock` = "Live". |
| L10 | Clicking Work done (or the Factory chip) opens a drawer. It shows Factory's state, its last job time, the queue, and the start command (shown, not run). It lists jobs newest first, filtered by kind, and opens a job's output Markdown read-only. | `drawer-list.png`, `drawer-output.png`, `drawer-check.json`: STOPPED, last job 10:44 PM, queue 0/0/1351/34, STOP file present; review job for commit 95ff6e7 opened, 11k in / 1.5k out, check passed. |
| L11 | The output route reads only `Factory/pipelines/out/<kind>/<id>.md` and needs the Studio key. | Live probes: id `..\..\runs\pid` gives 400, kind `..` gives 400, id `a/b` gives 400, an unknown id gives 404, and no key gives 401. Code: `factoryOutput()` (kind must be in a fixed list, id letters/digits/- only, and the resolved file's folder must equal `out\<kind>`). |
| L12 | A bot named habanero runs only on habaneropowder through the meter on 8081 (key `studio`). It never falls back to Ollama or a frontier model, and it uses no memory service. It is listed under Bots, and `@habanero <message>` in the main chat routes to it. | Section 3. |
| L13 | The other tabs still work and the console is clean. | `live-check.json` `tabs`: runs, bots, schedule, artifacts, repos and settings each open; `habanero_in_bots` true; `console` empty. `history-check.json` and `drawer-check.json` `console` empty. |
| L14 | `--watch` reloads Studio by itself and the user stays signed in. | Unchanged from K1 and C2 (committee: TRUE). Studio restarted by itself on each server edit during this work, and the signed-in checks above ran on the restarted server. |

## 2. Screen vs API vs raw (live-check.json, 22:39 CST)

| What | Screen | API | Raw source | Raw value |
|---|---|---|---|---|
| Home tokens today | 6.63M | 6.63M | habanero `/metrics` (prompt + cached + written, since llama-server started at 18:10:11) + recorded requests before then | 6,629,827 |
| Frontier (Claude) | 629k | 629k | `~/.claude/projects/**/*.jsonl`, usage per message id | 629,149 |
| Total | 7.26M | 7.26M | the two above | 7,258,976 |
| Home requests | 1730 | 1730 | habanero recorder `/h/requests` (deduplicated) | 1,730 |
| Items done | 1313 | 1313 | Factory `runs/usage.jsonl`, check true, today | 1,313 |
| Chats | 4 | 4 | Studio `data/runs.jsonl` finished + Claude Code prompts | (sum of the two logs) |

Home tokens come from habanero's own counters, so they include traffic no record names. `home.by_app` splits them into Factory, Studio and unattributed. Unattributed is the counter total minus the attributed records, and its reason is in the response.

## 3. habanero bot (habanero-bot-check.json)

- `bots/habanero.json`: engine opencode, `"provider": "habanero"`, model habaneropowder. Tools: read_file and list_dir only, no wider permissions. The security floor is unchanged.
- `engines/opencode.js`: a bot with `provider` is pinned to that provider and model. A habanero-pinned bot refuses to run unless OpenCode's habanero provider URL equals Studio's `habaneroUrl` (8081). It gets no Cognee or remember tools.
- `server.js`: a pinned bot skips Cognee recall and the reply-chip call. Both of those use Ollama on lemonpepper. The first test showed the chip call going to Ollama, and it was removed.
- OpenCode was restarted through the StudioServer task so that it read Studio's current settings. Its habanero provider is now `http://100.99.221.23:8081/v1` (it was 8080 before). This depends on the conductor's uncommitted edits to `settings.json` and `scripts/opencode-config.js`.
- One message, 22:36 CST: reply received, no errors.

| Source | Requests | Read | Written |
|---|---|---|---|
| Meter, caller `studio` (change in stats) | 1 | 17,209 | 122 |
| Meter row | 1 | 17,209 | 122 |
| habanero recorder | 1 | 17,209 | 122 |
| Studio's log (OpenCode step tokens) | 1 round | 17,208 | 122 |

## 4. Remaining steps from FIXES-2026-12-08.md that the live view depends on

- Recorder fault surfaced: the view lists any source that is not ok in a red line under the headline (`sources.history`, habanero, claude, kiro, tailscale). Not checked with a real recorder outage.
- Per-slot speed: `home.slots[].tok_s` is each slot's own figure.
- One day total: `results.home` (section 2).
- Stale PC copy rename and the manual probe call are still not applied.

## Not checked

The orb on screen during a real completion (missed by the script's timing). A recorder outage with the view open. Past days in the day picker: only today has history. Factory was stopped by the conductor and not started, so no live check ran while Factory was working; the 6:39, 8:30 and 10:00 PM replays show Factory traffic from history.
