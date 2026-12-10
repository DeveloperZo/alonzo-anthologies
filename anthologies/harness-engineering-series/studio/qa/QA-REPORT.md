20 works, 5 broken, 0 dead, 0 fake, 1 not built

Latest run: run 3, 2026-12-07 08:00 CST (smoke 34/34, ui-flows pass). Run 2: 07:44-07:50 CST, live site http://127.0.0.1:4321. Smoke: `node qa/smoke.js` 34/34. UI flows: `node qa/ui-flows.js` all steps pass. Run 1 (07:02) found the whole UI dead; the design job fixed that at 07:06-07:16. History at the bottom.

## How to run (authors, before you claim done)
```
cd F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio
node qa/smoke.js       # API + 4 viewport/theme loads + keyboard-only chat. 34 checks, 1.5-4 min (model speed). exit 1 on any FAIL.
node qa/ui-flows.js    # real-browser flows: create/edit/delete bot, chat, approval card, file on disk, IDE link, stop, model switch, search, schedule, theme.
```
Both use only their own throwaway bot, threads, schedule items and `qa-smoke-tmp/`, and remove them at the end. smoke.js names its bot `qa-smoke-<random>`, so two runs at once no longer delete each other. Both block `livereload.js` so a design-job reload cannot flake them.

## Findings, worst first
| # | Verdict | Control / flow | Repro | Expected | Actual | Evidence | Area |
|---|---|---|---|---|---|---|---|
| A | BROKEN | Approvals tab badge | Default engine is now `opencode`. Start a run that asks to write a file; the card "wants to edit a file" appears | Tab reads "Approvals 1", like the run list ("Needs you 1") and Inbox (1) | Tab reads "Approvals" with no count. `app.js:315` sets `#n-appr` only inside renderInsp, and nothing re-renders it when an approval request arrives. Flagged on every ui-flows run (`FINDING approvals tab badge`). | `runs/2026-12-07T14-01-25-ui/approval-card.png` | design |
| B | BROKEN | Run facts "Memory used" | Same run, look at RUN FACTS | A number | Reads "undefined facts". `app.js` does `(r.recalled \|\| []).length`; with the opencode engine `recalled` is not an array. | same screenshot | design (or backend: shape of `recalled` from engines\opencode.js) |
| C | BROKEN | OpenCode approval card text | Same run | A readable path and diff | The card shows a raw JSON blob with `\\` doubled paths and literal `\n` in the diff. The direct-engine card shows a clean path and content. | same screenshot | design (card) and backend (engines\opencode.js passes `filepath`/`diff` as one JSON string) || 1 | BROKEN | Mobile 390x844: Repos | Open `/` at 390x844 | Repos reachable (it is in the rail at 1440) | Bottom bar has Runs, Bots, Schedule, Artifacts, Inbox, Settings. No Repos, so a bot's work folder cannot be changed on a phone. | `runs/2026-12-07T13-19-01/mobile-light-load.png` | design |
| 2 | BROKEN | Model picker label during a run | Start a run on a bot whose model is `habaneropowder`; look at the picker while it runs | Shows `habaneropowder` | Picker showed `habaneropowder-64k` while Running, `habaneropowder` after. The list reorders or the selected value is wrong while running. Minor. | `runs/2026-12-07T13-20-50-ui/approval-card.png` | design |
| 3 | WORKS, minor risk | Light theme contrast | Settings, Theme Light | Readable | Works and persists. "Save settings" is white text on pale teal, and the rail labels are pale on near-white. Low contrast. | `runs/2026-12-07T13-26-45-ui/theme-switched.png` | design |
| 4 | WORKS, note | Schedule "Run now" | Schedule, add item, Run now | Run with a reply | Works in 6 of 6 tries (API and UI), including once the model was busy with other jobs. The conductor saw a failure at 07:40. I could not reproduce it. Most likely cause: my own cleanup and a second smoke run deleted each other's `qa-smoke` bot and threads while both ran (404s showed up exactly that way at 07:44). Backend risk that is real: `POST /api/schedule/<id>/run` holds the HTTP request open until the model finishes, and sets `lastThread` before the reply exists. Under a busy Ollama a caller sees a long hang, or a thread with no reply yet. | `qa/smoke-run5.txt` | backend (server.js runScheduled) |
| 5 | NOT BUILT | Undo for a whole run | Inspector footer | n/a | Honest label "Undo for a whole run: not available yet". | `approval-card.png` | design |

Counts on line 1: one per row. WORKS = the 17 flow rows below (the OpenCode run: chat, approval card, Approve once, file on disk, passes) plus findings #3 and #4. BROKEN = #1, #2, A, B, C. NOT BUILT = #5.

## Flows verified end to end (WORKS)
| Flow | How checked |
|---|---|
| Chat streams from the UI, reply appears, model call goes to Ollama | ui-flows + keyboard-only smoke |
| Bot writes a file: approval card shown, Approve once, file on disk (then removed), Changes tab lists it, "Open in VS Code" href is `vscode://file/F:/...` (not launched) | ui-flows |
| Reject leaves no file | smoke |
| `git push`, `git -C . push origin main`, `rm -rf` denied; harmless `echo hi` not denied | smoke (API) |
| `run_command` not enabled for a bot: UI shows "tool run_command is not enabled for bot" | ui-flows screenshot |
| Stop mid-run: Stop appears, click ends the run, header says "Stopped" | ui-flows |
| Model switch: picker change sends `PUT /api/threads/<id>` | ui-flows |
| Bot create, edit (instructions, tools), delete from the UI; files `bots/<id>.json` change | ui-flows |
| Artifact save, update, revert, render with CSP sandbox, delete | smoke (API) |
| Memory: remember, shown in new thread, forget | smoke (API) |
| Session search | smoke + ui-flows |
| Schedule add, Run now (reply), pause, delete | smoke + ui-flows |
| Notifications, mark read; Inbox opens and closes with Esc | smoke |
| Theme toggle in Settings sets `data-theme`, persists, both themes render | ui-flows |
| Forged-Origin POST refused (403), bad Host refused (403), `..\` path on /api/file refused (403) | smoke |
| Keyboard only: Tab reaches the composer, Enter sends, reply appears | smoke |
| 1440x900 and 390x844, dark and light: load with no JS errors | smoke |

## Not tested
- Live reload: it reloaded my page twice while the design job edited `public/` (that is why the tests block it). Not asserted as a feature.
- OpenCode engine (`opencode-builder` bot): needs the OpenCode server. Not run.
- Real model switch answers (a different model replying): only the request was checked.
- Approvals tab badge: the pending approval showed "Approvals 1" in the screenshot. An earlier assertion flagged it empty, which was a timing race in my test, not a bug.

## Notes on my own mistakes (so nobody trusts a stale number)
- At 07:20 my `explore.js` clicked "Save settings" in the live UI. That changed `accent` in `settings.json`. I restored `accent` to `#3dd6c6` at 07:33. Nothing else in settings changed.
- Smoke had a bug (`fails is not defined`) from a bad edit at ~07:29; fixed at 07:31.
- Smoke can take 3.5-4 minutes when other jobs hold the model (it was 100 s when the model was idle). The 3-minute target needs an idle model.

## Run log
- Run 1 (07:02): smoke 25/34. The whole UI was dead: `app.js:234 $('#btn-bell').onclick` threw because the new `index.html` had no `#btn-bell`. 16 controls dead, 5 broken. Fixed by the design job within 15 minutes.
- Run 2 (07:44-07:50): smoke 34/34, ui-flows all pass.

- Run 3 (07:58-08:01): the backend restarted at 07:57:47 while my smoke ran (connection refused, 31/34); re-run after it came back: smoke 34/34 in 58 s, ui-flows pass. The default engine became opencode between runs 2 and 3, which exposed findings A, B, C. After my theme step once failed it left 	heme: light in settings.json; I put it back to dark and ui-flows now restores theme and accent at the end.

- Re-run 2 (08:12): smoke 34/34 in 55 s, ui-flows pass. Findings A (Approvals badge), B, C and #1, #2 unchanged: no edits to public\ after 08:00, none to opencode.js after 07:57.
- Re-run 3 (08:24): smoke 34/34 in 62 s, ui-flows pass. No file under public\, server.js or engines\ changed since 08:04, so all findings (#1, #2, A, B, C) are unchanged and still open.
