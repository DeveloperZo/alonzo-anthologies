# Viewport overnight (2026-12-08 night)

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
