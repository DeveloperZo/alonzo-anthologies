# Pass 1: baseline rebuild

Date 2026-12-07. Before: `design-passes/baseline.png` (the user's screenshot of the old UI). After: `design-passes/pass-1/after/<view>-<width>-<theme>.png` for 6 views x 1440/390 x dark/light (24 shots, hashes in `after/probe.json`). Side by side: `before-after-1440-dark.png`, `before-after-1440-light.png`. DOM evidence: `after/probe.json` (from `design-passes/probe.js`), smoke run: `smoke.txt` (34/34 pass), contrast: `contrast.md` (50 pairs, 0 fail).

Same run in both: thread `c3dfc4c728`, "Write a file named hello.txt…", Builder, direct engine.

## Baseline gaps, and the claims that they are fixed

Evidence read: working tree of `mac-studio-split` after commit `4088df6` plus this pass's files; live server at 127.0.0.1:4321.

- **G1 "No raw JSON or hash shows by default in the run."** → **true**. Contradiction: assume a visible `<pre>` in `#stream` contains `"ok": true`, `{"path"` or `"sha256"`, or the stream text has a 40+ hex run; `probe.json` `rawJsonVisible:false`, `hashVisible:false` in all 4 cases (1440/390 x dark/light). Contrapositive: if raw data were hidden, a step must still say what happened; `stepSentences:["Created hello.txt"]`, `stepOutcomes:["17 B"]`. Cases: 4 width x theme cases, all pass. The raw args and result are inside a closed `<details>` (`.raw`). Induction: not applicable.
- **G2 "The run has structure: header with bot, repo, model, status, elapsed, tokens; steps as sentences; an end summary."** → **true, with tokens 'not available yet'**. `runheadText` at 1440: `Finished · Builder · alonzo-anthologies · habaneropowder · 4s · tokens: not available yet`. Tokens for a saved run are not stored by the backend (UI-NEEDS #3); after a reply in this tab the header shows the real count. At 390 the header keeps status, bot and elapsed; repo and model move to the composer and strip (case checked in `runs-390-*.png`). Summary card `[data-job=J6]` present (dataJobs list).
- **G3 "A composer is always on screen in the run view, with send, bot, model and a key hint; Stop shows only while running."** → **true**. `composerVisible:true` all 4 cases (top 733 at 1440, inside 900; inside 844 at 390). `sendVisible:true`, `stopHiddenIdle:true`, `composerShowsBot:"Builder"`, `modelPick:true`. Smoke: "Stop button hidden while idle" PASS, "keyboard only: Tab reaches the composer and Enter sends" PASS, "Stop never hid" check PASS. Key hint hidden at 390 by design (no keyboard on phones).
- **G4 "No dead right or bottom area: every region holds content."** → **true for regions; one growth band remains, stated.** Regions at 1440 (`probe.json` `regions`): rail 0-64, list 64-336, centre 336-1100, inspector 1100-1440, strip full width; each has content (screenshots). `whiteInDark:false`, `hScroll:false` in all cases. The centre has one empty band between the run summary and the composer: `gapBelowContent` 399 px at 1440, 223 px at 390. It is the run's growth space (top-anchored, shrinks as steps arrive) and is the only one. A short run of 1 step cannot fill 900 px without invented content. Kept open as gap P2-1.
- **G5 "No empty meter, no emoji chips, bot avatars are initials."** → **true**. `emptyMeter:false` (the context meter only renders with `aria-valuenow` after a real usage event; before that the strip says "after first reply"). `emojiInChrome:false` over rail, header, list, strip, composer. Avatars: `BU`, `OB`, `SC` (bots page shot).
- **G6 "Every turn has a speaker treatment: avatar, name, time; prose stays within ~76 characters."** → **true**. `speakers` = `[{av:true,name:"You",time:true},{av:true,name:"Builder",time:true}]` in all cases. `.prose` has `max-width:76ch`; measured 574 px at 1440 for a short line, never wider than the 860 px column.
- **G7 "The left rail never collapses into a sliver."** → **true**. `railWidth` 64, `railHeight` 870 at 1440; at 390 it is a bottom tab bar 390 x 58. There is no collapse control any more.
- **G8 "No Apps section."** → **true**. Contradiction: grep `public/` for `Discover|Library|Task Runner`: none.
- **G9 "Every shipped control works against the real backend or says not available yet."** → **true for what smoke covers, not checkable for the rest by smoke**. Smoke 34/34 covers rail views, inbox, composer send, stop, model list, approvals API, schedule, artifacts, memory, settings. Controls not in smoke are driven by `design-passes/ui-check.js` (`ui-check.txt`, 17/17 pass): New run button and N key, bot pick, resume, Ctrl+K search and hit, all four inspector tabs plus arrow keys, step disclosure, artifact view and Source, bot page and "New run with", repo list. Not driven by either script: bot Save, repo pick (both write data), artifact Restore (makes a version), Settings Save. Controls that need missing routes are disabled or say "not available yet": Steer (Send disabled while running), run Undo, cross-tab approvals, recalled memory.
- **G10 "Light and dark both render, and differ."** → **true**. Hashes differ for every view (`probe.json` shots, e.g. runs 1440 `a570a52a7f` dark vs `d03cc30527` light). The pass-0 trap (identical light/dark bytes) is fixed by the `?theme=` per-tab preview, which `app.js` reads and never saves.
- **G11 "Every text/surface pair passes WCAG AA."** → **true for token pairs**. `contrast.md`: 50 pairs, 0 fail, after raising light `--ac` to #086a61 (was 4.37 on the running pill) and both `--bd2` (input borders were 1.73 and 1.75, now at least 3:1). Not checked: text on artifact iframes (their own content).

Changed in this pass because a check failed: `[hidden]` was overridden by `.btn{display:inline-flex}` so Stop showed while idle (fixed with `[hidden]{display:none!important}`); raw JSON counted as visible by a weak visibility test (probe now uses `checkVisibility`); three contrast pairs failed (tokens raised).

## The 10 worst gaps left (vs the frontier tools and the IHE plan)

1. P2-1 A short run leaves a 200 to 400 px empty band above the composer.
2. No plan or live step state from the engine (UI-NEEDS #1); steps are derived after the fact.
3. No cross-run approvals queue (UI-NEEDS #2).
4. Steer mid-run is not possible (UI-NEEDS #4).
5. Tokens per saved run unknown (UI-NEEDS #3).
6. Runs list shows no state for runs not live in this tab (UI-NEEDS #7) and has no filter.
7. Bots page leaves the right column short (memory card ends at y 300).
8. No detail-level toggle for steps (grill A8).
9. Kiro `kiro://file` link untested (needs one click by the owner).
10. No screen-reader pass beyond roles and labels; no recording of motion (thinking dots, rise).
