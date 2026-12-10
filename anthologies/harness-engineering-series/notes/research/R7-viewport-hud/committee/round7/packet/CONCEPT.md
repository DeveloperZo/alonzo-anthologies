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
| Home route card: habaneropowder, "home model on habanero", live tok/s, tokens spent, items done, and **items per million tokens** as the big number | Value per token at home | as above |
| One card per frontier model seen in the logs by the as-of time: tokens spent, items "not measured yet". No card before the model is first seen. | Frontier spend, and what is missing | Claude Code transcripts |
| Two footer lines: as-of time and token window, what an item is, what a token is, and the ribbon scale (square root, same in every frame) | What do the numbers mean? | static |

Nothing else is on screen: no slots, no context fill, no health, no tables, no request list, no trend line (see section 7).

**Hue rule.** Blue is the home route and orange is the frontier routes, with one shade per model. Hue only marks category. Width and numbers carry magnitude. (Healey on preattentive hue and size; a Cities: Skylines complaint about colour scales that mix two meanings. See research.md A and C.)

**Why lemonpepper holds Factory and Studio.** Consumers are placed by where their process runs, not by the meter. The Factory relay (`litellm.exe`, PID 94064) and Studio (`node server.js`, PID 112164, listening on 127.0.0.1:4321) both run on lemonpepper, and both hold the only established connections to habanero (100.99.221.23). Claude Code sits in lemonpepper because its transcripts are read from this PC's `~/.claude`. The meter itself runs on habanero at :8081 and tags calls by API key, not by machine. Port 8099 on lemonpepper is only `meter_view.py`. So a caller on limesalt using the Factory or Studio key would be drawn inside lemonpepper (section 8). The meter also reports a "direct (unattributed)" figure. It is a residual (server counters minus booked requests) and it went down between reads (103,447 at 20:56, 92,342 at 21:06), so it is not a caller and is not drawn or counted.

**What the home route is.** The user calls it "the relay to habanero". On the wire there are two paths to the same model. Factory goes consumer -> LiteLLM relay (127.0.0.1:4000) -> habanero:8081 (the meter, which tags it `factory`) -> habaneropowder. The relay config maps `habanero-worker` to `openai/habaneropowder` at `http://100.99.221.23:8081/v1` with the Factory meter key. Studio holds its own connection to habanero:8080, outside the relay, and the meter also books 275 Studio-keyed calls, so Studio reaches habanero directly. Both paths end at habaneropowder on habanero, so the card says "home model on habanero" rather than claiming every ribbon passes through the relay. The relay can also route to Anthropic models (`claude-opus`, `claude-sonnet`, `claude-haiku`, `claude-fable`), but `board/status.json` `spend.today.paid_out` is 0, so the relay gets no frontier card today. The local Ollama copy `habaneropowder:latest` is installed but not loaded. (Corrected after rounds 3 and 4.)

**Frontier routes come from the logs.** Today only `claude-opus-5-5` appears, in 7 Claude Code messages with usage (de-duplicated by message id; an 8th record is a zero-usage `<synthetic>` entry). A new model name in the logs adds a card. Cards stack in the right column under the home card at 170 px each. With more than 2 frontier models, the smallest by tokens merge into one "other frontier models" card, so the column never overflows. Kiro and the relay's Anthropic routes have no usage today, so they get no card. The card says "frontier model". No record says which subscription paid.

## 3. Information model (grows by adding rows)
```
origin(machine)  0..n : lemonpepper, limesalt, cinnamonsugar (when it first sends a counted request)
consumer         1..n : belongs to the origin where its process runs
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
| F1 busy ![](frames/F1-busy.png) | 20:56, live meter snapshot `evidence/meter-snapshot.json` | home 4,511,901 tokens since 18:20 (Factory 3,689,367, Studio 822,534); 842 items; value 187; 155 tok/s; Claude 40,891 new tokens (588,258 cache reads not counted); limesalt offline since 14:27 | none |
| F2 quiet ![](frames/F2-quiet.png) | 16:45, history file | 59,172 tokens, Studio only, counted from its first record at 16:33; 0 items; no motion, since the last 5 min carried 0.3 tok/s; no frontier card, since no Claude message exists before 20:16; limesalt offline | none |
| F3 limesalt online ![](frames/F3-limesalt-online.png) | 14:26, a real moment | limesalt online (the board shows `svc:laptop` cleared at 14:25:41 and raised again at 14:27:20 local); nothing counted yet today; no flows | none. Earlier rounds used an illustrative F3; it is now real |
| F4 cinnamonsugar ![](frames/F4-cinnamonsugar.png) | 20:56 data | all numbers as F1 | the machine does not exist. The panel says "online, no requests yet" and is marked ILLUSTRATIVE |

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
| Slots view (4 slots), with red marking requests that wait for a slot (Vanes sim touch) | Wait time per request becomes readable, and a request waits more than 10 s, or busy time stays above 95% for 10 min | Vizceral levels of detail; ONI one overlay per question |
| Context fill | A request fails or is cut short for context length | same |
| Health marks | A route is down and the headline would be wrong. Then one mark goes on that route only | Kiali health colour |
| Time scrubber / replay | The user asks "what happened at 4 pm" twice | Kiali replay |
| Error glyphs | Failed jobs above 5% in an hour | Kiali diamonds |
| Theoretical maximum | Value falls for 3 hours and the user asks why | DSP BetterStats |
| Per-kind item weights | The Factory kinds differ in worth enough to change a decision | D1 cases |
| Cache-read tokens | Frontier spend must be priced | footer says they are excluded |
| Isometric depth, characters | The user wants more play once the data is right | simulateitnow reference |
| Hover detail | The user asks for a number that is not on screen | Grafana node graph |

### Touches taken from "The Vanes Before the Mouth 3D" (inspiration, not a rewrite)
The user named [this sim](https://simulateitnow.com/sim/vanesBeforeTheMouth3D) as inspiration and said "just inspiration, not a rewrite". The design is unchanged. Three of its touches were already in v1:
- **One plain-truth sentence.** The headline is a single statement of fact: "842 items done since 18:20, 187 per million home tokens."
- **One big number.** Items per million tokens on the home card. It is the only large figure on screen.
- **Calm empty space.** A light palette, a large empty middle, and motion only where tokens flow.

One touch is held back:
- **Red means waiting** at habanero's 4 slots. Nothing readable today measures how long a request waits for a slot. The meter shows 4 of 4 slots busy, but not the queue behind them. Red stays reserved for this one meaning and appears when wait time is measured (see the slots row in section 7).

## 8. Known gaps and risks
- No reporter runs on limesalt, so its requests are invisible. Its panel shows presence (online or offline), not flow.
- Origins are inferred from where processes run, because the meter tags by API key. A limesalt caller using the Factory or Studio key would be drawn in lemonpepper. A per-machine key or a reporter on each machine fixes this.
- The user's question "which route gives more per token" cannot be answered yet. The frontier route has no item signal (D4).
- Token units differ by route. Home is prompt plus output as the server meters them, and each re-sent prompt counts. Frontier is input plus cache writes plus output, with cache reads (588,258 today) left out. The headline and the panel headers therefore avoid a home-versus-frontier share. That share depends on how cache reads are counted: 99% without them, 88% with them (4,511,901 home tokens against 40,891 or 629,149 frontier tokens).
- The meter's "today" for Studio may not include the 59,172 backfilled tokens from before 16:40 (its counting started at 18:20). If so, Studio is short by about 7%.
- The live rate spreads each recent request's output over its own run time (end = finish time, start = end - `secs`) and counts only the part inside the window the meter's last 15 requests cover (92 s in F1). That gives 155 tok/s. The earlier method booked whole requests that began before the window and showed 221, above what 4 slots at about 45 to 50 tok/s each can make. The gate now checks the rate is under the 4-slot ceiling. The meter's own `gen_tokens_per_s_last` read 41.99 in the snapshot and 0.0 in another read, so it is not used.
- The sqrt width shrinks large ratios (Factory to Claude is about 90:1 in tokens, 9.5:1 in width). The exact numbers sit on the chips.

## 9. Tri-validation of the concept's claims
See section 10 for the method and results. Committee minutes: `committee/`.


## 10. Tri-validation (contradiction, contrapositive, cases)
Evidence was read on 2026-12-08, between 20:39 and 21:00 local. There is no git branch for this material, so the "integration branch" step does not apply. Every source is a live file or a GET request, named in the claim.

| Claim | Contradiction (assume false, search) | Contrapositive (a consequence that must hold) | Cases (exhaustive) | Verdict |
|---|---|---|---|---|
| T1 Every number on screen comes from a real record | Assume a number is made up. `verify_gate.py` recomputes items, value, home tokens, each chip, tok/s (overlap-weighted, with a 4-slot ceiling check), frontier tokens, each machine label, and the rule that no frontier card or dot appears before its data exists. It uses separate code and finds each figure in the frame HTML. 39 of 39 checks pass (`evidence/gate-result.json`). | If T1 holds, figures agree across panels. Home card 4.51 M = Factory 3.69 M + Studio 823 k. 842 / 4.512 = 187. | 4 frames. F1 is live, F2 and F3 are real past moments from the history file and the board, and F4 reuses F1's numbers with the illustrative part labelled. | holds |
| T2 Topology matches the real machines and services | Assume a consumer is drawn in the wrong machine. The processes that hold connections to habanero (relay PID 94064, Studio PID 112164) run on lemonpepper. Claude Code transcripts are local. The "direct" residual is not drawn. | If both consumers reach habaneropowder, the relay config must name it (it does: `openai/habaneropowder` at habanero:8081) and Studio must hold a connection to habanero (it does: :8080). | Tailnet nodes: lemonpepper (origin), limesalt (origin, offline now, online 14:25 to 14:27), zos-mac-studio (habanero, route host), six service nodes (not origins, offline 3 days). | holds. Origin by API key is not possible, and section 8 says so |
| T3 The user's five tests are met | Clear: one headline, one big number per route. Flow: ribbons and dots. Topology: machine, consumer, route. Volume: width on one fixed scale, plus numbers. Engaging: only motion and colour, which the stills cannot prove. | If the design is clear, a reader with only the user's words should answer "where do the tokens go, which machine is offline, what is the value" from the frame. The C3 proxy did this in both rounds. | Five tests, plus minimalism, against each frame | 4 of 5 proven on stills. "Engaging" stays unproven until the motion build |
| T4 It scales to a 4th machine | Assume adding a machine forces a redesign. F4 adds a panel in the left column, and nothing else moves. | If it scales, a 5th machine must fit too. About 195 px is free below F4's panel before the footer, and one 112 px panel fits. A 6th does not fit without shrinking the panels to 70 px. | 4 machines (shown), 5 (fits), 6 or more (needs compact panels; a known limit) | holds up to 5 machines |
| T5 Each element answers a user question | Assume one does not. The section 2 table maps each element to a question. Slots, health, tables and the trend line were removed. | If one were extra, deleting it would lose no answer. The footer is the only small print, and deleting it loses what "item" and "token" mean. | Each element in section 2 | holds |
| T6 Item definitions do not double-count | See section 4, D1 | ids are unique, and items are not joined across files | D1 to D4 | holds for D1. D2 to D4 are not measured |
