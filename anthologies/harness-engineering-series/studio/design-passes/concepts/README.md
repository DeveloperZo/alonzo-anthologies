# IHE concepts (1440 x 900, dark)

Real HTML/CSS (`A-cockpit.html`, `B-lanes.html`, `C-ledger.html`, shared `c.css`) rendered with Studio's local Playwright: `node design-passes/shoot.js url file:///<abs>.html <png> 1440 900 dark`. Content is mock text for layout study only; none of it ships. DOM measurements: `measure.js` -> `measure.json`.

## A. Cockpit (`A-cockpit.png`) — PICKED

![A](A-cockpit.png)

Four columns: an icon rail (regions), a runs list across repos with state dots, the live run in the centre (instruction, plan checklist, step cards, inline approval, "up next", steer/stop composer), and an inspector with tabs for the run's Changes, Approvals, Artifacts and Memory. A model strip runs the full width at the bottom. It treats the run the way an IDE treats the open file: one thing in the middle, its context around it. Every job in the top five has a fixed place you can find without a click.

## B. Lanes (`B-lanes.png`)

![B](B-lanes.png)

Parallel runs as a row of tiles across the top (state, step, progress bar), then three columns for the selected run: steps, diff, and a "needs you" dock with approvals, memory and artifacts. It is the best view for J5 (parallel), and the tile row makes waiting runs loud. But the selected run is split across two columns and pushed below a 168 px strip, so the run is not the centre; the progress bars also imply a measured fraction the backend does not have (a run has no known total of steps).

## C. Ledger (`C-ledger.png`)

![C](C-ledger.png)

One timestamped column for the run, bots as avatars in a thin rail, a floating "this run" card for model and counts, and a palette (Ctrl+K) for everything else. It is the calmest and makes the run's history the hero. But approvals across runs, artifacts and memory are hidden behind the palette, which fails J2's "never hidden" rule, and the floating card overlaps the timeline cards (DOM check `statusOverlapsTimeline: true`).

## Pick: A, with four changes the trivalidation forced

A wins on the ranked jobs: J1 (run is the centre, plan + steps + next in one column), J2 (inline approval plus an Approvals tab and count), J3 (composer fixed under the run), J4/J5 (runs list grouped by repo), J7 (model strip). B is better only at J5; C is worse at J2 and J8. Changes before build, from the checks in DESIGN.md "Trivalidation of the pick":

1. The inspector's "Accept hunk / Revert" diff is an IDE job (ruling 2). It becomes a change summary (file, +/−, test result) with "Open in IDE" links.
2. The centre has a 384 px empty band (measure.json). The build fixes it: the plan checklist expands to show every step's state, and an idle or short run shows the run's recap and the next suggested runs. Empty space is allowed only as the spec'd gutter.
3. Rail labels "Bot / Sch / Art" become icons with visible labels on hover and focus, and `aria-label`.
4. The "dark" pill in the top bar serves no job; cut. Theme lives in Settings and a keyboard shortcut.
