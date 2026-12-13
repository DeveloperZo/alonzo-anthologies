# Inventory: harness pieces across Zo's projects

<!--
Purpose: Every harness-related item across Zo's projects, which component it belongs to, and whether it moved here or stays where it is.
Status: draft
Owner: zo
Human id: harness-inventory
Update trigger: when an item moves, is retired, or a new project is reviewed
Last updated: 2026-12-06
-->

Reviewed 2026-12-06 from this repository, the project's shared files and
project notes. Items on lemonpepper (`F:\Factory`, `F:\Sealed`,
`williams-home-library`) were not opened in this pass: only limesalt was
linked. They are listed from notes and marked **(notes)**.

## Moved into this series

| Item | Was | Now | Component |
| --- | --- | --- | --- |
| Runner, Aider worker, judge, README | `anthologies/software-factory/` (branch `feat/software-factory`, 13 commits, never merged) | `../software-factory-series/runner/` (moved again 2026-12-06, see below) | Harness, checks |
| Factory design v0, gap analysis, blind replay report | Project shared files only | `../software-factory-series/docs/` | All |
| Gatekeeper's Protocol plans | `anthologies/gatekeeper-series/` | `gatekeeper/` | Checks, context |

## Stays where it is (pointer only)

| Item | Where | Component | Why it stays |
| --- | --- | --- | --- |
| `local-models` skill | `.claude/skills/local-models/` | Context, model routing | Claude Code loads skills from that path |
| `ask-local.ps1`, `ask-local-batch.ps1`, `ROUTING.md`, `eval/run_eval.py` | `williams-home-library/client/` (private) | Tools, model | Private repo by decision of 2026-11-24 |
| LiteLLM routes and keys, Langfuse | lemonpepper, `williams-home-library` | Model, measurement | Private side of the home server |
| The floor dashboard | `williams-home-library` (move pending) | Measurement, roles | Already moving there |
| Live factory install, queue, runs | `F:\Factory` on lemonpepper **(notes)** | Harness | Runtime state, not source. Install only from commits |
| Sealed answer keys, nightly orchestrator, reports | `F:\Sealed` on lemonpepper **(notes)** | Measurement | Sealed by design; reports to be copied here per item |
| Serennovas skills (api-dev, ui-dev, quality, security, domain, design) | Serennovas repo | Context | They describe that codebase |
| Gatekeeper Bastion skills (design, development, verification) | Game repo | Context, checks | Same. `gkb-verification` is a model for section 5's "what may close a gate" |
| Repo `CLAUDE.md`, `_KNOWLEDGE/Context/` | This repo | Context | Canonical store (section 3) |
| Six-critic grilling method | `GRILLING-2026-11-23-Bathtub.md`, this series' `GRILLING.md` | Roles | A method, used here |

## Missed in the first pass (found 2026-12-06, after Zo moved the factory)

| Item | Where | Component |
| --- | --- | --- |
| ForgeAgent design (Claude Doc, 2026-11-26), copied as `forge-agent.md` | [Claude Doc](https://claude.ai/artifact/4jUAVHpc3CVWXRAWNy1Awb); Zo's copy in `software-factory-series/` on limesalt, not yet pushed | Factory |
| HUB-1 card runs (the "7 of 18" and "10 of 18" figures) | `F:\Factory` on lemonpepper, not opened | Factory |
| IHE landscape review, IHE app scaffold, local-crew plan | `harness-engineering-series/` on limesalt, branch `feat/ihe-app-scaffold`, not yet pushed | Harness |

## Seen and not used

| Item | Why |
| --- | --- |
| MCP servers on limesalt (code-index, fileSystem, shrimp-task-manager) | Nothing in the factory reaches them |
| `seqids-mono` | Zo ruled it out for resume work; not reviewed for this either. Ask before using |
| Branch `claude/project-thread-d4n1g3` | Old name of `feat/software-factory`, never deleted |

## Changelog

- 2026-12-06: First version.
