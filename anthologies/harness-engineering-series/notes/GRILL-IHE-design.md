# Grill and trivalidation: Studio IHE design plan

Date: 2026-12-06. Reviewer: Gatekeeper (report only). Method: `serennovas-plan-grill` and `serennovas-trivalidate`, adapted (evidence is a local branch, not `origin/develop`; tables allowed).

## Commit read

- Repo `F:\Programming\alonzo-anthologies`, branch `mac-studio-split`, HEAD `4088df66514cd91e08757b7327de8a1d41c07c95` ("studio UI: IHE plan ... pick A"). Plan files are at that commit; the working tree has other uncommitted edits (`engines/opencode.js`, bots, `.gitignore`), which I read only where noted.
- Studio live at `http://127.0.0.1:4321` (GET and screenshots only). `public/` is the OLD UI; it was not rebuilt, as DESIGN.md says.
- Product docs read 2026-12-06 (links in the Trivalidation table).
- Already built? No. The plan is design only. Backend facts below are "today" premises, checked in `server.js` and `engines/opencode.js`.

## Goal in one sentence

A Studio UI whose centre is the agent run, used beside VS Code or Kiro IDE, with no IDE jobs and no app ecosystem, good enough to rank with the frontier harness UIs.

## Verdict on the plan in short

The direction is right (run in the centre, hand code to the IDE, no Apps). Cockpit is the right concept of the three. But the plan has real faults that the build would hit at once:

1. The data the Cockpit shows (plan, step state, file changes, tests, "up next", run state) does not exist in either engine today. The concept was drawn from imagined data.
2. Rank-4 job J4 (start a run) has no control in the concept. Rank-8 J8 (find) has no search box. README says every top-five job has a fixed place; that is false.
3. The cross-run approvals queue rests on a route (`/api/approvals`) that does not exist. Approvals today live inside one request's stream.
4. Three BENCHMARK claims are false against current docs (Kiro 1.0 already has the Cockpit layout; "nobody shows context/usage"; "every leader with a terminal is an editor").
5. The concept is dark only and has no 390 layout. The "light" baseline screenshots in `pass-0-baseline` are byte-identical to the dark ones, so light was never tested.

## Premises

| # | Premise (load-bearing) | Verdict | Evidence |
|---|---|---|---|
| P1 | J1 to J10 are harness jobs, ranked right, none an IDE job in disguise | **false** | J6 as written ("review a run's changes") is hunk review in the concept (Accept hunk / Revert, already caught). Rank: J4 sits 4th but every run starts with it, and the concept has no control for it. See jobs table |
| P2 | `vscode://file/<path>:<line>` is a real scheme | **true** | VS Code docs "Opening VS Code with URLs": `vscode://file/{full path}:line:column`, example uses `c:/myProject/package.json:5:10` (forward slashes). Plan must convert `F:\x` to `F:/x` and percent-encode |
| P3 | `kiro://file/<path>:<line>` opens a file at a line | **not checkable** | Registry on this machine: `HKCU\Software\Classes\kiro\shell\open\command` = `Kiro.exe --open-url -- "%1"` (checked). Kiro docs say nothing about `kiro://file`. A third-party advisory describes a `kiro://` URI handler with other authorities ([gist](https://gist.github.com/usualdork/dc8e708eff0047a244f174d5cfa2b4ff)), so the scheme is live, not proven for `file`. Proof: one click test, `Start-Process "kiro://file/F:/Programming/alonzo-anthologies/README.md:3"` |
| P4 | A cross-run approvals queue can use "the existing `/api/approvals` route" (BENCHMARK J2) | **false** | `server.js` routes: settings, tools, models, health, notifications, engines, search, file, projects, schedule, bots, threads, artifacts. No approvals route. Approvals are `o.send('approval_request', ...)` inside one live request (lines 166 to 183) plus `notify('approval', ...)`. A queue across runs needs a server-held registry |
| P5 | "Neither leader shows plan and steps in one view" (J1 better) | **false** | Kiro 1.0 Agent Focus Mode: chat in the centre, sessions on the left, specs and diffs in a right panel, parallel sessions ([Kiro 1.0](https://kiro.dev/docs/ide/whats-new-v1/)). That is Cockpit's layout |
| P6 | Nobody shows model, context and usage well (J7 better) | **false** | Zed shows tokens beside the profile selector and auto-compacts ([Zed agent panel](https://zed.dev/docs/ai/agent-panel)). Claude Code desktop has a usage button with context window and session usage ([Anthropic](https://claude.com/blog/claude-code-desktop-redesign)). Studio's edge is only the home-model numbers (tok/s, local load) |
| P7 | "Every leader that builds terminal/tree/search is an editor already; Studio is not" | **false** | Claude Code desktop added an integrated terminal, in-app file editor and diff viewer and is not an editor product (same Anthropic post). The owner's rule (do not rebuild IDE jobs) stands as an owner decision, not as something leaders prove |
| P8 | In A the run is the visual centre | **true at 1440, false at 390** | `measure.json`: centre 47%, midX 698. At 390 the grid `56px 300px 1fr 400px` needs 756 px; my render of `A-cockpit.html` at 390 shows rail and runs list only, inspector and centre clipped |
| P9 | Engines give Studio plan, steps, changes and tests for J1 | **false today, not checkable for OpenCode** | `engines/opencode.js` maps only `delta`, `tool_call`, `tool_result`, `approval_request`, `usage` (`step-finish` tokens), `error`. No plan, no changed-file list, no run state. The direct engine has no plan concept. Whether OpenCode emits a todo list event is not checked here; proof: read one real `/event` stream |
| P10 | `opencode://session/<id>` is a working deep link (BENCHMARK) | **not checkable (contested)** | The [changelog](https://opencode.ai/changelog) says it works. Newer issues say Desktop has no session deep link ([#44167](https://github.com/anomalyco/opencode/issues/44167), [#55106](https://github.com/anomalyco/opencode/issues/55106)). Nothing in the pick rests on it; drop it from BENCHMARK |
| P11 | "Every job in the top five has a fixed place you can find without a click" (concepts README) | **false** | Concept A has no New run control (J4) and no search (J8). J5 "needs me" is a pill that only says a number |
| P12 | The baseline screenshots cover dark and light | **false** | `pass-0-baseline/*-dark.png` and `*-light.png` have equal byte sizes for 12 of 14 pairs (e.g. bots 80623 / 80623). My live shot with `?theme=light` at 1440 also rendered dark. Theme is a setting (`settings.theme`) read by `app.js`; `shoot.js` assumes a `?theme=` override |
| P13 | tok/s, context fill and local share are obtainable | **true for direct, partial for OpenCode** | `server.js`: `ctxMax()` reads `/api/ps`; usage record has `prompt_eval_count`, `eval_count`. OpenCode `step-finish` gives token counts, no duration, so tok/s must be timed by Studio. "Paid share" is always 0 on a home-model-only setup |
| P14 | DESIGN/BENCHMARK point to `UI-NEEDS.md` for backend asks | **false** | File does not exist in `studio/` |

## Jobs (attack: real? ranked right? IDE in disguise?)

| Job | Verdict | Reason |
|---|---|---|
| J1 Watch a run | **change** | Keep as #1. Benchmark claim "better" is false (P5): Kiro's Agent Focus has the same layout. Restate: "same layout, but one run model for any engine". Needs a RunModel (revised plan R-data). Add detail levels (Claude Code has Verbose / Normal / Summary) |
| J2 Approve or reject | **change** | Keep as #2. Needs the approvals registry (P4). Warp's mailbox with Complete / Request / Error types and desktop alerts is the real benchmark ([Warp](https://docs.warp.dev/agents/capabilities/agent-notifications/)); fold J5's "which runs need me" into J2 |
| J3 Steer or stop | **keep** | Stop exists (`/session/<id>/abort` in the OpenCode adapter). Steer needs a backend message-while-running path. Do not show a Steer button for an engine that cannot do it |
| J4 Start or resume | **change** | Move to #2 by frequency (every run begins here). Add the New run control (bot + repo + prompt), key `N`. Missing from the concept (P11) |
| J5 Parallel runs | **change** | One home model on one GPU serialises work; parallelism is mostly several runs waiting on you. Reduce to "runs list with state dots and a needs-you filter". No tiles, no worktree UI |
| J6 Review changes | **change** | Not hunk review (IDE). Keep: changed-file list (path, +/-), test result, "Open in IDE" per file, and a run-level Undo (Cline's Restore is a harness job, and its Compare opens the IDE diff viewer, see [Cline checkpoints](https://docs.cline.bot/core-workflows/checkpoints)). The live UI already has "Revert to this". Define "accept the run" as: mark reviewed, nothing else |
| J7 Model vitals | **change** | Keep. Cut "Paid %" (always 0 here). Show: model, state (loaded / loading), context fill, tok/s, engine reachable |
| J8 Find past runs and artifacts | **change** | Keep. The concept has no search. Add one search field in the runs list header and Ctrl+K, over runs and artifacts only (`/api/search` exists) |
| J9 Manage a bot | **change** | Keep. Memory goes through a provider interface so Cognee can replace `remember` (see Engine and Cognee) |
| J10 Schedule | **keep** | `/api/schedule` exists. Low rank is right |
| J11 (add) Stack health | **add** | Attack found it: when Ollama or `opencode serve` is down the run just errors (`/global/health` check in the adapter). The user's goal list has home-stack alerts as a key result. One status dot with a reason in the model strip |
| J12 (add) Told when away | **add** | Warp and Zed both notify when an agent finishes or waits. `/api/notifications` exists. Browser Notification plus tab title count |

## Regions (does each have a job? is it IDE-like?)

| Region | Verdict | Reason |
|---|---|---|
| R1 Rail | **change** | Labels "Run / Bot / Sch / Art / Set" are clipped words, not icons. Icons with `aria-label` and hover labels (already forced fix 3). Remove a second "Art" path: rail Artifacts = all artifacts (J8); inspector Artifacts = this run's |
| R2 Runs list | **change** | Add New run, search, filter (needs me / running / done / failed), group by repo. State dots must carry text for colour-blind users |
| R3 Bots list in left column | **cut: duplicate** | A second bot picker, which the plan itself cut elsewhere. Bot is chosen in New run; bot pages live under rail Bots |
| R4 Run header / instruction | **keep** | J1 |
| R5 Plan card | **change** | Show only if the engine supplies a plan. Mock text is inconsistent ("5 steps", list says "step 7"). Never show a count the backend does not have (the README already says this about B's progress bars) |
| R6 Step cards | **change** | Keep. Tool name, args, result collapsed by default, file chips open in IDE. Add detail level toggle. Live UI already renders tool call and result; reuse it |
| R7 Inline approval | **keep** | J2 |
| R8 "Up next" line | **cut: unneeded** | No engine emits a prediction. Replace with a derived state line: running tool X / waiting for you / idle / failed: reason |
| R9 Composer (Steer, Stop) | **keep** | J3. When idle it becomes "Continue this run" |
| R10 Inspector: Changes | **change** | Summary list plus Undo and Open in IDE (J6). No diff body. If a tiny preview is wanted, read-only, max 8 lines, never accept/reject |
| R11 Inspector: Approvals | **keep** | J2 queue |
| R12 Inspector: Artifacts | **keep** | Scope: this run |
| R13 Inspector: Memory | **change** | Today `remember` facts; later Cognee. Show what was recalled for this run plus facts written, not a global count |
| R14 Top bar | **change** | Cut the "Run 4 running" pill (duplicates the list) and "dark" (already forced fix 4). "N runs need you" becomes a button that opens the queue. Keep repo breadcrumb with Open in IDE |
| R15 Model strip | **change** | See J7. Cut "Cognee memory 14 facts" (no such number from Cognee as a stable count) |
| R16 Schedule page | **keep** | J10 |
| R17 Bot page | **keep** | J9 |
| R18 Settings | **keep** | Needed: engine, model, IDE choice, theme. Not a job in the list; add to J9/J11 scope |

## Concept pick

| Item | Verdict | Reason |
|---|---|---|
| Pick A Cockpit | **keep, with conditions** | Scored on jobs below, A wins on J1 to J4, J6 to J10, B wins J5, C loses J2/J8. A did not win on looks. Caveats: the three concepts differ little in data model, and C was drawn without an approvals surface, so it was always going to lose J2. A matches Kiro 1.0 Agent Focus, which is fine (proven layout) but removes any claim of novelty |
| Fix 1 (diff to change summary) | **keep** | Plus run Undo |
| Fix 2 (fill the 384 px empty band by expanding the plan) | **change** | Wrong fix: it fills space with data the engine lacks. Right fix: timeline anchored to the bottom and following new steps, content max width, a real idle state, and the inspector scrolling its own content. Dead space is allowed only as gutter |
| Fix 3 (rail icons) | **keep** | |
| Fix 4 (cut dark pill) | **keep** | |

Scoring of the three (J = job place on screen without a click; 0 none, 1 hidden behind a click or palette, 2 fixed place):

| Job | A | B | C |
|---|---|---|---|
| J1 | 2 | 1 (split over two columns, below a strip) | 2 |
| J2 | 2 | 2 | 1 |
| J3 | 2 | 1 | 1 |
| J4 | 0 (add control) | 0 | 1 (palette) |
| J5 | 1 | 2 | 0 |
| J6 | 1 | 1 | 0 |
| J7 | 2 | 1 | 1 (floating card overlaps) |
| J8 | 0 (add) | 0 | 1 (palette) |
| J9, J10 | 1 | 1 | 1 |

## Dead space check

| Viewport | Theme | Finding |
|---|---|---|
| 1440 | dark | Concept A: centre empty from y 380 to 760 (384 px per `measure.json`); inspector empty below the diff (y 300 to 870). The live old UI still has a large white pane on the right in the sessions view (my screenshot) |
| 1440 | light | Not designed. Concept CSS has dark tokens only. Old-UI light screenshots are dark (P12). Unproven |
| 390 | dark | Concept A at 390 clips to rail plus runs list; inspector invisible; strip text cut ("41" at the edge). Unproven for any other screen |
| 390 | light | Not designed |

## Plan acceptance claims: can each fail?

| Claim | Can it fail? | Fix |
|---|---|---|
| README "run is the centre" | Yes: centre share and midX in `measure.json` | Keep, repeat at 1024 and 390 (at 390 the run is the whole screen) |
| "No dead space" | Yes, and it failed | Measure: no empty vertical band over 120 px inside the centre column while a run has at least 3 steps; the idle state fills with recent runs |
| "Every top-five job has a fixed place" | Yes, and it failed (P11) | Test: for each job a named control is visible at load, by `data-job` attribute |
| "Approvals never hidden" | Weak: pill count only | Test: with two runs waiting, the top bar button shows 2, and the queue lists both with run name and the command |
| "No IDE jobs" | Weak | Test: no element with accept/reject on a hunk, no editable text area for file content, no file tree; grep the DOM |
| Deep links work | Not stated | Test: link builder unit test for `F:\a b\c.js` (backslashes, space, line); one manual click for each IDE |
| Theme and width | Not stated | Test: screenshots at 1440 and 390 in dark and light with hashes that differ between themes (P12 trap) |

## Engine to OpenCode events and memory to Cognee: what breaks

- Event vocabulary. Studio's stream carries `delta`, `tool_call`, `tool_result`, `approval_request`, `usage`, `error`. The Cockpit needs `run.state`, `step.start/end` (with id), `plan.update`, `file.change` (path, added, removed), `test.result`, `approval.resolved`. Direct and OpenCode adapters must both emit these; the UI reads only these. Build a reducer (events to RunModel) and test it with recorded streams from both engines.
- OpenCode opens one `/event` stream per turn today. A live runs list needs one long-lived stream or polling, filtered by `sessionID`. Session ids replace Studio thread ids in the list.
- Approvals today are an in-memory promise per request (`server.js` 174 to 183). A page reload or a second tab loses them. Registry: `{id, run, tool, args, created}` with GET list, POST resolve; OpenCode's permission reply goes through the registry.
- tok/s: OpenCode gives tokens per step, not time. Time the step in Studio.
- Changed files: neither engine reports them. Options: the tool result (`write_file` returns path and bytes today), plus `git status --porcelain` in the repo after a run (read-only, run by the server). This is not code search or a git panel; it is a run summary.
- Memory: UI talks to a provider `{ list(bot), recall(run), write, forget }`. Today it reads the `remember` store; later Cognee. Do not show counts that Cognee does not give.
- Deep links to OpenCode sessions: do not build (P10).

## Trivalidation (design claims)

Commit read: `4088df6` on `mac-studio-split`. Induction is not applicable except where noted.

| # | Claim | Verdict | Contradiction | Contrapositive | Cases | Evidence |
|---|---|---|---|---|---|---|
| T1 | VS Code opens files by `vscode://file/<path>:<line>` | true | assumed false; docs list it | an Insiders build uses another prefix | stable and Insiders; both documented | [VS Code docs](https://code.visualstudio.com/docs/editor/command-line) |
| T2 | Kiro opens files by `kiro://file/<path>:<line>` | not checkable | no doc found | registry shows the protocol is registered | handler exists; `file` authority unproven | registry key (checked), [Kiro 1.0 notes](https://kiro.dev/docs/ide/whats-new-v1/) silent |
| T3 | Studio needs no diff-open scheme | true | searched VS Code URL list: no diff URL | Cline Compare opens the IDE's own diff viewer, same hand-off | VS Code, Kiro | VS Code docs list; Cline checkpoints doc |
| T4 | A cross-run approvals queue can use an existing route | false | `server.js` routes have none | the in-stream event cannot outlive the request | direct and OpenCode both per-request | `server.js` 166 to 183 |
| T5 | Kiro and Cline show approvals in one place; Studio adds a queue | true | Warp mailbox, Kiro 1.0 prompts exist | Studio queue is more than inline only | all four products | [Warp](https://docs.warp.dev/agents/capabilities/agent-notifications/), Kiro 1.0 |
| T6 | Cursor judges parallel runs automatically | true | read changelog 2.2 | n/a | judging runs after all finish | [Cursor 2.2](https://cursor.com/changelog/2-2) |
| T7 | Claude Code desktop filters sessions by status/project/env and auto-archives on PR merge | true | read post | n/a | n/a | [Anthropic](https://claude.com/blog/claude-code-desktop-redesign) |
| T8 | Zed has hunk-level accept/reject in a multibuffer | true | read docs | n/a | multibuffer and single-file review | [Zed agent panel](https://zed.dev/docs/ai/agent-panel) |
| T9 | Cline checkpoints with Compare and Restore | true | read docs | Compare uses the editor's diff viewer | restore files / task / both | [Cline](https://docs.cline.bot/core-workflows/checkpoints) |
| T10 | Kiro has hunk review, hooks, steering, permissions | partly checked | permissions and agent-first layout confirmed; hunk-level review not re-read | | | Kiro 1.0 notes. Cursor 8 parallel agents, tiled layout, Codex, Conductor claims: not re-verified by me |
| T11 | No leader shows plan plus steps in one view | false | Kiro Agent Focus puts specs beside chat | | | Kiro 1.0 notes |
| T12 | Nobody shows model/context/usage well | false | Zed token display, Claude Code usage button | | | Zed docs, Anthropic post |
| T13 | Every leader that builds terminal/tree is an editor | false | Claude Code | | | Anthropic post |
| T14 | A: run is the centre | true at 1440 | measure.json | Steer, Stop, Approve inside `.center` | 1440 true, 390 false (render) | `measure.json`, my 390 shot |
| T15 | A has no region without a job | false | R3, R8 (and duplicate Art) have none | walk every element back to J1 to J10 | | `A-cockpit.html` |
| T16 | A has no IDE job after the 4 fixes | false | fix 1 removes hunk buttons; but "Accept the run" is undefined and the 8-line diff is not specified | | | README; revised R10 |
| T17 | Every top-five job has a fixed place | false | J4 none | | J1, J2, J3, J5 yes; J4 no | `A-cockpit.html` |
| T18 | Cockpit beats B and C on the jobs | true | score table above (J-place scoring) | | J1 to J10 | this file |
| T19 | Mock data does not ship | true | grep of `public/` for "Add OpenCode adapter": none | | | not re-run by me; DESIGN states it, README of concepts says so; unchanged `public/` |
| T20 | Direct engine gives tok/s and context fill | true | `ctxMax()`, `eval_count` | | direct only; OpenCode partial | `server.js` |
| T21 | OpenCode gives plan/steps | not checkable | adapter maps none today | proof: read a real `/event` stream | | `engines/opencode.js` |
| T22 | `opencode://session/<id>` works | not checkable | contested by newer issues | | | changelog vs issues #44167, #55106 |
| T23 | Light and dark were both screenshot | false | | identical byte sizes | | `pass-0-baseline` |

## Locked decisions (treat as settled)

- 2026-12-06: Studio is used beside an IDE; no editor, tree, git, terminal, code search (owner ruling).
- 2026-12-06: No Apps section (owner ruling).

## Open decision

None for the owner. The evidence settles the rest. The Kiro click test (T2) is a 10-second action only the owner's machine can do; the plan builds the Kiro link behind a setting and defaults to VS Code until it passes.

## Working defaults (owner can override)

- IDE default: VS Code. Kiro option enabled after the click test passes.
- Run Undo: shown only when the repo is a git repo with a clean tree at run start; implemented by the server, not the UI. Otherwise hidden.
- Both themes in v1 via tokens; light is built and screenshot-tested, not deferred.
- "Paid share" hidden unless a non-local model is used.

## Reported, not added

- Tiled panes, judging and worktree UI (Cursor, Conductor). Not for one home GPU.
- Opening sessions in the OpenCode desktop app via deep link (contested).
- Kiro `kiro://` handler had a reported security flaw (third-party advisory); Studio only builds links and never parses `kiro://` input.

## Rounds

One round. Stopped because the second round would only re-attack rows changed above, and none of them rests on a new premise. Checked from sources: VS Code, Kiro 1.0, Zed, Claude Code, Cursor 2.2, Cline, Warp, OpenCode changelog and issues. Not re-verified: Codex, Conductor, Cursor 2.0/3.x layouts, Kiro hunk review.

## Pre-mortem

Most likely reason the owner opens the built Cockpit and calls it bad: the centre and the inspector are mostly empty or placeholder, again. The mock was drawn with a plan, file changes and "up next" that no engine supplies. With the direct engine a real run is a flat list of tool calls and a final message, so the Plan card, Changes tab and "Up next" line render blank or invented. That gives the same "dead area" complaint the old UI got, in a new frame. Second most likely: it breaks at 390 or in light mode, which were never drawn.

Prevention (in the plan below): design from a recorded real run first; every region has a useful empty state; build the reducer before the pixels; screenshot gates in 4 combinations.

## Counts

Items attacked: 44. keep 14, change 17, add 11 (J11, J12, A1 to A9), cut 2 (R3, R8). Premises: 14. True 2 (P2, P13 partly). Split 1 (P8: true at 1440, false at 390). False 9 (P1, P4, P5, P6, P7, P9, P11, P12, P14). Not checkable 2 (P3, P10). Trivalidation rows: 23. True 11, false 8, not checkable or partly checked 4.

## Revised plan (build from this)

Original numbers kept; new items at the end.

### 0. Order (cheap checks first)

1. Record two real runs (one direct, one OpenCode) as event logs under `studio/evidence/`. Build the RunModel reducer and fixtures from them. This is the data contract (A5).
2. Click-test `kiro://file/...` once (T2). Write the link helper with a unit test (A9).
3. Build the shell and tokens for both themes and 3 widths. Then regions in the order J1, J4, J2, J3, J6, J7, J8, J9, J10.
4. Screenshot gate (below) before calling anything done.

### 1. Jobs and rank

J1 Watch a run. J4 Start or resume a run (moved to second). J2 Approve or reject, here and across runs, including "needs you" (absorbs J5's need-me). J3 Steer or stop. J5 Runs list with state and filter (no tiles). J6 Run summary: changed files, tests, Open in IDE, run Undo, mark reviewed. J7 Vitals. J8 Find. J9 Manage bot. J10 Schedule. J11 Stack health. J12 Told when away.

### 2. Layout (CSS rules the designer builds from)

- Shell: top bar 44, strip 28 (collapses to one line at 390), main grid `56px | 280px | minmax(0,1fr) | 360px`. Inspector collapses to a drawer below 1180 px. Below 760 px: one pane at a time with a bottom tab bar (Runs, Run, Needs you, More). No horizontal scroll at any width.
- Centre: timeline column max width 820, centred in the free space; timeline bottom-anchored with a Follow toggle (Zed has the same idea); composer pinned. Idle or empty run: title, bot, repo, recent runs (5) and the start box. No blank band over 120 px.
- Inspector: tabs Changes, Approvals, Artifacts, Memory, each with an empty state that says what fills it and shows the last value (never blank).
- Tokens from `concepts/c.css` for dark; define a light set with the same names; contrast at least 4.5:1 for text, 3:1 for state dots plus text labels. Touch targets 44 px at 390 (approval buttons, tabs).
- Detail level toggle: Verbose / Normal / Summary for step cards (default Normal: tool name plus one-line result).

### 3. Regions (final)

R1 Rail (icons, labels, `aria-label`). R2 Runs list (New run, search, filter, group by repo). R4 Run header with repo breadcrumb and Open in IDE. R5 Plan card only when supplied. R6 Step cards. R7 Inline approval (Approve once, Always allow, Reject; always-allow writes `settings.alwaysAllow`). R9 Composer. R10 Changes tab. R11 Approvals tab. R12 Artifacts tab. R13 Memory tab. R14 Top bar (breadcrumb, needs-you button, nothing else). R15 Model strip. R16 Schedule. R17 Bot page. R18 Settings (engine, model, IDE, theme). Cut: R3, R8.

### 4. Data contract (A5 to A7)

- A5 Normalised events from both adapters: `run.state`, `step.start/end{id,tool,args,result}`, `plan.update` (optional), `file.change{path,added,removed}`, `test.result`, `approval.request/resolved`, `usage{tokens,ms}`. The reducer is pure and tested with recorded logs; UI reads only RunModel.
- A6 Approvals registry route: `GET /api/approvals`, `POST /api/approvals/<id>` (approve once, always, reject). The in-stream approval keeps working and registers into it. Replace the BENCHMARK sentence that says the route exists.
- A7 Empty and idle states for every region (text states what fills it).
- Changed files: tool results plus a read-only `git status --porcelain` after the run, by the server.

### 5. New items

A1 New run control (bot, repo, first message; key N; also from the empty state). A2 Search field in runs list and Ctrl+K (runs and artifacts only). A3 Responsive plan as in section 2 (390 and 1024 designed, not left to CSS luck). A4 Light theme tokens and a theme-aware screenshot script (fix `shoot.js` to set the setting, not a `?theme=` param, and assert the two themes' hashes differ). A8 Detail level toggle. A9 IDE link helper: `F:\a b\c.js` to `vscode://file/F:/a%20b/c.js:12`; `code --goto` fallback is not built (YAGNI). Unit test with backslashes, spaces, a line number, and the Kiro prefix. J11 status dot with reason (engine down, model not loaded). J12 browser notification and tab title count, off by default.

### 6. Acceptance (each can fail)

1. Per job J1 to J12 a control with `data-job` is visible at load or in the idle state; script lists the missing ones. Fails now for J4, J8.
2. DOM scan finds no hunk accept/reject, no editable file content, no file tree, no terminal.
3. With two fixture runs waiting, top bar shows 2, the queue shows both with the command, and Approve works from the queue for the run not on screen.
4. Reducer tests pass on both recorded logs; a run with no plan shows no Plan card and no invented count.
5. Screenshots at 1440x900 and 390x844 in dark and light (4 files), hashes differ by theme, no horizontal scroll, no empty vertical band over 120 px in the centre with 3+ steps, no text clipped at 390.
6. Link helper tests pass; one manual Kiro click recorded as evidence.
7. Old white pane gone: no element with a white background in dark theme.

### 7. Not checked

- OpenCode's real event stream for plan and todo (needs a recorded run).
- `kiro://file` (needs a click).
- Codex, Conductor, Cursor 2.0/3.x and Kiro hunk-review claims in BENCHMARK; they are not load-bearing for the pick.
- Studio's live app beyond one screenshot at 1440 and my shot at 390 of the concept.
