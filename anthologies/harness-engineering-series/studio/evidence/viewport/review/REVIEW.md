# Independent review: Studio Viewport (private copy, :4391)

Reviewer did not build it. All live calls were GET only. Key contents were never printed. Measured 2026-12-08 about 18:44 to 18:50 CST (UTC 00:44 to 00:50 on 12-09) with Playwright and Chromium, 1440x900, while the test load ran.

Method note. My first pass (reused `rev.js`) got a frozen page. The cause is my test, not the product. I logged in, then did `goto('/#viewport')` on the same document. That only fires `hashchange`, and the app ended on `#runs` with a stale, unmounted Viewport DOM. All results below use a fresh tab opened directly on `/#viewport` after login, or a click on the tab. Both mount correctly (snap present, 61 fps). Minor defect: the same-document hash change right after login leaves a zombie Viewport DOM and does not stay on the Viewport tab.

## Criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Motion carries information | PASS | The page's live particle count was 25 to 43 while the headline rate was 125 to 189 tok/s. At 1 dot = 6 tokens that is about 21 to 31 dots/s with a 1.2 to 1.7 s life, so the counts agree. Dots exist only while a slot's phase is generating or prompt. Idle slots draw none. The code makes one capsule per task id with a non-idle slot. Waiting capsules are min(14, Factory pending + deferred), and the label says "1,049 waiting (14 shown)". Glass fill = (prompt, decoded)/65536 and matches the Context % shown: slot 0 is (2685+1486)/65536 = 6.4%, and the card said 6.4%. At 3 to 6% real fill the glass is nearly empty, which is honest but reads as barely changing. A 3 px minimum is drawn for any non-zero fill. |
| 2 | Real data only | PASS | See the table below. Every slot field matches raw `/slots` within one poll (about 0.5 s, up to 8 tokens). Nothing is made up. The "Local share" tile and the "Seen" counters are derived from real counters. |
| 3 | Lifecycle reads at a glance | PASS (with caveat) | Screenshot R-dark-1.png shows Callers, then Route, then Slots with a glass, then Landed, plus a one-line caption: "3 writing at 125 tokens a second in all, and 1,049 wait in line." Phase words (Idle, Reading prompt, Writing) sit on each slot. The "waiting" step is a grid of capsules under the Route card. The "prompt read" phase is short in practice (0.5 s) and is rarely visible as its own state. |
| 4 | Honesty | PASS | Running slots show "Studio bot (likely)" or "several callers active". The tooltip says the model server does not say who asked. "Judged by a frontier model: no source records this yet". "Factory files ... checked by script only". "Other replies ... caller not traced". The Landed table says "not traced" and "not judged". Source chips go red with the error when a source is down. Caveat: "(likely)" is a heuristic guess and the slot header still names a caller. It is labelled, but a reader may take it as fact. |
| 5 | Smooth | PASS | 10 s of requestAnimationFrame deltas, 600 frames: p50 16.7 ms, p95 16.7 ms, p99 16.8 ms, max 16.8 ms, 0 frames over 20 ms. The on-page counter read 61 fps. Headless Chromium is vsync-capped at 60 Hz, so this does not test a weak GPU. |
| 6 | Reduced motion | PASS | With `reducedMotion: reduce`, matchMedia is true and the particle count is 0. Tubes do not march and the wobble is off. Cards and the caption stay readable (R-reduced.png). The page is not pixel-static, because the numbers, Age and the timeline keep updating. That is correct. |
| 7 | Keyboard | PASS | Tab order: Skip to run, Runs, Viewport. Focus shows a 2 px solid outline (rgb 43,127,255). Enter on Viewport opens `#viewport` and the stream connects (snap present). Screenshot R-kbfocus.png. |
| 8 | Dark and light | PASS | `?theme=light` sets data-theme=light. Text, chips, glass and capsules are readable in both (R-dark-1.png, R-light.png). In light mode the "(14 shown)" label overlaps one capsule and the left edge of the Landed column looks tight. |
| 9 | Security | PASS | The habanero key was never found in any response body seen by the page (38 responses in the first pass, plus the second page), in page HTML, in `viewport.js`, `viewport.css`, `app.js`, `index.html`, `/api/viewport`, or in 12 s of the SSE stream payload. The comparison was done in code against the key file. Nothing was printed. |
| 10 | Better than old board? | PASS | See below. |

## Numbers on screen vs raw source (same moment, 2026-12-09 00:47:19 to 00:47:31Z)

Raw = habanero `/slots`, with prompt = n_prompt_tokens minus n_decoded. The raw value was fetched in parallel with the DOM read. The UI lags by one poll.

| Time (UTC) | Item | On screen | Raw source | Match |
|---|---|---|---|---|
| 00:47:19 | Slot 0 read / wrote | 2,685 / 1,486 | 4183-1498 = 2,685 / 1,498 | yes (12 tokens, one poll) |
| 00:47:19 | Slot 3 wrote | 668 | 680 | yes |
| 00:47:20 | Slot 1 busy, wrote | busy, 73 | busy, task 87504, 76 | yes |
| 00:47:23 | Slot 3 | idle | idle | yes |
| 00:47:27 | Slot 1 read / wrote / max | 1,711 / 488 / 600 | 2281-570 = 1,711 / 570 / 600 | yes (82 tokens behind, about 0.5 s) |
| 00:47:29 | Slot 3 read / max | 1,291 / 300 | 1325-34 = 1,291 / 300 | yes |
| 00:47:19 | Context % slot 0 | 6.4% | (2685+1498)/65536 = 6.4% | yes |
| 00:47:19 to :31 | Waiting (Factory queue) | 1,049 | 1,049 files in queue\pending | yes |
| 00:47:19 to :31 | Slots busy | 3 of 4 | 3 busy in `/slots` (also 3 in `requests_processing` at 00:44) | yes |
| 00:44:05 | Meter today requests | 138 named Studio requests (at about 00:48) | meter `/api` had by_caller studio 103 at 00:44:05 and rose with the load | consistent, not exact (different seconds) |
| 00:44:04 | Server prompt/gen "since restart" | 153,270 / 271,122 | `/metrics` prompt_tokens_total 154,981, tokens_predicted_total 272,622 | within one request, plausible lag |
| 00:44 | Writing speed tile | 128 tok/s | sum of three slot rates about 3x42 | yes |

Weak spot: slot 3 showed "0 tok/s" while it was writing its first 11 tokens (age 0 s). The rate has not settled yet, but it contradicts "Writing".

## Screenshots (C:\Users\awill\.kiro\crew\scratch\16b27743\review\shots)

- R-dark-1.png, R-dark-2.png (full page), R-light.png, R-light-full.png
- R-reduced.png, R-kbfocus.png, R-mobile.png (390 px wide, no sideways scroll, scrollWidth 390)
- old-board.png (the old board), simulateitnow-boarding.png
- compare2.json, out2.json (raw numbers), scripts run2.js, st4.js

## Old board and simulateitnow

The old board at :8189 shows "Home model: no model loaded", "Callers: no real calls today", "Relay idle, 0 calls" and "Factory quiet" while habanero was writing 125 to 189 tok/s on 3 slots. It has no token rate, no slots, no queue and no timeline. A red CHECK banner list takes the top third. The Viewport shows real slots, per-slot context, a queue, a landed table and a 2-minute timeline, and says what it cannot know. It beats the old board clearly on information and on token flow.

What it borrows from simulateitnow: a plain one-line caption in a pill, soft drop shadows under capsules, a legend with a unit ("1 dot = 6 tokens"), glass vessels and a calm palette. What it does not borrow: simulateitnow has a 3D scene with depth, a big clock and a count of "seated", and controls to change the scenario. The Viewport is a flat card layout with a canvas behind it. The motion is small next to the cards and the dots are thin lines on connecting tubes.

## Three biggest weaknesses

1. The glass is the main "context" visual, but real fill is 3 to 6% of 64k, so every vessel is nearly empty and nearly identical. It does not show change. Use a log scale, a zoom to the current max, or a second gauge in tokens.
2. The caller label "Studio bot (likely)" appears on running slots even though the model server cannot say who asked. It is hedged, but it is still a guess that may be read as fact. Slot 3 also showed 0 tok/s while writing.
3. Depth and delight are well short of simulateitnow: flat cards, a thin dotted flow, no sense of volume or of time passing. The "prompt read" step is brief and mostly invisible. After login, a hash change to `#viewport` in the same document leaves an unmounted zombie DOM on `#runs`.

## Not checked

simulateitnow other pages (paths, wave, cutin) were not opened. Rendering on a real GPU and on Safari or Firefox was not tested. The "Seen all time" and meter totals were compared only loosely.

VERDICT: BEATS OLD BOARD
VERDICT: ACCEPT

## Follow-up review (build 7cc3d41)

Measured 2026-12-09 about 00:54Z (18:54 CST), fresh browser, 1440x900, GET only. Raw: `C:\Users\awill\.kiro\crew\scratch\16b27743\review\outF.json`. Script: `C:\Users\awill\.kiro\crew\scratch\16b27743\review\f.js`. Screenshots in `C:\Users\awill\.kiro\crew\scratch\16b27743\review\shots`: F-dark-top.png, F-dark-full.png, F-light-full.png (the shots are viewport-sized, the text dump is full page).

| Item | Result | Evidence |
|---|---|---|
| 11a. Services up/down | PASS | The Viewport shows "13 of 50 checks up" with Relay down, Ollama up, Langfuse down, Open WebUI down and Jellyfin down. `board/status.json` (generated 00:54:18Z) has the same five services (relay false, ollama true, langfuse false, openwebui false, jellyfin false). The relay went down at 00:50:14Z during my review, and the Viewport followed the file. |
| 11b. Alerts | PASS, with a gap | Alerts are listed with level and age: "bad 36 h Langfuse is down...", "bad 4 min Relay is down...". They match the `alerts.active` entries (since 2026-12-07T12:58Z is about 36 h, relay since 00:50:14Z is about 4 min). The list is cut after 8 and says "and 10 more". The old board said "+15 more" as well. The user cannot see the rest of the alerts without opening status.json. |
| 11c. Factory stories | PASS | "M-MONO-016-s1 verify, fail, 11 d" and "entitlements-relational execute logic-10, pass, 6 d". Both match the `factory` array (since 2026-11-27 and 2026-12-03). |
| 11d. Factory queue | PASS | "1,049 in the Factory queue, 14 failed", with job names. The count matched the files in `queue\pending` (1,049). |
| 11e. Machines | PARTIAL | It shows only "Machines online: lemonpepper, Zo's Mac Studio". status.json also lists limesalt, chat, media, private, langfuse, board and williams-home as offline, and those are not shown. An offline machine does not appear as down. |
| 11f. Still missing from the old board | minor | GPU and loaded-model card of lemonpepper (old board: "GPU 7%, 3.5 of 16 GB"), Anthropic/Claude Code spend card (the Viewport has a "Paid today" line instead), the Ask box, and the "Just happened" pipeline log. None of these is needed for token flow. The Factory step/judge history is only in the Landed note. |
| W1 (glass nearly empty) | FIXED | The glasses now share one scale: the top label reads 8k and the legend says "top label = scale". At 4 to 7% real fill the glasses show a clear blue and green level and differ by slot (F-dark-top.png: slot 0 is about 3,513 + 822 tokens and is visibly higher than slot 2 at 2,685 + 274). The scale label was 8k in both screenshots. A true 64k scale would no longer show the 64k reference the brief asked for. The scale is stated, but it changes (8k/16k/32k/64k) so one slot can look "full" at 8k on one frame and half full on another when the scale steps. |
| W2a ("0 tok/s" while writing) | FIXED | Speed states seen over 9 s: `idle:n/a`, `generating:N tok/s`, `generating:starting`. No "0 tok/s" while generating. |
| W2b ("Studio bot (likely)") | NOT FIXED | Running slots still say "Studio bot (likely)" with a tooltip. All three busy slots showed it while Factory was "quiet" and 1,049 jobs sat in its queue. It is labelled, and it matched the landed rows ("Studio bot, reply to studio (meter)") that the meter attributes. It is still a guess shown as a name. |
| Hash bug | FIXED | `login` and then `goto('/#viewport')` in the same tab ends on `#viewport` with the stream connected (snap present, 61 fps). No zombie DOM. |
| Regression: frames | PASS | 5 s: p50 16.7, p95 16.8, max 16.8 ms. |
| Regression: reduced motion | PASS | 0 particles with `prefers-reduced-motion: reduce`. |
| Regression: security | PASS | Habanero key not in any response or in the page source (checked in code). |
| Light and dark | PASS | Both readable (F-dark-top.png, F-light-full.png). The "(14 shown)" label still touches one capsule in light mode. |

### Does it replace the old board?

Yes for what matters at home: service health, alerts, Factory stories, queue and the whole token flow are on one page, and all of it matches status.json. Not yet for machines that are down, and the alert list is cut at 8.

### Against the old board and simulateitnow

It beats the old board. The old board showed "no model loaded" and "0 calls" while habanero was busy. The Viewport shows real slots, per-slot fill, a queue and landed requests, and also carries the old board's health content. For style, it has a one-line caption, soft shadows, glass vessels and a unit legend. It still has no real depth or 3D scene, no scenario controls and no big clock like simulateitnow. It is a polished card layout with a flow canvas, not an immersive simulation. The health block sits below the fold under the landed table, so a down relay (which happened during this review) is not visible without scrolling.

### Remaining weaknesses

1. "Studio bot (likely)" is still a guess shown as a name.
2. A down service or alert is below the fold. Offline machines and the alerts beyond 8 are not shown.
3. The look is flat next to simulateitnow. The glass scale steps between 8k and 64k, which can mislead when it changes.

Not checked: the per-frame accuracy of the scale step when a slot crosses 8k, and Firefox or Safari.

VERDICT: BEATS OLD BOARD
VERDICT: ACCEPT
