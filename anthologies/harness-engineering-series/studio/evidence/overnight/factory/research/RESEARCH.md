# Factory floor view: design research note

Written 2026-12-08. "Accessed" dates below mean the page showed no publish or updated date, so the date I read it is given. Content is paraphrased. Where a source is only a search-result snippet and I did not open the full page, the entry says so.

## Scope and limits (read first)

- The view: stories pass 9 gates (Designate, Define, Compile, Execute, Judge, Verify, Accept, Deploy, Observe). Each story runs Build..Observe twice (skeleton loop, then implementation loop, drawn as a return track). Execute has many retries. Steps end pass, fail or wait, carry a failure label and a token count. Stories end Done or Stopped. A separate batch lane runs one home-model call plus one mechanical check per job.
- I did not read the existing board Factory belt design or its events data in this task. Four older screenshots (`old-board-1.png`, `old-board-2.png`, `old-v1-1.png`, `old-v1-2.png`) already sit in this folder and I left them alone. Any decision below that overlaps the old belt needs a check against it before building.
- Shapez 1 was not researched separately. Only shapez 2 sources are cited.
- Linear status icon shapes: I could not fetch a docs page that describes the icons, so the icon claims are limited to the status categories. No Linear screenshot was taken.
- Argo and GitHub node colors and icon shapes were not read from a doc page. I only cite what the docs say about states, nodes and retries.
- Satisfactory has no official production-stats window that I could source. I cite the in-building productivity display and indicator lights instead, and say so.
- Screenshots: Microsoft Edge in headless mode worked. Seven public pages were captured; the Satisfactory wiki returned a Cloudflare "Just a moment" check page, so I deleted that capture and have no Satisfactory screenshot. The captures are page screenshots at 1400x1000, so the first screen only. They show the docs pages, not always the product UI.
  - [Factorio alerts](ref-factorio-alerts.png)
  - [Factorio production statistics](ref-factorio-production-stats.png)
  - [Buildkite waterfall docs](ref-buildkite-waterfall.png)
  - [Temporal timeline blog](ref-temporal-timeline-blog.png)
  - [CircleCI workflows docs](ref-circleci-workflows.png)
  - [Argo loops docs](ref-argo-loops.png)
- Time budget: this was one research pass, not a long campaign. Nothing here was tested on a prototype. Treat every "take" as a hypothesis for the usability tasks at the end.

---

## 1. Factorio

Sources:
- Production statistics, Factorio Wiki, accessed 2026-12-08: https://wiki.factorio.com/Production_statistics
- Alerts, Factorio Wiki, accessed 2026-12-08 (its history list runs to version 2.1.18): https://wiki.factorio.com/Alerts
- Belt transport system, Factorio Wiki, accessed 2026-12-08: https://wiki.factorio.com/Belt_transport_system

What is clear at a glance
- State: warning icons sit on the machine itself and stay until its status changes. Separate alerts appear in a strip beside the quickbar and expire after 5 to 30 seconds depending on type ([Alerts](https://wiki.factorio.com/Alerts), accessed 2026-12-08). So "this machine has a problem" lives on the object and "something just happened" lives in a transient strip.
- Blocked or waiting vs failed: the warning list has distinct icons for missing fuel, missing fluid, low power, no valid train path, and a train destination that is full or disabled. Each names a cause, so a waiting machine says what it waits for ([Alerts](https://wiki.factorio.com/Alerts), accessed 2026-12-08).
- Where the eye goes: alerts can be clicked to jump to the entity in remote view. Hovering an alert enlarges its icons on the map and draws arrows at the screen edge toward the cause ([Alerts](https://wiki.factorio.com/Alerts), accessed 2026-12-08).
- Throughput and congestion: a belt tile holds 8 items. Throughput is speed times density. A bottleneck shows up as a stretch where items stop or move stop-and-go, then release ([Belt transport system](https://wiki.factorio.com/Belt_transport_system), accessed 2026-12-08). The queue itself is the visual.
- Progress over time: the production window shows produced and consumed rates with timescales from 5 seconds to all time, and you can click item icons to filter the graph so a high-volume item does not flatten the others ([Production statistics](https://wiki.factorio.com/Production_statistics), accessed 2026-12-08).
- Retries and loops: no direct equivalent in the sources I read.

Does badly
- Alerts expire in seconds, so a problem that you glance away from is gone from the strip. Only the on-machine icon persists. Players on the Factorio forums report machines and inserters sitting idle with no clear signal of why ([forum thread, 2021-02-25](https://forums.factorio.com/96457); search snippet only, I did not open the full thread).

Take for our view: put the persistent "why I am stuck" icon on the gate itself, keep a short clickable alerts strip that jumps to the stuck story, and show queue length as items physically stacked before a gate. Give the throughput panel a time-window picker and per-source filter.

## 2. Satisfactory

Sources:
- Indicator Light, Official Satisfactory Wiki, search metadata date 2024-11-25; page fetched 2026-12-08: https://satisfactory.wiki.gg/wiki/Indicator_Light
- Efficiency / Productivity Display, Official Satisfactory Wiki, search metadata date 2019-01-27 (snippet only): https://satisfactory.wiki.gg/wiki/Efficiency
- Player thread asking for a new "standby" lamp, Steam Community, 2020-06-27 (snippet only): https://steamcommunity.com/app/526870/discussions/0/2577696996229106823/
- Player thread on yellow-light meaning, Steam Community, 2020-07-16 (snippet only): https://steamcommunity.com/app/526870/discussions/0/2793871682807441731
- Player thread asking for a production overview, Steam Community, 2022-08-14 (snippet only): https://steamcommunity.com/app/526870/discussions/0/3464976518721681138/?l=brazilian

What is clear at a glance
- State: four light states. Red blinking is no power. Yellow blinking is standby. Solid green is working. White or blue solid is overclocked ([Indicator Light](https://satisfactory.wiki.gg/wiki/Indicator_Light), 2024-11-25). Only the problem states blink. A healthy factory is visually still.
- Blocked vs failed: yellow covers both a machine starving for input and one whose output is backed up, plus a manual standby. Red is separate and means something is broken or unpowered ([Indicator Light](https://satisfactory.wiki.gg/wiki/Indicator_Light), 2024-11-25).
- Progress: the productivity display shows 0 to 100 percent, how often the building ran against its maximum over roughly the last five minutes ([Efficiency](https://satisfactory.wiki.gg/wiki/Efficiency), 2019-01-27, snippet).
- Retries and loops: not applicable.

Does badly
- Yellow merges "no input" and "output full" and "I was switched off". Players ask for more lamp states and ask how to tell idle from off ([Steam, 2020-06-27](https://steamcommunity.com/app/526870/discussions/0/2577696996229106823/), [Steam, 2020-07-16](https://steamcommunity.com/app/526870/discussions/0/2793871682807441731); both snippets). A 2022 thread says the base game has no overview window, so a large factory cannot be judged quickly ([Steam, 2022-08-14](https://steamcommunity.com/app/526870/discussions/0/3464976518721681138/?l=brazilian); snippet).

Take for our view: only motion for problem states, and split the "wait" color into at least three causes, shown by shape: starved (nothing arrived), blocked (downstream full), waiting for a human (Designate, Accept). Add a small percent-busy figure per gate over a stated window.

## 3. Shapez 2

Sources:
- Flow Control, Shapez 2 Wiki, search metadata date 2024-07-25; page fetched 2026-12-08: https://shapez2.wiki.gg/wiki/Flow_Control
- "Why are my belts not staying full?", Steam Community, 2024-08-20 (snippet only): https://steamcommunity.com/app/2162800/discussions/0/6929437682043080881/
- "Is there a way to read belt throughput?", Steam Community, 2024-08-19 (snippet only): https://steamcommunity.com/app/2162800/discussions/0/6929437446239078173/

What is clear at a glance
- Throughput as a rate: the Belt Reader shows shapes per minute moving through it ([Flow Control](https://shapez2.wiki.gg/wiki/Flow_Control), 2024-07-25). You can place a meter where you care instead of reading everything.
- Waiting: gaps in a belt mean lost throughput. A backed-up output can stall a neighbouring machine, so a block in one place shows as starvation in another ([Steam, 2024-08-20](https://steamcommunity.com/app/2162800/discussions/0/6929437682043080881/), snippet).
- Failed vs waiting: not a distinct concept in this game. Everything is flow.

Does badly
- The reader shows a rate over itself but the signal output only carries the shape currently on the belt, which players find limiting ([Steam, 2024-08-19](https://steamcommunity.com/app/2162800/discussions/0/6929437446239078173/), snippet). A displayed number and an exportable number differ.

Take for our view: a rate meter placed on each lane exit (stories per hour, tokens per minute) and a visible "back-pressure" cue, so a stall at Judge shows as a queue behind it and starvation after it.

## 4. Mini Motorways

Sources:
- Mini Motorways, Wikipedia, accessed 2026-12-08: https://en.wikipedia.org/wiki/Mini_Motorways
- "Are the red timers even working as intended?", Steam Community, 2021-08-13 (snippet only): https://steamcommunity.com/app/1127500/discussions/0/5056966106385516207/

What is clear at a glance
- Waiting cue: pins pile up above a destination. Past a capacity (seven for square, ten for round buildings) a timer starts as a warning, and when it fills the game ends ([Wikipedia](https://en.wikipedia.org/wiki/Mini_Motorways), accessed 2026-12-08).
- Recovery: arriving vehicles slow the timer, and once pins drop under capacity the timer drains. Vehicles prefer buildings that have timers ([Wikipedia](https://en.wikipedia.org/wiki/Mini_Motorways), accessed 2026-12-08).
- So waiting is a count (pins), danger is a separate escalation (the ring timer), and failure is a terminal state. Three levels of "trouble" exist, each a different shape.
- Retries and loops: not applicable.

Does badly
- Players report that the timer fills easily but is hard to bring down once it has started ([Steam, 2021-08-13](https://steamcommunity.com/app/1127500/discussions/0/5056966106385516207/), snippet). An escalation that cannot de-escalate readably feels unfair.

Take for our view: show the number of stories waiting in front of a gate as small pins, add an age ring that starts only after a threshold (queue count or minutes waiting), and let the ring visibly drain when work arrives.

## 5. GitHub Actions workflow run graph

Sources:
- Using the visualization graph, GitHub Docs, accessed 2026-12-08: https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-the-visualization-graph
- Re-running workflows and jobs, GitHub Docs, accessed 2026-12-08: https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/re-running-workflows-and-jobs
- Discussion #25080, "Workflows report failure when action did not run and workflow page looks confusing", 2019-12-18: https://github.com/orgs/community/discussions/25080
- Discussion #186277, "Re-run all jobs is confusing to non-expert users", 2026-02-03: https://github.com/orgs/community/discussions/186277
- Discussion #45058, "success() returns false if dependent jobs are skipped", 2023-01-22 (snippet): https://github.com/orgs/community/discussions/45058

What is clear at a glance
- State: each job is a box with a status icon on its left, and lines show dependencies ([graph docs](https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-the-visualization-graph), accessed 2026-12-08). The graph updates live.
- Retries: a run can be re-run in whole, only failed jobs, or one job, up to 50 times and up to 30 days after the first run. Dependents of a re-run job also run, and jobs left out keep their earlier outputs ([re-run docs](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/re-running-workflows-and-jobs), accessed 2026-12-08). A retry is a new attempt of the same run, not a new node.
- Throughput or progress: not shown on the graph.

Does badly
- Skipped and not-run jobs are confused with pass or fail. One user saw a green check on a run whose jobs never ran, other runs that look failed, and a crowded details page full of jobs unrelated to the one clicked ([#25080](https://github.com/orgs/community/discussions/25080), 2019-12-18). A skipped dependency skips the job after it, which surprised a user who expected it to run ([#45058](https://github.com/orgs/community/discussions/45058), 2023-01-22, snippet). Non-expert users also misread what "Re-run failed jobs" re-runs, because the merge box does not name workflows ([#186277](https://github.com/orgs/community/discussions/186277), 2026-02-03).

Take for our view: draw "not reached" and "skipped" differently from both pass and fail, label re-runs as attempt N of the same item, and say in plain words what a re-run will re-run.

## 6. Buildkite pipeline view and waterfall

Sources:
- Build page, Buildkite Docs, accessed 2026-12-08: https://buildkite.com/docs/pipelines/build-page
- Waterfall view, Buildkite Docs, accessed 2026-12-08: https://buildkite.com/docs/pipelines/insights/waterfall
- Dashboard walkthrough, Buildkite Docs, accessed 2026-12-08: https://buildkite.com/docs/pipelines/dashboard-walkthrough
- Command step reference (retry options), Buildkite Docs, accessed 2026-12-08: https://buildkite.com/docs/pipelines/configure/step-types/command-step

What is clear at a glance
- State and priority ordering: the sidebar can group steps by state so steps waiting for input and failed ones sit at the top, and you can collapse the passed and waiting groups. A key (f) jumps through failures ([build page](https://buildkite.com/docs/pipelines/build-page), accessed 2026-12-08).
- Waiting vs failed: the waterfall bar splits time into phases. Light gray is waiting for an agent, orange is dispatch, and the run phase is green (passed or soft fail), red (hard fail), orange (running) or dark gray (canceled). A dashed line before a bar marks time held back by a concurrency or platform limit. Wait steps are diamonds, and block or input steps are bars of time waiting for a person, with the approver on hover ([waterfall](https://buildkite.com/docs/pipelines/insights/waterfall), accessed 2026-12-08).
- Retries: the sidebar shows a retry indicator on a step, and a retry selector switches between attempts, defaulting to the latest ([build page](https://buildkite.com/docs/pipelines/build-page), accessed 2026-12-08). Retries are configured per exit status with limits ([command step](https://buildkite.com/docs/pipelines/configure/step-types/command-step), accessed 2026-12-08).
- Progress and health: each pipeline card shows the last 30 builds as bars whose height is run time and color is status, plus speed and reliability figures ([dashboard](https://buildkite.com/docs/pipelines/dashboard-walkthrough), accessed 2026-12-08).
- Follow mode keeps focus on active steps while a build runs ([build page](https://buildkite.com/docs/pipelines/build-page), accessed 2026-12-08).

Does badly
- The canvas graph is not useful when zoomed out on a large number of steps, and the docs steer you to other views for big builds ([build page](https://buildkite.com/docs/pipelines/build-page), accessed 2026-12-08). Built-in step search is also missing, per the same page.

Take for our view: show a story's life as a waterfall on click, with separate bar segments for waiting on a human, waiting on a model slot, and running, and a distinct shape for "waiting for human". Add a "last 30 stories" mini bar strip for the daily outcome.

## 7. CircleCI workflow map

Source:
- Workflow orchestration, CircleCI Docs, last updated 2026-12-03: https://circleci.com/docs/workflows/

What is clear at a glance
- Distinct non-failure waiting states: the workflow state table separates RUNNING, ON HOLD (needs approval), QUEUED, FAILING and FAILED. FAILING means a job failed while others still run or await approval; FAILED is terminal ([CircleCI](https://circleci.com/docs/workflows/), 2026-12-03). ON HOLD is a first-class state, not a variant of failed.
- Structure: fan-out and fan-in are drawn from `requires` rules, and rollback jobs can be triggered only when an upstream job fails or is canceled ([CircleCI](https://circleci.com/docs/workflows/), 2026-12-03).
- Retries: reruns can target only failed jobs, with a 90-day limit ([CircleCI](https://circleci.com/docs/workflows/), 2026-12-03).

Does badly
- The docs show the lifecycle as a state diagram separate from the map, and I found no description of retry attempts on the map itself. Retried attempts of one job are not described.

Take for our view: borrow the vocabulary. "Needs approval" (Accept, Designate) must not look like running or failed. A story with a failed step while another step still runs should show as "failing", not red-final.

## 8. Argo Workflows DAG UI

Sources:
- How DAG and Steps templates run, Argo Workflows docs (v4.2 and after), accessed 2026-12-08: https://argo-workflows.readthedocs.io/en/latest/dag-and-steps-execution/
- Loops, Argo Workflows docs, accessed 2026-12-08: https://argo-workflows.readthedocs.io/en/latest/walk-through/loops/
- Retries, Argo Workflows docs, accessed 2026-12-08: https://argo-workflows.readthedocs.io/en/latest/retries/
- Issue #2367, "UI and CLI challenges running large (2000 node) workflows", 2020-03-05: https://github.com/argoproj/argo-workflows/issues/2367

What is clear at a glance (from the docs, not from a UI screenshot)
- State vocabulary: nodes end Pending, Running, Failed, Error, Skipped or Omitted. Omitted means a later step group never ran because an earlier one did not succeed, and the graph still shows it. Error (failed before it ran, e.g. unresolved arguments) is kept apart from Failed (ran and failed) ([DAG and steps](https://argo-workflows.readthedocs.io/en/latest/dag-and-steps-execution/), accessed 2026-12-08).
- Loops: a looping step gets a TaskGroup node with one child node per item. An empty loop gets a Skipped node ([loops](https://argo-workflows.readthedocs.io/en/latest/walk-through/loops/), accessed 2026-12-08).
- Retries: a retry strategy has a limit and a policy (always, on failure, on error, on transient error) that is re-evaluated after each attempt ([retries](https://argo-workflows.readthedocs.io/en/latest/retries/), accessed 2026-12-08). I did not confirm how the UI draws attempts.

Does badly
- Scale. A user reported the UI hanging on a 2000-node workflow, a terminal watch command scrolling wildly, and the word "Unschedulable" suggesting a permanent condition when the item was only waiting. The user asked for a summary view with counts by state and stage, average time per stage, and estimated time remaining ([#2367](https://github.com/argoproj/argo-workflows/issues/2367), 2020-03-05). A maintainer reply says rendering was improved and tested at 4500 nodes, slow but usable.

Take for our view: keep "never reached" (Omitted) as its own look. Collapse many retries into a group node with a count. Choose waiting words that read as temporary. Provide a summary count per gate once the number of stories grows.

## 9. Temporal Web UI

Sources:
- Temporal Web UI docs, last-updated 2026-11-05: https://docs.temporal.io/web-ui
- "Workflow visualization with Temporal", Temporal blog, 2023-10-10: https://temporal.io/blog/lets-visualize-a-workflow
- "Updated Event History Timeline View is Now Available", Temporal changelog, 2024-08-29: https://cpfc.temporal.io/changelog/updated-event-history-timeline-view-is-now-available
- Community forum on pending activities and retry counts, 2022-06-15 (snippet): https://community.temporal.io/t/activity-retries-and-alerting/3484/4

What is clear at a glance
- Timeline: related events (scheduled, started, completed) collapse into one row spanning the activity's duration. The span color shows outcome, green for completed and red for failed. Parallel activities line up in time. Single events such as signals show as points ([blog](https://temporal.io/blog/lets-visualize-a-workflow), 2023-10-10).
- Retries: an activity that is retrying shows a retry icon with the current attempt number ([blog](https://temporal.io/blog/lets-visualize-a-workflow), 2023-10-10). The 2024 update lets you see the attempt of a pending activity and when the next retry happens, and filter to pending and failed events only ([changelog](https://cpfc.temporal.io/changelog/updated-event-history-timeline-view-is-now-available), 2024-08-29).
- Pending is its own section: the workflow page has a Pending Activities area with a summary, and a detail tab ([Web UI docs](https://docs.temporal.io/web-ui), 2026-11-05). The forum confirms it lists activity type, attempt count and last failure ([forum](https://community.temporal.io/t/activity-retries-and-alerting/3484/4), 2022-06-15, snippet).
- Live: incoming events can be paused to investigate ([changelog](https://cpfc.temporal.io/changelog/updated-event-history-timeline-view-is-now-available), 2024-08-29).

Does badly
- When a workflow repeats one reusable activity for many model or tool calls, the steps look the same at a glance until you open payloads, so Temporal's own blog recommends labeling them ([Label your agent steps, Temporal blog, 2026-08](https://temporal.io/blog/label-your-agent-steps); snippet only, date from search metadata). This is the same problem we will have with many Execute retries.

Take for our view: every retry shows attempt N, last failure label and next-retry time on the pending step, and each Execute attempt gets a human label such as "attempt 4: lint failed". Offer a "pending and failed only" filter.

## 10. Linear issue states

Source:
- Issue properties (Issue status), Linear Docs, accessed 2026-12-08: https://linear.app/docs/issue-property.md
- Concepts, Linear Docs, accessed 2026-12-08: https://linear.app/docs/conceptual-model

What is clear at a glance
- A small fixed set of categories in a fixed order: Backlog, Unstarted, Started, Completed, Canceled, with Duplicate as a system status. Teams can add statuses inside a category and reorder them, but not reorder the categories. At least one status must exist in each category ([issue properties](https://linear.app/docs/issue-property.md), accessed 2026-12-08).
- Statuses appear as list group headers and board column headers ([concepts](https://linear.app/docs/conceptual-model), accessed 2026-12-08).
- Linear explains its choice of five priority levels by saying more options make setting priority harder, and points to statuses or labels for extra nuance ([issue properties](https://linear.app/docs/issue-property.md), accessed 2026-12-08).
- Failed or waiting vs failed: no failure state. Canceled is the stop state, kept separate from Completed.
- Retries and loops: none.

Does badly
- Stopped and "could not reproduce" or "won't fix" all fall under Canceled, which hides why work stopped. Linear's own workflow lists several reasons inside the one category ([issue properties](https://linear.app/docs/issue-property.md), accessed 2026-12-08), so the reason lives only in the name.

Take for our view: keep a fixed set of categories (Waiting, Active, Done, Stopped) and put detail in a label. Stopped needs a reason label shown on hover. Icon shapes were not verified from docs and are left for the design.

---

## Cross-product complaints: what pipeline UIs get confusing

1. GitHub Actions, #25080 (2019-12-18): runs that never ran look failed or successful, and the details page is crowded with unrelated jobs. https://github.com/orgs/community/discussions/25080
2. GitHub Actions, #186277 (2026-02-03): "re-run" does not say what it will re-run, and the merge box hides workflows and who triggered a run. https://github.com/orgs/community/discussions/186277
3. Woodpecker CI issue #3639 (2024-04-23): a step skipped by a condition is shown as cancelled, which blurs "did not run" with "stopped by an issue". https://github.com/woodpecker-ci/woodpecker/issues/3639
4. Argo Workflows, #2367 (2020-03-05): huge graphs, a misleading "Unschedulable" word, and a request for summary counts. https://github.com/argoproj/argo-workflows/issues/2367

Common pattern: the worst confusion is between "did not run", "waiting", "stopped on purpose" and "failed", then scale, then unclear re-run scope.

---

## Ranked design decisions for the Factory floor

1. **Nine fixed stations left to right, with the story as a token moving along them.** Position answers "where is story X" before any reading. Supported by Factorio belts and alert jump ([Alerts](https://wiki.factorio.com/Alerts)), Mini Motorways (waiting is visible at the destination) ([Wikipedia](https://en.wikipedia.org/wiki/Mini_Motorways)), GitHub graph ([docs](https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/using-the-visualization-graph)), CircleCI map ([docs](https://circleci.com/docs/workflows/)).
2. **Five clearly different non-running looks: waiting for a human, starved, blocked downstream, never reached, and failed.** Use shape and color together, never a single "wait" color. Supported by Satisfactory's merged yellow complaint ([Steam](https://steamcommunity.com/app/526870/discussions/0/2793871682807441731)), Factorio cause-specific icons ([Alerts](https://wiki.factorio.com/Alerts)), CircleCI ON HOLD vs FAILING vs FAILED ([docs](https://circleci.com/docs/workflows/)), Argo Omitted vs Failed vs Error ([docs](https://argo-workflows.readthedocs.io/en/latest/dag-and-steps-execution/)), Woodpecker #3639 and GitHub #25080.
3. **A persistent "why stuck" marker on the station, plus a short alert strip that jumps to the story.** The marker stays until the state changes. The strip expires or is dismissible. Supported by Factorio ([Alerts](https://wiki.factorio.com/Alerts)), Buildkite's jump-to-failure key ([build page](https://buildkite.com/docs/pipelines/build-page)), Temporal's pending-and-failed filter ([changelog](https://cpfc.temporal.io/changelog/updated-event-history-timeline-view-is-now-available)).
4. **Execute retries are one node with an attempt badge, a last-failure label and next-retry time, expandable on click.** Do not draw one box per retry. Supported by Temporal ([blog](https://temporal.io/blog/lets-visualize-a-workflow)), Buildkite's retry selector ([build page](https://buildkite.com/docs/pipelines/build-page)), GitHub's attempts under one run ([re-run docs](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/re-running-workflows-and-jobs)), Argo scale complaint ([#2367](https://github.com/argoproj/argo-workflows/issues/2367)).
5. **Two passes drawn as an outbound track (skeleton) and a return track (implementation), with a loop chip on the token.** This one is my inference: no reference draws a two-pass return lane. The nearest sources are Argo's per-item child nodes under one group ([loops](https://argo-workflows.readthedocs.io/en/latest/walk-through/loops/)) and Temporal grouping related events into one row ([blog](https://temporal.io/blog/lets-visualize-a-workflow)). Evidence weak. Test in the usability tasks.
6. **Tokens per step as a visible quantity, colored by home vs frontier, with a time-window picker.** A thickness or bar on each step, a rate meter at lane exits, and a window picker (hour, day). Supported by Factorio production window with timescales and filter ([Production statistics](https://wiki.factorio.com/Production_statistics)), Shapez 2 Belt Reader rate ([Flow Control](https://shapez2.wiki.gg/wiki/Flow_Control)), Satisfactory productivity percent ([Efficiency](https://satisfactory.wiki.gg/wiki/Efficiency)).
7. **Two terminal bins, Done and Stopped, with today's counts, and a stop-reason label on hover.** Supported by Linear's Completed vs Canceled split and its reason-lives-in-the-name weakness ([issue properties](https://linear.app/docs/issue-property.md)), Buildkite's last-30-builds bar strip ([dashboard](https://buildkite.com/docs/pipelines/dashboard-walkthrough)), GitLab and gh CLI discussions about cancelled being counted as failure (see [gh #12895, 2026-03-10, snippet](https://github.com/cli/cli/issues/12895)).
8. **Click a story for a timeline with separate segments for waiting on a human, waiting for a model, and running.** Hover gives exact times and who approved. Supported by Buildkite waterfall ([docs](https://buildkite.com/docs/pipelines/insights/waterfall)) and Temporal timeline ([blog](https://temporal.io/blog/lets-visualize-a-workflow)).
9. **Escalate waiting in three levels: a count of queued stories, an age ring after a threshold, then Stopped.** The ring drains when work arrives. Supported by Mini Motorways ([Wikipedia](https://en.wikipedia.org/wiki/Mini_Motorways)); its undrainable timer complaint is the warning ([Steam](https://steamcommunity.com/app/1127500/discussions/0/5056966106385516207/)).
10. **Motion only for problems.** Healthy items are still or move steadily, and stuck or failing items pulse. Supported by Satisfactory, where only red and yellow blink ([Indicator Light](https://satisfactory.wiki.gg/wiki/Indicator_Light)).
11. **A separate batch lane showing rate and pass ratio, not individual jobs.** Individual jobs appear only on drill-down. Supported by Shapez 2 Belt Reader rate ([Flow Control](https://shapez2.wiki.gg/wiki/Flow_Control)), Buildkite reliability and speed figures ([dashboard](https://buildkite.com/docs/pipelines/dashboard-walkthrough)), Argo #2367 summary request.
12. **A small fixed vocabulary of categories, with detail in labels.** Category set: Waiting, Active, Done, Stopped. Failure labels carry the nuance. Supported by Linear ([issue properties](https://linear.app/docs/issue-property.md)) and CircleCI's explicit state table ([docs](https://circleci.com/docs/workflows/)).

---

## Three timed usability tasks

Method (my proposal, not from a source): use one seeded dataset per design so the right answer is known, with a planted answer in each task. Compare each candidate design on median time to a correct answer and on the share of correct answers. A participant sees each design once, in rotated order. The time limits below are starting targets I chose. Adjust after the first pilot. A design passes a task if at least 80 percent of answers are correct within the limit.

1. **Where is story X and why is it stuck.** Seed 12 stories. Story X sits at Judge after 4 failed Execute attempts and a Judge wait. Two decoys sit at Accept (waiting for Zo) and at Verify (blocked downstream). Ask: "Where is story X, what is it waiting on, and is a person needed?" Pass limit 10 seconds. Correct answer names the gate, the cause category, and whether a human must act. Measures decisions 1, 2, 3, 4, 9.
2. **Which steps used home vs frontier tokens.** Seed one story with 9 gates and two loops, where Define, Judge and one retry used frontier tokens. Ask: "Which steps used home tokens, which used frontier tokens, and which step used the most?" Pass limit 15 seconds. Correct answer lists the steps in each group and names the top step. Measures decision 6, with decisions 4 and 5 for loop and retry confusion.
3. **What finished today, passed vs failed.** Seed 30 stories over a day with 18 Done, 9 Stopped, 3 still running, and 2 stories that passed on retry. Ask: "How many finished today, how many Done, how many Stopped, and why did the most recent one stop?" Pass limit 20 seconds. Measures decisions 7, 8, 11, 12.

Record for each task: time, correctness, and which element the participant looked at first (screen recording or a spoken note). A design that wins time but loses correctness on task 1 should be rejected, since a wrong "why stuck" costs the most.
