# Viewport: evidence

The Viewport is a tab inside Studio (rail button "Viewport", route `#viewport`). It shows the token lifecycle on habanero live, and it carries what the old board showed that still matters. Everything is in one place: the live Studio on 127.0.0.1:4321. Nobody needs to open 8099, a private port or the old board.

Branch `viewport/studio-viewport`. Commits f0a9454, 8528171, 7cc3d41 and the final one that adds this file. Also fast-forwarded onto `mac-studio-split`, the branch the live Studio runs from. See "How to turn it on".

## 1. The old board: what it meant, where it fell short

Screenshot: `evidence/viewport/old-board.png` (served read-only from `F:\Programming\williams-home-library\board` on a private port, 2026-12-08 18:17 CST).

| | Old board (`board/index.html`, `board.js`) | Viewport |
|---|---|---|
| Intent | A map of the house: callers, relay, home model, Anthropic, Factory. White dots are requests going out; coloured dots are tokens coming back (README, "What the page shows"). | The same intent: caller, route, model, landing, with dots for tokens. |
| Model | "Home model: no model loaded", "0 made" while habanero was writing about 200 tok/s on 4 slots. It read the old Ollama box on lemonpepper, not habanero. | Reads habanero's llama.cpp `/slots`, `/metrics`, `/props` through Studio's server. |
| Slots, context | None. | 4 slots, each with a context glass (blue prompt, green written, dashed write limit) and live tok/s. |
| Dot meaning | Spawn rate is `min(3, 0.4 + calls/6)` dots a second (`index.html`, `/* particles */`). It shows that calls exist, not how many tokens. | 1 dot = 6 written tokens, or 150 prompt tokens, at the measured rate. |
| Queue | None. | Waiting capsules = Factory queue plus the model's deferred requests (up to 14 drawn, the rest as a number). |
| Landing | Tokens "stack as blocks on pallets". No file, chat or branch. | Each finished request is a row: caller, read, wrote, seconds, first token, tok/s, where it landed, whether it was judged. |
| Health | Alert banners took the top third of the screen. | A red chip at the top names what is down. Full services, alerts, Factory stories and machines sit at the bottom. |
| Data sources | Collector `status.json`, `floor.json`, Langfuse. Langfuse was down, so the board "stops counting". | habanero, meter, Factory pipeline files, `board/status.json`, Studio's own log, Claude Code transcripts. Each source has a chip that turns red with the error. |

The old board got the intent right: a live map where things visibly move through the house. Its execution fell short in three ways. It read the wrong model server. Its motion was decoration rather than measurement. It had no slots, context, queue or landing, which is the lifecycle the user asked for.

## 2. Research (accessed 2026-12-08)

| Source | Date | What I took |
|---|---|---|
| [llama.cpp server README, GET /slots](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) | master, read 2026-12-08 | Per-slot state (`is_processing`, `n_decoded`, `n_ctx`) is the only live per-request source on llama.cpp. |
| [spark-scope PR #42, llama.cpp adapter](https://github.com/juliankang4/spark-scope/pull/42) | 2026-10 | The generated-token counter only moves when a request ends, so live speed must come from `/slots`. llama.cpp has no TTFT histogram and no KV-usage gauge. That is why the Viewport measures speed and first token itself. |
| [vLLM metrics design](https://docs.vllm.ai/en/v0.28.0/design/metrics/) | v0.28.0, 2026-08 | The standard serving signals: running and waiting requests, KV-cache use, TTFT, inter-token latency, prompt and generation tokens. The Viewport shows the ones llama.cpp can supply. |
| [Grafana vLLM Serving Overview dashboard](https://grafana.com/grafana/dashboards/25620-vllm-serving-overview-tested-gpu-free/) | read 2026-12-08 | The panel set: TTFT, ITL, throughput, queue depth, KV use, broken out so one busy tenant is not averaged away. That is the reason for per-slot cards rather than one average. |
| [Grafana Flow panel](https://grafana.com/grafana/plugins/andrewbmchugh-flow-panel/) and [Graphviz panel](https://grafana.com/grafana/plugins/grafana-graphviz-panel/) | 2025-12 / 2026-08 | A diagram whose edge widths and colours follow live values. Here, the tubes march at the measured rate. |
| [Grafana Sankey panel](https://grafana.com/grafana/plugins/netsage-sankey-panel/) | 2025-06 | Source-to-destination flow. Here: caller, route, slot, landed. |
| [OpenRouter Activity](https://openrouter.ai/blog/announcements/activity-dashboard/) | 2026-08 | Per-request drill-down under the aggregate. That is the "Landed" table under the scene. |
| [Langfuse token and cost tracking](https://langfuse.com/docs/observability/features/token-and-cost-tracking) | read 2026-12-08 | Local vs paid as one share figure, per caller. |
| [simulateitnow.com](https://simulateitnow.com/): `/sim/boarding`, `/sim/paths`, `/sim/wave` | read 2026-12-08 | Screenshots: `evidence/viewport/sim-*.png`. I took four things. One plain sentence that says what is happening ("16 people standing still behind two people"). Soft drop shadows and a raised ground plane for depth. Agents as rounded capsules. Big numbers in one corner card. |

Content was rephrased for compliance with licensing restrictions.

Concept: one scene, left to right. Callers, then route and waiting room, then four slot bays with a context glass each, then the landing bins. One capsule is one real request (a slot task id). Prompt dots run into a slot at the measured prompt rate, and written-token dots run out at its measured tok/s. A finished request flies as a capsule to its bin, and the bin glows. A one-line caption says what is happening in plain words. Under the scene are a 2-minute timeline, totals, the landed table, the queue, and the house health block.

```
Callers          Route + waiting       habanero (4 slots)                    Landed
[Studio bots] ─┐                     ┌─[glass] Slot 0 Writing 53 tok/s ─┐   [Factory files]
[Factory]     ─┼─> [Relay/OpenCode] ─┼─[glass] Slot 1 Reading prompt   ─┼─> [Studio threads]
[Direct]      ─┘   ▬ ▬ ▬ ▬ ▬ (queue) ├─[glass] Slot 2 Writing          ─┤   [Other replies]
                                     └─[glass] Slot 3 Idle             ─┘   [Judged: no source]
            "3 writing at 128 tokens a second in all, and 1,049 wait in line."
```

## 3. Where the data comes from (real only)

| On screen | Source | How |
|---|---|---|
| Slots, phase, read, wrote, context, tok/s | habanero `/slots` every 0.5 s | Proxied by Studio's server. The key is read from `%USERPROFILE%\.studio\secrets\habanero-api-key` server-side and never sent to the browser. |
| Server totals, waiting at the model | habanero `/metrics` every 5 s | `llamacpp:tokens_predicted_total`, `requests_deferred` |
| Model, slots, 64k | habanero `/props` | `total_slots`, `n_ctx` |
| Named callers today | meter `127.0.0.1:8099/api` (built by the chat-49 task) | Server-side only. Nothing in the page links to 8099. |
| Factory queue, running jobs, landed files, checks | `Factory\pipelines\queue\*`, `runs\usage.jsonl` (chat-50 task) | File counts and usage rows |
| Services, alerts, stories, machines | `board\status.json` (old board's collector) | Read every 5 s |
| Studio rounds | Studio `data\ollama-log.jsonl` | Matched to landed requests |
| Paid today | `~\.claude\projects\**\*.jsonl` (today, input + output) | Claude Code on this PC |
| Seen today / all time | `data\viewport-ledger.jsonl` | Every request the Viewport saw finish. Kept on disk. |

A finished request is matched to the caller's own record (same prompt count, written count within one poll, end within 20 s). When it matches, the caller's exact count replaces the polled count. A running request shows "(likely)" plus a tooltip, because llama.cpp does not say who sent it. "Judged by a frontier model" says "no source records this yet", because no source records it.

## 4. Number-vs-source checks (live, with real requests on habanero)

Script: `evidence/viewport/check.js`. It reads each source directly, not through Studio. Load: `evidence/viewport/load.js`, 3 to 4 streaming requests at a time through the meter with the Studio key, plus Factory pipeline jobs. Raw output: `evidence/viewport/check-run1.json`, `check-run2.json`, `check-run3.json`.

Final run 2026-12-09T00:57:57Z (18:57 CST):

| What | Viewport | Source | Result |
|---|---|---|---|
| slots busy | 3 | 3 (/slots) | match |
| slot 0 written | 483 | 485 (/slots n_decoded) | match (one poll) |
| slot 0 prompt | 3513 | 3513 (/slots) | match |
| slot 1 written | 542 | 544 (/slots n_decoded) | match |
| slot 1 prompt | 3513 | 3513 (/slots) | match |
| slot 3 written | 447 | 449 (/slots n_decoded) | match |
| slot 3 prompt | 2685 | 2685 (/slots) | match |
| context size | 65536 | 65536 (/props n_ctx) | match |
| writing speed, 10 s mean | 124.6 tok/s | 131.3 tok/s (own /slots poll, 250 ms) | match (5 %) |
| server generated total | 398,622 | 399,822 (/metrics) | match (read up to 5 s apart) |
| waiting at the model | 0 | 0 (/metrics) | match |
| Factory queue | 1,049 | 1,049 (files in queue/pending) | match |
| landed requests: tokens written | 26 of 27 exact | each test request's own reply usage | match (one row was not yet matched to the meter) |
| meter: studio requests today | 256 | 258 (meter /api) | match (read every 5 s) |

The first run found two real faults, and both were fixed before the final run.

1. The prompt count was wrong once writing began. On this llama.cpp build, `n_prompt_tokens` grows with written tokens, so the prompt is `processed + cache`. It now matches the Factory's own rows.
2. The last half second of written tokens was lost. The written count now takes the caller's own count when it matches. The final run had 28 of 28, then 26 of 27, exact.

## 5. Screenshots from the live run (inside Studio, real traffic)

All are in `evidence/viewport/`:

| File | Shows |
|---|---|
| `live-dark-1.png`, `live-dark-2.png`, `live-dark-3.png` | The whole Viewport tab inside Studio, 1 s apart, 3 to 4 slots writing, the queue, and the red health chip at the top |
| `live-stage.png` | The scene alone: callers, route, waiting capsules, slot glasses, token dots, landing bins, caption |
| `live-dark-bottom.png` | The landed table, queue, services (13 or 14 of 50 up), alerts, Factory stories and machines |
| `live-light.png` | Light theme |
| `live-reduced-1.png`, `live-reduced-2.png` | prefers-reduced-motion: no dots, still readable |
| `live-keyboard.png` | Opened with Tab, Tab, Tab, Enter |
| `old-board.png`, `sim-boarding-b.png`, `sim-paths-b.png`, `sim-wave-b.png` | The comparison baselines |
| `review/R-*.png`, `review/F-*.png` | The reviewer's own screenshots |

![Viewport inside Studio](evidence/viewport/live-dark-2.png)

## 6. Like a user: checks

From `evidence/viewport/ui-checks.json` (Playwright, Chromium, 1600x1000):

| Check | Result |
|---|---|
| Frame time over 300 frames | median 16.7 ms, p95 16.7 ms, worst 16.8 ms, 0 over 20 ms (60 fps) |
| Page errors (dark, light) | none |
| Reduced motion | 0 particles. Tubes do not march, the liquid does not wobble, capsules jump instead of flying. |
| Keyboard | Tab: "Skip to run", "Runs", "Viewport". Enter opens `#viewport`. Solid focus ring. A live region reads "3 of 4 slots busy, 187 tokens per second written." |
| 760 px wide | no sideways scroll |
| Hidden tab | the animation loop stops while the tab is hidden |

## 7. Independent reviewer

Brief: `C:\Users\awill\.kiro\crew\scratch\16b27743\REVIEW-BRIEF.md`. The reviewer was a fresh helper that did not build it. Its full report is in `evidence/viewport/review/REVIEW.md`.

| Pass | Build | Verdict |
|---|---|---|
| First | f0a9454 | 10 of 10 criteria PASS (motion carries information, real data, lifecycle at a glance, honesty, smooth, reduced motion, keyboard, dark/light, key never in the browser, side by side). `VERDICT: BEATS OLD BOARD`, `VERDICT: ACCEPT`. |
| Follow-up | 7cc3d41 | Old board no longer needed: PASS for services, alerts, stories and queue (all matched `status.json`). Two gaps: offline machines were not listed, and alerts were cut at 8. Glass-scale and "0 tok/s" fixes confirmed. Hash bug fixed. No regressions. `VERDICT: BEATS OLD BOARD`, `VERDICT: ACCEPT`. |

After the follow-up I fixed what it raised:

- Offline machines are listed, with when each was last seen.
- "Show all" opens the full alert list.
- A red chip at the top names every down service and counts the bad alerts, so a down relay shows without scrolling. Clicking it scrolls to the health block.

The reviewer's style note stands: it borrows simulateitnow's caption, shadows, capsules and calm colours, but it is a card layout over a flow canvas, not a 3D scene.

## 8. How to turn it on

The code is already on `mac-studio-split` in `F:\Programming\alonzo-anthologies`. That was a fast-forward from 008df20. The uncommitted edits in that working copy (`_KNOWLEDGE/*`, `studio/scripts/opencode-config.js`, `studio/settings.json`) were not touched.

One step, in the window where Studio runs:

1. Press Ctrl+C, then run `.\start.ps1` again, then click **Viewport** in Studio's left rail.

Checked against the live settings: the live `settings.json` now points `habaneroUrl` at the meter (`:8081`). The Viewport reads llama-server on `:8080` of the same host, so it works with that. I tested it by running the branch with a copy of the live `settings.json` on a private port at 19:03 CST: habanero up, 4 slots, 205 tok/s, all 7 sources ok.

OpenCode (4400) and Cognee (4477) keep running. start.ps1 leaves a running service alone. Until Studio restarts, its page may already load the new tab, but the tab shows no data. The new server routes `/api/viewport` and `/api/viewport/stream` only exist after the restart.

Undo: `git -C F:\Programming\alonzo-anthologies reset --keep 008df20` and restart Studio. `--keep` keeps the uncommitted edits.

## 9. Not done or not checked

- Who sent a running request is a labelled guess ("likely") until it lands. llama.cpp does not report it. To make it exact, point every caller at the meter (port 8081); USAGE-EVIDENCE.md has the relay change for that.
- "Judged by a frontier model" has no source yet, so it says so.
- The Factory relay was down during the run (status.json, 00:50Z), so Factory jobs were few. Most of the live traffic was the test load.
- Not tested: Firefox, Safari, a real GPU at 120 Hz, a slot crossing the 8k glass scale mid-request.
- Research was shorter than the brief asked, because time went to the build and the user's mid-task change of direction.
