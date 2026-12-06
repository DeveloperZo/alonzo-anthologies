# Harness engineering series

<!--
Purpose: Entry point for the harness engineering series: what it tests, its components, where each piece lives, and what was consolidated here.
Status: draft
Owner: zo
Human id: harness-series-readme
Update trigger: when a component is added or dropped, an item moves in or out, or the claim changes
Last updated: 2026-12-06
-->

Status: planning, with working code from the software factory. Created
2026-12-06.

## What this series is for

Zo's goal (2026-11-22): frontier models plan and judge, and most of the
direct work runs on cheap local models. This series is the engineering
around that split, tested on real work.

**The claim it tests:** with models held fixed, harness changes move
value per frontier dollar more than a worker model swap does. The test
that can break it is in [planning/PLAN.md](planning/PLAN.md), section 4.

## The components

| Component | One question | Plan |
| --- | --- | --- |
| Harness | Does the worker loop or the model limit the result? | Section 1 |
| Tools | What can the local model call without breaking things? | Section 2 |
| Context, skills, memory | What does each agent see, and which store is the truth? | Section 3 |
| Model | Is the limit the model, its window, or the planner? | Section 4 |
| Goals, checks, stop | Is the goal right, is the work done, and when do we stop? | Section 5 |
| Roles and concurrency | Does parallel work pay on one GPU, or two? | Section 6 |
| Measurement (added) | Can any result here be trusted? | Section 7 |

## What lives here

| Folder | What it holds | From |
| --- | --- | --- |
| [planning/](planning/) | [PLAN.md](planning/PLAN.md), [GRILLING.md](planning/GRILLING.md), [INVENTORY.md](planning/INVENTORY.md) | New |
| [factory/](factory/) | Runner, Aider worker, judge, README; design, gap analysis and replay report in `docs/` | `anthologies/software-factory/` on branch `feat/software-factory`, and the project's shared files |
| [gatekeeper/](gatekeeper/) | Gatekeeper's Protocol plans: validation, knowledge, workbench | `anthologies/gatekeeper-series/` |

Gatekeeper is a chapter, not a separate series. Its validation project
is the checks half of section 5, its knowledge project is section 3, and
its workbench is what the factory built. It had nothing on model,
tools, memory or measurement.

What stays elsewhere, and why, is in
[planning/INVENTORY.md](planning/INVENTORY.md).

## Non-goals

- Not a product. It serves Zo's own work (Serennovas, this monorepo).
- No scheduled runs until Zo restarts them (paused 2026-11-25).
- No private material. Keys, the home server's private side and family
  data stay in the private `williams-home-library` repository.

## Changelog

- 2026-12-06: Series created. Software factory and Gatekeeper's Protocol moved in. Plan drafted and grilled by six critics.
