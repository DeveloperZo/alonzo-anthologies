# Pass 2: the live run

Date 2026-12-07. Pass 1 proved a saved run. This pass drives real live runs and fixes what they showed. Backend for every frame: scripted Playwright (`studio/.browsers`), not a live view.

Evidence: `live/` (from `design-passes/live.js`: a temporary bot runs `echo hello-studio` through the approval flow, then bot and run are deleted), `after/` (24 stills + `probe.json`), `smoke.txt` (34/34), `ui-check.txt` (17/17), `contrast.md` (50 pairs, 0 fail). Unit tests: runmodel 11, ideLink 6.

## Gaps found in the live run (pass-1 code), fixed in this pass

| # | Seen in | Gap | Fix |
|---|---|---|---|
| 1 | `live/live-2-approval-1440-dark.png` (first take) | Title said "Untitled run" while running | title set from the first instruction, same rule as the server |
| 2 | same | Elapsed stuck at "0s" | `#elapsed` ticks each second while live |
| 3 | same | Inspector said "No commands ran" while a command was waiting | live tool calls mirror into the run model and the inspector re-renders |
| 4 | same | Approval card showed raw JSON `{"command": …}` and "Approve `run_command` ?" | card says "design-live wants to run a command" and shows the command itself; JSON only for tools with no plain form |
| 5 | same | Running step showed a lone dot instead of what it is | the step keeps its tool icon with a pulsing ring |
| 6 | 390 light approval | Inbox badge 2 for one approval (approval + its server notification) | counted once |
| 7 | 390 strip | Context value clipped at the right edge | model name hidden in the strip at 390 (it is in the composer) |
| 8 | pass-1 gap 7 | Bot page right column short | "Recent runs" for the bot, clickable |
| 9 | pass-1 gap 8 | No detail level | "Show details" in the run header opens every step's raw block |

## Trivalidation

Evidence read: working tree after commit `e38b352` plus this pass's edits; live server 127.0.0.1:4321.

- **"A live run shows a working state, then the approval in words, then the finished step."** → **true**. Cases: 1440 dark and 390 light, both driven (`live/live-1440-dark.txt`, `live/live-390-light.txt`): "thinking/live step shown", "approval card: true", final step sentence `Ran echo hello-studio`, outcome `exit 0`. Contradiction: assume the card still shows JSON: `live-2-approval-390-light.png` shows `echo hello-studio` only. Contrapositive: if the user can act, focus must land on the decision: "focus on Approve once: Approve once". Induction over the stream: each event (tool_call, approval_request, tool_result, done) changes the DOM in order; the three frames show each stage.
- **"While a run is live, Stop shows and Send is off with a reason; after it ends, Stop hides."** → **true**. Live logs: "stop visible while waiting: true", "send disabled while running: true"; smoke "Stop never hid" check PASS; after the run `stopHiddenIdle:true` (probe, 4 cases).
- **"Token count and context fill are shown only when real."** → **true**. After the live run: header `899 tokens`, strip `Context 475 / 32.8k`, `Speed 188 tok/s` (live-390-light.txt). Before any reply in a tab: header "tokens: not available yet", strip "after first reply"; `emptyMeter:false` in all 4 probe cases.
- **"Inbox counts one waiting approval as one."** → **false in the first take, true after fix 6**. Re-check: the 1440 dark take showed badge 1 (only the approval); the code now subtracts unread approval notifications for runs already waiting. Not re-driven at 390 after the fix: the next live take is in pass 3.
- **"No dead space."** → **false (unchanged, stated)**. `gapBelowContent` 399 px at 1440 and 198 px at 390 for the 1-step baseline run. Spec says this growth band is the only allowed empty area; the user's bar is stricter. Carried as gap 1.
- **"No region lacks a job."** → **true**. Contrapositive walk from each visible `[data-job]` and each region (probe `dataJobs`: J1, J4, J6, J7, J8, J11 on the run screen; inspector tabs J6, J2, J9, J8): every element maps to a job in DESIGN.md 2; the "Show details" toggle maps to J1 (grill A8).

## The 10 worst gaps left

1. Growth band below a short run (198 to 399 px).
2. No engine plan or live step state (UI-NEEDS #1).
3. No cross-run approvals queue (UI-NEEDS #2).
4. Steer mid-run not possible (UI-NEEDS #4).
5. Run list has no state for runs outside this tab (UI-NEEDS #7) and no filter.
6. Suggested replies are written in the user's voice by the model and can be odd ("I'll run it again now").
7. Run title is the first 48 characters of the instruction, cut mid-word.
8. "Y" avatar for You is weak.
9. Model select in the composer has no label text, only the value.
10. No motion recording yet (thinking dots, step ring, rise).
