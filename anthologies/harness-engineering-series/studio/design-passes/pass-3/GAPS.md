# Pass 3: reach, words, and the growth band measured

Date 2026-12-07. Backend for frames: scripted Playwright (`studio/.browsers`).

Evidence: `after/` (24 stills + `probe.json`), `live/` (3-command run at 1440 dark, 1-command run at 390 light), `focus.json` (keyboard audit of all 6 views), `ui-check.txt` (17/17), `contrast.md` (50 pairs, 0 fail), `smoke.txt` (33/34, see below), `smoke-run1-server-restarted.txt` (first run voided: the server restarted at 07:24 mid-run, not by this job). Side by side: `before-after-1440-dark.png`, `before-after-390-light.png`.

## Fixed in this pass

| # | Gap | Fix | Proof |
|---|---|---|---|
| 1 | Typed `#view` or the back button did not switch views | `hashchange` listener | `focus.json`: each view loaded by URL reports its own view (no `error` rows) |
| 2 | Composer textarea had no focus indicator of its own | composer box draws the ring on `:focus-within` | `focus.json` `noVisibleRing: []` on all 6 views |
| 3 | Run title cut mid-word at 48 characters | header shows the whole first instruction, one line with ellipsis and a tooltip | `live/live-3-finished-1440-dark.png` |
| 4 | "Y" avatar for You | person icon in a round tile | probe `speakers` still `av:true` |
| 5 | Model select had no visible label | chip icon before it, screen-reader label kept | composer in every `runs-*` still |
| 6 | Inbox counted answered approvals as unread | approval notifications no longer counted; waiting approvals are | `live-390-light.txt`: `inbox badge: 1` |

## Trivalidation

Evidence read: working tree after commit `400e5c7` plus this pass's edits; live server 127.0.0.1:4321.

- **"Every control is reachable by keyboard and shows focus."** → **true for the six views at 1440**. Cases: runs 25 stops, bots 27, schedule 13, artifacts 12, repos 25, settings 24; `reached` equals `stops` and `missed: []` for each (`focus.json`). Contradiction: assume a control is skipped: the audit lists every visible `button, a[href], input, select, textarea, summary, [tabindex]` and found none unreached. Contrapositive: inspector tabs use a roving tabindex, so only the selected tab is a stop; the others are reached by arrow keys (`ui-check.txt` "arrow keys move between inspector tabs" PASS). Not covered: 390 width, content inside artifact iframes.
- **"Contrast passes AA everywhere."** → **true for token pairs, not checkable for artifact content**. `contrast.md` 50 of 50. Artifact pages carry their own colours.
- **"No dead space."** → **false**. With 3 steps, `gap below content after run: 223` px at 1440 (`live-1440-dark.txt`); with 1 step 206 px at 390 light; baseline run 399 px at 1440. The grill's rule (no band over 120 px with 3+ steps) fails. Corrected claim, true: "every region holds content; the only empty area is the run's growth space below the last item, and it shrinks as steps arrive". Kept as gap 1.
- **"No raw JSON, no hash, no emoji, no empty meter, no white panel in dark, no sideways scroll."** → **true**. `probe.json`, 4 cases (1440/390 x dark/light): `raw:false`, `emoji:false`, `meter:false`, `white:false`, `h:false`.
- **"Smoke passes."** → **false, outside this job's files**. 33/34. The failing check is `IDE link: /api/file serves a repo file - status 404`, a backend route (`server.js` `/api/file`, changed by the backend job: `git diff --stat` shows 72 lines added to `server.js`). The UI does not call `/api/file`; Open in IDE builds `vscode://` links (`public/ideLink.js`, 6 unit tests). Reported here for the backend job.
- **"Every nav item serves a job."** → **true**. Contrapositive walk over the rail: Runs J1/J4/J5, Bots J9, Schedule J10, Artifacts J8, Repos J4, Inbox J2/J12, Settings J7/J11/IDE choice. No Apps (`grep` of `public/` for Discover, Library, Task Runner: 0).

## Remaining top gaps vs Kiro Crew and the frontier harnesses

1. Growth band of 200 to 400 px below a short run (false claim above).
2. No plan or live step state from either engine (UI-NEEDS #1); steps are derived.
3. No cross-run approvals queue (UI-NEEDS #2); Kiro Crew and Warp have an inbox of waiting asks.
4. Steer mid-run not possible (UI-NEEDS #4); Cursor and Codex can steer.
5. Runs list has no state outside this tab and no filter (UI-NEEDS #7); Claude Code filters by status and project.
6. Model-written suggested replies can read oddly ("Where are the others?").
7. No motion recording of thinking dots, step ring and rise.
8. 390 keyboard and screen-reader pass not run.
9. Kiro `kiro://file` link still needs one click test by the owner.
10. Smoke `/api/file` failure belongs to the backend job.
