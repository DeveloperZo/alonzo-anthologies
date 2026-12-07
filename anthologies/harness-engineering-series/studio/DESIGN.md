# Studio DESIGN

Status: **plan only** (ruling of 2026-12-06: grill before build). Sections 1 to 5 are the plan under review. Tokens, type scale and component specs (section 6) are written after the reviewer's verdict, from the chosen concept. `studio/public/` has not been rebuilt; the only change there is the dev live-reload.

## 1. IHE: Integrated Harness Environment

An **IHE** is to an agent run what an IDE is to a source file. An IDE puts the file in the middle and arranges the tools that act on files around it. An IHE puts the **run** in the middle: what the agent was asked, its plan, each step and tool call, the changes and test results it produced, what it will do next, and the controls to steer or stop it. Around the run sit the things that feed or judge runs: bots, other runs across repos, approvals, memory, artifacts and the model's own vital signs. Studio is used **beside** an IDE (VS Code or Kiro IDE), never instead of one: when a run touches code, Studio shows the run's view of it and hands the real thing to the IDE.

### Anatomy (concept A, Cockpit)

```
+--------------------------------------------------------------------------------+
| Top bar: repo / run title / run state                        Approvals waiting |
+----+--------------+---------------------------------------+--------------------+
|Rail| Runs         | RUN (centre)                          | Inspector          |
|    | grouped by   |  instruction                          | tabs: Changes |    |
|    | repo, state  |  plan checklist (step states)         | Approvals |        |
|    | dots, filter |  step cards: tool, args, result,      | Artifacts | Memory |
|    |              |    files touched -> Open in IDE       |                    |
|    | Bots         |  approval card (inline)               |                    |
|    |              |  up next                              |                    |
|    |              |  composer: Steer  Stop                |                    |
+----+--------------+---------------------------------------+--------------------+
| Model strip: model | context fill | tok/s | local vs paid share | memory        |
+--------------------------------------------------------------------------------+
```

| Region | Job it serves (section 2) | Why the IDE does not do it better |
|---|---|---|
| Run (centre) | J1 watch, J3 steer/stop | The IDE's agent panels show one chat; they do not show plan, steps and next as one run object for any engine (direct or OpenCode) |
| Inline approval card | J2 | The decision belongs at the step that asked |
| Approvals tab + top-bar count | J2 across runs | No IDE shows approvals from runs in other repos |
| Runs list | J4 start/resume, J5 parallel, J8 find | The IDE is one repo per window |
| Inspector: Changes | J6 summary, hands off to IDE | Summary is run-scoped; the IDE does the hunks |
| Inspector: Artifacts | J8 | Artifacts are run outputs, not files |
| Inspector: Memory | J9 | Bot memory (Cognee) is not an IDE concept |
| Rail | navigation between regions | n/a: only routes to the regions above |
| Bots (list, bot page) | J9 manage bot | Bot instructions, tools, engine are harness config |
| Schedule (rail page) | J10 | Timers that start runs |
| Model strip | J7 | Home-model vitals and local vs paid share across all runs |

### How an IHE differs

- **From an IDE:** the IDE's centre is a file and its unit of work is an edit. The IHE's centre is a run and its unit of work is a step. The IHE has no editor, tree, terminal or git panel (section 4).
- **From a chat app:** a chat app's centre is a message list, and tool calls are decorations in it. In the IHE the plan and steps are first-class objects with state (pending, running, waiting, done, failed), approvals are a queue, runs are parallel and live, and the model's cost and speed are always on screen. The words follow: runs, steps, approvals, not threads, messages, apps.

## 2. Jobs, ranked

Ranked by how often the user does it times what it costs when the UI fails at it. Every nav item, panel and control names one of these; anything that names none is cut.

1. **J1 Watch a run work**: plan, steps, tool calls, changes, tests, what is next.
2. **J2 Approve or reject a risky action**, in this run and across runs.
3. **J3 Steer or stop a run mid-flight.**
4. **J4 Start or resume a run in a repo** with a chosen bot.
5. **J5 Run work in parallel** across bots and repos, and see which runs need me.
6. **J6 Review a run's changes** (summary here, hunks in the IDE) and accept the run.
7. **J7 See model vitals**: model, context fill, tok/s, local vs paid share.
8. **J8 Find past runs and artifacts.**
9. **J9 Manage a bot**: instructions, tools, engine, memory.
10. **J10 Schedule a run.**

Cut because no job names it: Apps (Discover, Library, Task Runner), the bot chips row as a second bot picker, the theme button in the top bar, the "Panel" button. Projects folds into J4 (repo picker on New run) instead of a page.

## 3. Benchmark

See `BENCHMARK.md` for who does each job best and whether Studio copies, beats, differs, or hands it to the IDE.

## 4. Not ours: the IDE does it

Studio never builds these. Each has a deep link instead.

| IDE job | Studio's hand-off |
|---|---|
| Edit code | Open file at line: `vscode://file/<abs path>:<line>` or `kiro://file/<abs path>:<line>` (IDE chosen in Settings) |
| File tree, open files | Open repo: `vscode://file/<repo abs path>` / `kiro://file/<repo abs path>` |
| Hunk-level diff review, staging | Studio lists the run's changed files with +/−; each opens in the IDE. A diff-open scheme is not documented for either IDE, so Studio opens the file and the IDE's own git view shows the diff |
| Terminal | none; the run's command output is shown as the step's result only |
| Git panel, commits, branches | none; the run summary names the branch |
| Global code search | none; Studio searches runs and artifacts only |

Scheme evidence: VS Code documents `vscode://file/{full path}:line:column` ([VS Code CLI docs, "Opening VS Code with URLs"](https://code.visualstudio.com/docs/editor/command-line#_opening-vs-code-with-urls)). Kiro is built on Code OSS ([Kiro docs](https://kiro.dev/docs/upgrade-guides/migrating-from-vscode/)); the installed Kiro registers `kiro://` on this machine (`HKCU\Software\Classes\kiro\shell\open\command` -> `Kiro.exe --open-url -- "%1"`) and its `resources\app\product.json` sets `"urlProtocol": "kiro"`, which is the same field VS Code uses for `vscode://`. Kiro's docs do not document `kiro://file/` itself; that it opens a file at a line is **not checkable** from docs and needs one click test (it opens the IDE, so it is left for the user or the build pass).

The element test for every IHE control: **is this a harness job the IDE does not do better?** If no, it is cut or becomes a deep link.

## 5. Concepts and the pick

Three concepts, real HTML rendered by Playwright at 1440 x 900 dark: `design-passes/concepts/A-cockpit.png`, `B-lanes.png`, `C-ledger.png`, rationale in `design-passes/concepts/README.md`. **Pick: A, Cockpit**, with four changes (README "Pick").

### Trivalidation of the pick

Evidence read: concept HTML and PNGs in `design-passes/concepts/`, DOM measures in `design-passes/concepts/measure.json` (run 2026-12-06), working tree of branch `mac-studio-split` at `bc583eb` plus uncommitted plan files.

- "In A, the run is the visual centre." → **true**. Contradiction: assume another region is wider or more central; `measure.json` gives A's centre 47% of width (rail 4%, runs 21%, inspector 28%), midpoint x=698 of 1440 (screen centre 720, 22 px off). Contrapositive: if the run were not the centre, the top-ranked controls (Steer, Stop, Approve) would sit elsewhere; in `A-cockpit.html` all three are inside `.center`. Cases: only one width (1440) is drawn, so the claim holds for the 1440 concept only; 390 is a build-time case.
- "A has no dead space." → **false**. Cases: centre column, `emptyBandPx: 384` of 828 px between the last step and the composer; inspector below the diff is empty too (PNG, y 290 to 870). Fix carried into the build: change 2 in README "Pick".
- "No region in A lacks a job." → **false**. Contrapositive walk from every element in `A-cockpit.html` back to section 2: the top-bar `dark` pill names no job (cut, change 4); every other element maps (table in section 1). After the cut: true for the concept's elements.
- "A does no IDE job." → **false**. Contradiction: assume it does one; `Accept hunk` / `Revert` on a diff is hunk review, row 3 of section 4. Fixed by change 1 (summary + Open in IDE).
- "B makes the run the centre." → **false**. `measure.json`: B's step column is 42% wide with midpoint x=305, and the run is split across two columns below a 168 px strip.
- "C keeps every top-five job one click away." → **false**. Cases: J2 across runs has no surface on screen in `C-ledger.html` (only the palette hint). Also `statusOverlapsTimeline: true`.
- "Every concept uses only mock data and none ships." → **true**. Contradiction: search `studio/public/` for concept text ("Add OpenCode adapter"): none; concepts live only under `design-passes/concepts/`.
- "A is the best of the three on the ranked jobs." → **true** as a ranking, by cases over J1 to J10 in README "Pick": A ties or beats B and C on J1 to J4 and J6 to J10, loses to B on J5 only. Induction: not applicable.

Changed: README "Pick" lists the four fixes; nothing is built yet.
Not checkable: `kiro://file/<path>:<line>` opening at a line (needs a click test); whether OpenCode exposes plan/step state for J1 (backend job, asked in `UI-NEEDS.md` at build time).

## 6. Tokens, type, spacing, motion, components

Written after the reviewer's verdict. The concepts share `design-passes/concepts/c.css` (dark only) as a starting point, not a spec.

## Dev: live reload

`public/livereload.js` polls `/version.json` every 2 s and reloads the page when its `v` changes; the view is kept in the URL hash (`#sessions`, `#schedule`, ...). After any change to `public/`, run `node design-passes/bump.js`. Proven by `node design-passes/check-reload.js` -> `{"reloaded":true,"hash":"#schedule","onSchedule":true}`.
