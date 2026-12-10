# Skills written for the Studio programme

Written 2026-12-07. Eight skills, each in `C:\Users\awill\.kiro\crew\skills\<name>\` and copied to `C:\Users\awill\.claude\skills\<name>\` (OpenCode reads that folder). Each folder has a `SKILL.md` (inputs, steps, output, how it fails) and one small Node script with no new dependencies.

Test method: every skill ran once against Studio as it is now (live 4321, 4400, 4477). Reads and GETs only. The one exception allowed by the brief: `qa\smoke.js` ran on the live Studio (it creates and removes a test bot and threads; 34 of 34 passed). No Studio code or data was changed. Results are under `notes\skill-tests\<name>\`.

## The skills

| Skill | Purpose | Merged from | Test verdict | Evidence |
|---|---|---|---|---|
| `studio-committee-review` | Blind 3-reviewer committee (criteria auditor, adversary, user proxy), JSON verdicts, quorum 2 of 3, unanimous for security, planted defect, never overrides a red gate. Tally is done by code. | R3 S3 `committee-review`; R1 `committee-review`; R4 `committee-review`; R5 `studio-committee-review` | **Engine tested, reviewers not.** 6 fixture rounds gave the expected decision each time: red gate stops (REVISE), good round ACCEPT, plant missed by all INVALID, a reviewer who accepts the plant makes the round INVALID, security round with a blocker REVISE, security round at 2 of 3 REVISE. Round A used the real failing verdict of the input-gate audit, so the real gate stopped it. No live reviewer agents were launched, so the reviewer briefs are untested. | `notes\skill-tests\studio-committee-review\<A..F>\committee-verdict.json` |
| `studio-input-gate-audit` | Prove input gates deny what they must, allow what they must, and run on the live path. Includes the bypass hunt (corpus of variants and false-positive controls). | R3 S1 `input-gate-audit`, S7 `bypass-corpus-hunt`; R1 `input-validation-audit`; R5 `studio-input-validation`; R6 `permission-scope-audit` (corpus part) | **FAIL**: 35 probes, 12 fail. Misses: `git branch -D`, python and node delete calls, `Move-Item -Force`, `cd ..`, forward-slash UNC, `$env:` paths, `gh pr merge`. False positives: any command with `http://`. Missing security headers. Matches R3's predictions. 4 groups listed as not probed (write routes, OpenCode events). | `notes\skill-tests\studio-input-gate-audit\verdict.json`, `table.md` |
| `studio-post-run-verify` | Check a finished run from outside the agent: end state, scope, secrets, tests, claims against tool records, negative control, tamper test, evidence bundle. | R3 S2 `post-run-verify`, S8 `evidence-bundle`; R1 `post-run-validation`; R5 `studio-post-run-validation` | **UNPROVEN** on a good thread (`b1ff49c5f8`, wrote `approved.txt`): PG1, 2, 3, 5, 5b, 6, 8 PASS; PG4 (tests in a clean checkout) not run because the run changed no code. **FAIL** on thread `04652130ca`: state `stopped` (the known reload bug). Tamper test passes: removing tool records makes the script exit 1. | `notes\skill-tests\studio-post-run-verify\verdict.json`, `...-stopped\verdict.json` |
| `studio-ui-run` | Smoke suite plus a read-only crawl at three viewports (console errors, banned strings, unnamed controls, sideways scroll, pinned composer), then the scripted user session on a scratch Studio. | R4 `studio-ui-run`; R3 S4 `ui-acceptance-run`; R1 `studio-ui-test-run`, `comp-diff`; R5 `studio-ui-test-run`; R6 `browser-reconnect-test`; R2 `ui-resilience-run` | **FAIL**: smoke 34 of 34 pass. Crawl: 6 of 16 checks fail. The page text shows "undefined facts" (Memory used) at all three sizes. The composer is 585 to 717 px above the bottom on the new-chat screen (criterion 2 wants 24 px or less). Step 4 (scripted session on a scratch Studio) is written in the skill but not built yet. | `notes\skill-tests\studio-ui-run\verdict.json`, `home-*.png`, `smoke-output.txt` |
| `studio-quality-gates` | Headers and CSP, design tokens, accessibility basics (24 px targets, focus, 320 px reflow, axe when supplied), performance budgets. Budgets in `budgets.json`. | R4 `a11y-gate`, `perf-gate`, `csp-and-headers-check`, `design-token-audit`, `state-matrix-review` (state matrix not built) | **FAIL**: 13 checks, 6 fail, 1 unproven. No CSP or other security headers on any route. 3 raw colour lines and 33 off-scale px values in `style.css`. 2 of 59 controls under 24 px. Pass: first paint 44 ms, 141 KB over 22 requests, 456 DOM nodes, focus ring, 320 px reflow. axe-core is not installed, so WCAG rules beyond the basics are UNPROVEN. | `notes\skill-tests\studio-quality-gates\verdict.json`, `qg-*.png` |
| `studio-chaos-recovery` | Part A: read-only audit of run and thread state against the engine (stuck runs, zombie approvals, unresolved sessions). Part B: fault injection on scratch ports only, with a guard that refuses live ports. | R2 `studio-chaos-run`, `event-log-audit`, `restart-recovery-check`, `sse-reconnect-probe`, `run-state-oracle`; R1 `state-reconciliation-check`, `approval-flow-check`; R6 `approval-reconcile-check`, `lab-opencode-fake-model` | **FAIL** (part A): 9 checks, 1 fail, 1 unproven. 30 threads open, 23 sessions resolve, no stuck runs, no zombie permissions. SA6: 4 threads ended with no reply and no recorded error (the failed "Reply with one word: ok" threads). The guard refuses port 4400 and accepts 4391. Part B (SA9) not run: it needs the lab in `R2-evidence\lab-scripts`. | `notes\skill-tests\studio-chaos-recovery\verdict.json` |
| `studio-criteria-first` | Plain-word numbered criteria, a test per criterion seen red first, frozen criteria, and every flagged failure or post-mortem row turned into a regression test. | R3 S5 `criteria-first-slice`, S6 `failure-to-regression`; R4 `postmortem-replay` | **FAIL** on `PLAN-studio-v2.md`: 26 criteria parse, all decidable, none judge the model; 0 of 26 have a tagged test (`[C<n>]`) in `studio\qa`. Red report, regression index and freeze not yet made (UNPROVEN). | `notes\skill-tests\studio-criteria-first\verdict.json` |
| `studio-engine-probe` | Read-only probe of OpenCode, Cognee, the model server and Studio; versions; route drift against a baseline; model name served. Never judges answers. | R2 `opencode-engine-probe`; R5 `opencode-api-probe`, `opencode-source-audit` (re-read step), `harness-capability-audit`, `local-model-readiness`; R6 `sandbox-capability-check` (not built) | **PASS** on the second run (7 of 7). The first run was UNPROVEN because it only wrote the baseline. OpenCode 1.19.6, 162 routes, Cognee 1.6.12, `habaneropowder` served by Ollama. | `notes\skill-tests\studio-engine-probe\verdict.json`, `baseline.json` |

## Dropped or folded, and why

| Proposal | Decision | Reason |
|---|---|---|
| R3 S8 `evidence-bundle` | Folded into `studio-post-run-verify` (step PG8) | The bundle and tamper test only make sense next to the checks that produce evidence. |
| R3 S7 `bypass-corpus-hunt` | Folded into `studio-input-gate-audit` | Same corpus and same script; a second skill would duplicate it. |
| R1 `approval-flow-check`, `state-reconciliation-check`; R6 `approval-reconcile-check`; R2 `restart-recovery-check`, `sse-reconnect-probe`, `event-log-audit`, `run-state-oracle` | Folded into `studio-chaos-recovery` | One state machine, one lab. `event-log-audit` waits for the event log to exist (R2 design). |
| R4 `design-token-audit`, `csp-and-headers-check`, `a11y-gate`, `perf-gate` | Merged into `studio-quality-gates` | One command, one budget file, one verdict. |
| R4 `state-matrix-review` | Dropped for now | Needs baseline screenshots of every component state; the new front end does not exist yet. Revisit when it does. |
| R1 `comp-diff` | Folded into `studio-ui-run` (layout regions only) | Pixel compare to hand-made comps is brittle. |
| R1 `worktree-task-runner` | Dropped | Studio has no worktree feature yet. Write it with the feature. |
| R1 `notification-check` | Dropped | No notification feature yet; test it in `studio-ui-run` when it is built. |
| R1 `frontier-teardown-refresh` | Dropped | It is a scheduled re-read of vendor docs. A cron job with `kirocrew-dev` tools covers it better than a skill. |
| R5 `session-adapter-fixture`, `scheduler-job-safety` | Dropped for now | The features they test are not built. |
| R6 `sandbox-capability-check` | Dropped | One-off fact finding; its result is in `R6-gap-probes.md`. |
| R5 `opencode-source-audit`, `harness-capability-audit` | Reduced to step 3 of `studio-engine-probe` | The drift check tells you when to re-read; the re-read itself is a task, not a procedure. |
| R3 `committee-review` vs installed `llm-council`, `best-of-n` | Kept, uses `llm-council` | `llm-council` is cross-vendor debate with no quorum rules, planted defect or gate lock. The committee skill calls it for security and release rounds. `best-of-n` is not used for gating. |
| Anything covered by `serennovas-plan-grill`, `serennovas-trivalidate`, `web-verify`, `frontend-design-workflow` | Not rewritten | Plan review, claim proof and one-off screenshots are covered. `studio-ui-run` is the repeatable suite, not a replacement for `web-verify`. |

## What the tests found in Studio today (real, not fixtures)

- No CSP or other security headers on any route.
- Deny list misses 9 command forms and blocks any command containing `http://`.
- New-chat screen shows "undefined facts" and the composer is not pinned.
- Four failed runs leave no reply and no recorded error. One thread is `stopped` after a restart.
- 0 of 26 criteria in `PLAN-studio-v2.md` have a test.

## Not checked, and risks

- The committee's reviewer briefs were not run with live agents; only the tally and the planted-defect rule were tested (fixtures).
- `studio-ui-run` step 4 and `studio-chaos-recovery` part B need a scratch Studio and the R2 lab; not run.
- axe-core was not installed (the brief forbids changes to Studio), so the full WCAG scan is UNPROVEN.
- `post-run-verify` PG4 (clean-checkout tests) was not run: the sample run changed no code.
- The smoke suite ran on the live Studio as allowed; it created and removed its own test data.
- The copies in `C:\Users\awill\.claude\skills\` are plain copies; edit the Kiro folder and copy again.
