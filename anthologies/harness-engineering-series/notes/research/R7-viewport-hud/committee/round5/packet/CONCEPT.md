# Viewport concept v1: where tokens go, and what they buy

Status: design concept only. No Studio code touched, nothing pushed, live services read with GET only. Frames are rendered from real records on 2026-12-08 by `evidence/gen_frames.py` and checked by `evidence/verify_gate.py` (result in `evidence/gate-result.json`). Research and sources: `research.md`.

## 1. The user's spec, kept as the test
- "A coherent clear visual representation that feels enjoyable to look at."
- Topology and throughput of tokens across limesalt, lemonpepper, habaneropowder, and later cinnamonsugar.
- Studio is a consumer, not a lane. Ports and proxies are not categories.
- Callers use two kinds of route: the relay to habanero, or a named frontier model. Requests come from limesalt, lemonpepper or others.
- Track value per token: tokens spent and items done.
- "Minimalist approach and earn complexity as needed."

## 2. What is on screen (and nothing else)
![busy](frames/F1-busy.png)

The spine is **origin machine -> consumer -> route -> items done**.

| Element | Answers the user's question | Real source |
|---|---|---|
| One headline: "842 items done since 18:20, 187 per million home tokens." | What did my tokens buy? | items (section 4) / metered home tokens since the meter started counting (18:20) |
| Origin panels: lemonpepper, limesalt, and cinnamonsugar once it exists. A green dot means online. A grey dot and dashed border mean offline, with the time it went offline. No token total in the header, because it would add unlike units (home vs frontier). | Where do requests come from? | `tailscale status`; `board/status.json` `svc:laptop` alert |
| Consumer chips inside their machine (Factory, Studio, Claude Code), each with tokens today | Who is asking? | meter `by_caller_today`; `~/.claude/projects` |
| Ribbons from chip to route. Width = 54 px x sqrt(tokens / 2.5 M), at least 5 px, one scale for every frame. Dots = that consumer's live tok/s (one dot per 22 tok/s, 1 to 16). Hue = route kind. | Where does the flow go, how much, how fast? | same records |
| Home route card: habaneropowder, "relay to habanero", live tok/s, tokens spent, items done, and **items per million tokens** as the big number | Value per token at home | as above |
| One card per frontier model found in the logs: tokens spent, items "not measured yet" | Frontier spend, and what's missing | Claude Code transcripts |
| One footer line: as-of time, what an item is, what a token is, the ribbon scale | What do the numbers mean? | static |

Nothing else is on screen: no slots, no context fill, no health, no tables, no request list, no trend line (see section 7).

**Hue rule.** Blue is the home route and orange is the frontier routes, with one shade per model. Hue only marks category. Width and numbers carry magnitude. (Healey on preattentive hue and size; a Cities: Skylines complaint about colour scales that mix two meanings. See research.md A and C.)

**Why lemonpepper holds Factory and Studio.** The meter listens on `127.0.0.1:8099` only and the relay on `127.0.0.1:4000` only (`Get-NetTCPConnection`, 2026-12-08), so every metered caller runs on lemonpepper. Claude Code sits in lemonpepper because its transcripts are read from this PC's `~/.claude`. The meter also reports a "direct (unattributed)" figure. It is a residual (server counters minus booked requests) and it went down between reads (C2 round 2 and 3: 103,447 at 20:56, 92,342 at 21:06), so it is not a caller and is not drawn or counted.

**Why the route is "relay to habanero".** The LiteLLM relay (`litellm.exe --config F:\Programming\williams-home-library\Factory\relay\config.yaml --host 127.0.0.1 --port 4000`, PID 94064) owns all 4 established connections from lemonpepper to 100.99.221.23:8081, which is habanero (tailscale name `zos-mac-studio`). Its config maps `habanero-worker` to `openai/habaneropowder` at `http://100.99.221.23:8081/v1`. So the path is consumer -> relay -> habanero, and the model name comes from the relay config, not from the user's brief. The same relay can also route to Anthropic models (`claude-opus`, `claude-sonnet`, `claude-haiku`, `claude-fable`), but `board/status.json` `spend.today.paid_out` is 0, so no frontier card is drawn for the relay today. The local Ollama copy `habaneropowder:latest` is installed but not loaded. (Round 2 of this concept wrongly said the relay was not the path; round 3's adversary found the PID, and this is fixed.)

**Frontier routes come from the logs.** Today only `claude-opus-5-5` appears, in 7 Claude Code messages with usage (de-duplicated by message id; an 8th record is a zero-usage `<synthetic>` entry). A new model name in the logs adds a card. Cards stack in the right column under the home card at 170 px each. With more than 2 frontier models, the smallest by tokens merge into one "other frontier models" card, so the column never overflows. Kiro and the relay's Anthropic routes have no usage today, so they get no card. The card says "frontier model". No record says which subscription paid.

## 3. Information model (grows by adding rows)
```
origin(machine)  0..n : lemonpepper, limesalt, cinnamonsugar (when it first sends a counted request)
consumer         1..n : belongs to one origin, or to "origin not known"
route            1..n : kind = home (habaneropowder on habanero) | frontier (model name)
flow(consumer,route)  : tokens_today, tok_per_s_5min
outcome(route)        : items_done_today (section 4)
```
A fourth machine is one more origin panel in the left column. F4 shows this; it is illustrative, since the machine does not exist yet. Routes and cards do not move.

Which machines are origins: the user's own machines that can send requests. Tailnet nodes that are services (`board`, `chat`, `langfuse`, `media`, `private`, `williams-home`) are not origins. `Zo's Mac Studio` is habanero, the route's host, not an origin. A new machine appears when its first counted request arrives. That needs a reporter on it (section 8).

## 4. Items done: definitions and their tri-validation
| # | Definition | Source | Status |
|---|---|---|---|
| D1 | A Factory job whose own check passed (`check == true`, finished by the as-of time) | `F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl` | measured |
| D2 | A Studio run that completed | Studio thread store (not found under `~/.studio`; Studio code not read in this task) | not measured yet |
| D3 | A Kiro Crew work item accepted | the work ledger, hidden from worker sandboxes by design | not measured yet |
| D4 | A Claude Code task | transcripts hold messages, not tasks; no real signal found | not measured yet |

**D1, contradiction.** Assume jobs are counted twice. Every id in the file is unique (`verify_gate.py`, check "factory ids unique"). A retry under a new id would count twice, and we cannot detect that. Items are counted from `usage.jsonl` alone, not joined to the meter, so the two files cannot double-count each other.
**D1, contrapositive.** If a pass means real work got done, a pass must mean more than "it ran". It does not. Failures are `no diff hunk`, `python syntax` or `no code block`, so the check is mechanical, and `summarize` and `review` jobs never fail. An item means "a small job produced a well-formed result", not "a change landed". The footer says "a Factory job whose check passed" for this reason.
**D1, cases.** The file has five kinds: summarize, lintfix, testgen, docs, review. All five count as one item each, with no weights (see Earned later).
**D1, what it misses.** Factory work outside this file is not counted (`pipelines/runs/run1/usage.jsonl` is older and separate). Studio, Kiro and Claude Code work is not counted either (D2 to D4).
**D1, ratio bias.** The denominator is all metered home tokens since 18:20. That includes Studio (822,534, no items yet) and 501,364 Factory tokens (13.6%) that belong to no job in `usage.jsonl` (941 meter requests vs 858 jobs: retries or calls outside the job file). Only Factory jobs make items. So 187 is a lower bound until D2 exists and the Factory gap is explained. The window is stated on screen: "since 18:20". The first job finished at 19:23, so no item is missing from the window.
**D2 to D4.** No readable record, so each is marked "not measured yet". D2 is measured once Studio writes a completed-run record the Viewport may read. D3 needs an exported list of accepted items. D4 needs a signal that is a task, not a message, for example a merged commit tied to a session.

Value = items done / (tokens in millions). It is drawn only when both exist. With no items, the card says "no items yet". A frontier card has no value line at all.

## 5. States
| Frame | As of | Real | Not real |
|---|---|---|---|
| F1 busy ![](frames/F1-busy.png) | 20:56, live meter snapshot `evidence/meter-snapshot.json` | home 4,511,901 tokens since 18:20 (Factory 3,689,367, Studio 822,534); 842 items; value 187; 221 tok/s (output of the last 14 finished requests over 92 s); Claude 40,891 new tokens (588,258 cache reads not counted); limesalt offline since 14:27 | none |
| F2 quiet ![](frames/F2-quiet.png) | 16:45, history file | 59,172 tokens, Studio only; 0 items; no motion; limesalt offline | none |
| F3 limesalt online ![](frames/F3-limesalt-online.png) | 20:56 data | all numbers as F1 | limesalt drawn online. It was online for parts of today, but nothing reports its requests. Marked ILLUSTRATIVE in the panel and the footer |
| F4 cinnamonsugar ![](frames/F4-cinnamonsugar.png) | 20:56 data | all numbers as F1 | the machine does not exist. Marked ILLUSTRATIVE |

Why the frames use two sources: the history file is the only record with per-request times, so past frames (F2) use it. It stopped writing at 20:23 and holds only 45 Studio rows (backfilled from logs before 16:40). The live meter counted 275 Studio requests after 18:20. So "now" frames read the live meter. The production build should do the same.

## 6. Motion spec (live build; frames are stills)
- Dots move along their ribbon at a fixed speed. Dot count = clamp(round(rate / 22), 1, 16) for each consumer, from that consumer's generated tokens in the last 5 minutes. No live rate means no dots, and the ribbon stays at its day width.
- Ribbon width eases to a new value over 600 ms. Numbers count up over 400 ms. Nothing else animates.
- A flow that starts (rate goes from 0 to above 0) gives one 800 ms pulse on its route card border. That pulse is the only attention call (Weiser and Brown: the periphery informs, and the centre is for change).
- An offline machine dims and has no motion. With reduced motion turned on, dots stop and numbers still update.

## 7. Earned later (none is on screen now; each needs its trigger)
| Item | Trigger that earns it | Idea from |
|---|---|---|
| Trend over the day (hourly value) | A recorder that logs every metered request with its time. Today the history file stops at 20:23 and misses Studio meter rows, so an hourly value would compare unlike windows | Factorio time scales |
| Slots view (4 slots) | A request waits more than 10 s for a slot, or busy time stays above 95% for 10 min | Vizceral levels of detail; ONI one overlay per question |
| Context fill | A request fails or is cut short for context length | same |
| Health marks | A route is down and the headline would be wrong. Then one mark goes on that route only | Kiali health colour |
| Time scrubber / replay | The user asks "what happened at 4 pm" twice | Kiali replay |
| Error glyphs | Failed jobs above 5% in an hour | Kiali diamonds |
| Theoretical maximum | Value falls for 3 hours and the user asks why | DSP BetterStats |
| Per-kind item weights | The Factory kinds differ in worth enough to change a decision | D1 cases |
| Cache-read tokens | Frontier spend must be priced | footer says they are excluded |
| Isometric depth, characters | The user wants more play once the data is right | simulateitnow reference |
| Hover detail | The user asks for a number that is not on screen | Grafana node graph |

## 8. Known gaps and risks
- No reporter runs on limesalt, so its requests are invisible. Its panel shows presence (online or offline), not flow.
- The user's question "which route gives more per token" cannot be answered yet. The frontier route has no item signal (D4).
- Token units differ by route. Home is prompt plus output as the server meters them, and each re-sent prompt counts. Frontier is input plus cache writes plus output, with cache reads (588,258 today) left out. The headline and the panel headers therefore avoid a home-versus-frontier share. That share depends on how cache reads are counted: 99% without them, 88% with them (4,511,901 home tokens against 40,891 or 629,149 frontier tokens).
- The meter's "today" for Studio may not include the 59,172 backfilled tokens from before 16:40 (its counting started at 18:20). If so, Studio is short by about 7%.
- The live rate is the output of the meter's last finished requests divided by the time they span (92 s in F1), leaving out the first request, which only marks the start. Output is booked when a request ends, so the rate counts finished work. With 4 slots overlapping it swings. The meter's own `gen_tokens_per_s_last` read 41.99 in the snapshot and 0.0 in another read, so it was not used.
- The sqrt width shrinks large ratios (Factory to Claude is about 90:1 in tokens, 9.5:1 in width). The exact numbers sit on the chips.

## 9. Tri-validation of the concept's claims
See section 10 for the method and results. Committee minutes: `committee/`.


## 10. Tri-validation (contradiction, contrapositive, cases)
Evidence was read on 2026-12-08, between 20:39 and 21:00 local. There is no git branch for this material, so the "integration branch" step does not apply. Every source is a live file or a GET request, named in the claim.

| Claim | Contradiction (assume false, search) | Contrapositive (a consequence that must hold) | Cases (exhaustive) | Verdict |
|---|---|---|---|---|
| T1 Every number on screen comes from a real record | Assume a number is made up. `verify_gate.py` recomputes items, value, home tokens, each chip, tok/s, frontier tokens and each machine label with separate code, then finds each figure in the frame HTML. 43 of 43 checks pass (`evidence/gate-result.json`). | If T1 holds, figures agree across panels. Home card 4.51 M = Factory 3.69 M + Studio 823 k. 842 / 4.512 = 187. | 4 frames. F1 is live and F2 is from the history file. F3 and F4 reuse F1's numbers, and their illustrative parts are labelled. | holds |
| T2 Topology matches the real machines and services | Assume a consumer is drawn in the wrong machine. The meter and relay listen on 127.0.0.1 only, so their callers are local. Claude Code transcripts are local. The "direct" residual is not drawn. | If the route is relay to habanero, the relay process must hold connections to habanero. PID 94064 (litellm) holds all 4 to 100.99.221.23:8081, and its config names `habaneropowder` there. | Tailnet nodes: lemonpepper (origin), limesalt (origin, offline), zos-mac-studio (habanero, route host), six service nodes (not origins, offline 3 days). | holds (corrected after round 3) |
| T3 The user's five tests are met | Clear: one headline, one big number per route. Flow: ribbons and dots. Topology: machine, consumer, route. Volume: width on one fixed scale, plus numbers. Engaging: only motion and colour, which the stills cannot prove. | If the design is clear, a reader with only the user's words should answer "where do the tokens go, which machine is offline, what is the value" from the frame. The C3 proxy did this in both rounds. | Five tests, plus minimalism, against each frame | 4 of 5 proven on stills. "Engaging" stays unproven until the motion build |
| T4 It scales to a 4th machine | Assume adding a machine forces a redesign. F4 adds a panel in the left column, and nothing else moves. | If it scales, a 5th machine must fit too. About 195 px is free below F4's panel before the footer, and one 112 px panel fits. A 6th does not fit without shrinking the panels to 70 px. | 4 machines (shown), 5 (fits), 6 or more (needs compact panels; a known limit) | holds up to 5 machines |
| T5 Each element answers a user question | Assume one does not. The section 2 table maps each element to a question. Slots, health, tables and the trend line were removed. | If one were extra, deleting it would lose no answer. The footer is the only small print, and deleting it loses what "item" and "token" mean. | Each element in section 2 | holds |
| T6 Item definitions do not double-count | See section 4, D1 | ids are unique, and items are not joined across files | D1 to D4 | holds for D1. D2 to D4 are not measured |
