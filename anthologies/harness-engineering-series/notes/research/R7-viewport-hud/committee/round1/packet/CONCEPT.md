# Viewport concept v1: where tokens go, and what they buy

Status: design concept only. No Studio code touched. Frames were rendered from real records on 2026-12-08 by `evidence/gen_frames.py`. Research: `research.md`.

## 1. The user's spec, kept as the test
- "A coherent clear visual representation that feels enjoyable to look at."
- Topology and throughput of tokens across limesalt, lemonpepper, habaneropowder, later cinnamonsugar.
- Studio is a consumer, not a lane. Ports and proxies are not categories.
- Callers go to two kinds of route: the relay to habanero, or a named frontier model. Requests come from limesalt, lemonpepper or others.
- Track value per token: tokens spent and items done.
- "Minimalist approach and earn complexity as needed."

## 2. What is on screen (and nothing else)
![busy](frames/F1-busy.png)

| Element | Answers | Real source |
|---|---|---|
| One headline line: "98% of tokens went home. 558 items done." | How much runs at home, what did it get done | home tokens / (home + frontier new tokens); Factory passes |
| Origin panels (lemonpepper, limesalt; cinnamonsugar only once it exists). Header: tokens and items for that origin. Dot green online, grey and dashed offline. | Where do requests come from | tailscale / `board/status.json` machines and `svc:laptop` alert |
| Consumer chips inside the origin (Factory, Studio, Claude Code) with tokens today | Who is asking | `requests-<day>.jsonl` `caller`; `~/.claude/projects` |
| Ribbons from chip to route. Width = sqrt(tokens). Dots = live tokens per second (more dots, faster). Hue = route type. | Flow between them, how fast | same records; rate = generated tokens in the last 5 min / 300 |
| Route card per route: name, live tok/s, tokens spent, items done, **items per million tokens** as the big number, and the change from last hour | Value per token, trend | tokens as above; items per section 4 |
| One footer line defining "items done" and "tokens" and the as-of time | What do the numbers mean | static text |

Nothing else: no slots, no context fill, no health, no tables, no per-request list. The footer is the only small print.

Hue rule: blue = home model route, orange = frontier routes (one orange family, shade per model when more than one). Hue is category only. Magnitude is width and number only. (Healey, Cities: Skylines complaint, research.md A and C.)

Frontier routes are enumerated from real logs: today only `claude-opus-5-5` appears (Claude Code transcripts, 7 messages with usage by 20:23). A new model name in the logs adds a card. Kiro: no usage data is readable, so no card yet. The Anthropic API through the relay: no record seen. Neither is drawn, because drawing a card with no data would be invented.

## 3. Information model (grows by adding rows)
```
origin(machine)  1..n   : lemonpepper, limesalt, cinnamonsugar(later)
consumer         1..n   : belongs to one origin
route            1..n   : kind = home(relay->habanero) | frontier(model name)
flow(consumer, route)   : tokens_today, tokens_per_s_5min
outcome(route|origin)   : items_done_today, by definition in section 4
```
A fourth machine is one more origin row and one more panel in the left column. Panels stack and shrink; routes do not move. F4 shows it (illustrative, since the machine does not exist). Nothing in section 2 is redrawn.
Machines are not routes. habanero the machine hosts the home route; it is named in the card subtitle, not drawn as an origin, because it makes no requests in the data.

## 4. Items done: definitions and their tri-validation
| # | Definition | Source | Status |
|---|---|---|---|
| D1 | A Factory job whose own check passed (`check == true`) | `F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl` | measured |
| D2 | A Studio run that completed | Studio thread store (not found under `~/.studio`; no Studio code read in this task) | not measured yet |
| D3 | A Kiro Crew work item accepted | the work ledger, hidden from this sandbox by design | not measured yet |
| D4 | A Claude Code task | transcripts hold messages, not tasks; no real signal found | not measured yet |

Checks run on 2026-12-08 against the live files (evidence: `evidence/gen_frames.py`, `frames/numbers.json`):

**D1.** Contradiction: assume jobs are counted twice. The file has 746 lines and 746 distinct ids, so no repeated id. A retry with a new id would count twice; none is detectable. Contrapositive: if a pass means something useful got done, then failures should be rare and visible. 735 of 746 passed by 20:41; failures were `no diff hunk` and `python syntax` errors, so the check is mechanical (does it parse, is there a diff), not "was the change right". Items are small jobs of five kinds (summarize, lintfix, testgen, docs, review), so one item is not one unit of value. Cases: three kinds (docs, lintfix, testgen) have both passes and failures, summarize and review only passes; a per-kind weight is not defined and not applied. Misses: Factory work outside `pipelines/runs/usage.jsonl`. `pipelines/runs/run1/usage.jsonl` is a separate older file and is not summed. Token gap: the file's own tokens (2.13M at 20:23) are 6% below what the meter attributes to Factory (2.27M), so the ratio uses the route's full metered tokens, which makes value a lower bound.
**D2.** Cannot be checked: no readable record. Marked "not measured yet". Trigger to measure: Studio writes a completed-run record to a file the Viewport may read.
**D3.** Cannot be read from this session. Marked "not measured yet". Trigger: an exported accepted-items file.
**D4.** No signal. A message is not a task. Marked "not measured yet". Candidate to test later: a merged commit attributed to a session.

Value = items done / (tokens spent in millions). It is only drawn when items exist and tokens exist. The frontier card therefore shows "no value yet", not zero.
Limit: the home value counts only Factory items against all home tokens, including Studio's, so it understates until D2 exists.

## 5. States
| Frame | As of | What is real | What is not |
|---|---|---|---|
| F1 busy ![](frames/F1-busy.png) | 20:23 today | 2,344,250 home tokens; 558 items of 567 jobs; value 238 per M tokens (253 in the 19:00 hour, 233 in the 20:00 hour); 178 tok/s over the last 5 min; Claude Code 40,891 new tokens, 588,258 cache reads not counted; limesalt offline since 14:27 | none |
| F2 quiet ![](frames/F2-quiet.png) | 16:45 today | 59,172 tokens (Studio only); 0 items; no flow, no motion; limesalt offline | none |
| F3 limesalt online ![](frames/F3-limesalt-online.png) | 20:23 data | all numbers as F1 | limesalt online state: no real window has limesalt online with flow, since nothing reports from it. Illustrative |
| F4 cinnamonsugar ![](frames/F4-cinnamonsugar.png) | 20:23 data | all numbers as F1 | the machine does not exist. Illustrative |

The home history recorder stopped writing at 20:23 (file time), so 20:23 is the latest consistent as-of. The live meter at 127.0.0.1:8099 reports more (1,075 requests, 4 of 4 slots busy at 20:39), so the Viewport in production reads the meter live and uses the history file only for earlier times.

## 6. Motion spec (applies in the live build; frames are still)
- A dot's position moves along its ribbon at a fixed speed; dot count = clamp(rate / 22, 2, 16). Zero live rate: no dots, ribbon stays at day width, faded.
- Ribbon width eases to a new value over 600 ms; numbers count up over 400 ms. No other animation.
- A new flow (rate from 0 to above 0) draws one 800 ms pulse on the route card border. That is the only attention call. (Weiser and Brown: the periphery informs, the centre is for change.)
- Offline machine: panel dims; no motion.
- Reduced motion setting: dots stop, numbers still update.

## 7. Earned later (each needs a trigger; none is on screen now)
| Item | Trigger that earns it | Source of the idea |
|---|---|---|
| Slots view (4 slots) | A request waits more than 10 s for a slot, or busy time above 95% for 10 min | Netflix levels of detail; ONI one question per overlay |
| Context fill | A request fails or truncates for context length | same |
| Health and alerts (relay down, Docker, Langfuse) | The headline is wrong because a route is down; then one red mark on that route only | Kiali health colour |
| Time scrubber / replay | The user asks "what happened at 4 pm" twice | Kiali replay; Factorio time scales |
| Error glyphs | Failed jobs exceed 5% over an hour | Kiali diamonds |
| Theoretical-maximum line | Value falls for 3 hours and the user asks why | DSP BetterStats |
| Per-kind item weights | The five Factory kinds differ in worth enough to change decisions | D1 finding |
| Cache-read tokens | Frontier spend must be priced | footer states it is excluded |
| Isometric depth, agents as characters | The user wants more play after the data is right | simulateitnow reference |
| Hover detail per ribbon | The user asks for a number not on screen | Grafana node graph |

## 8. Known gaps and risks
- "Relay to habanero": the metered path (the meter's caller records) is what is counted. `board/status.json` lists relay routes that point to a local `gpt-oss:20b`, and the relay route check returns 401, so the 127.0.0.1:4000 LiteLLM relay is not confirmed as the habanero path. The card label says "relay to habanero (home model)" as the user named it; the data is from the meter.
- Nothing reports from limesalt. Every history window had limesalt offline.
- Token units differ: the home meter counts prompt plus completion as metered; frontier counts input, cache writes and output. Cache reads are excluded from both.
- Studio's share is 2.5% of home tokens by this file, and its items are unmeasured.
- The ribbon scale (sqrt) hides a 50:1 ratio; exact numbers sit on the chips and cards.

## 9. Tri-validation of the concept's claims
(Filled in below with the run results.)
