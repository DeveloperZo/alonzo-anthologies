# Grilling the harness plan

<!--
Purpose: Record of the six-critic review of PLAN.md version 1, what was checked, and what changed.
Status: draft
Owner: zo
Human id: harness-grilling-2026-12-06
Update trigger: when Zo accepts or rejects a change, or a later review is run
Last updated: 2026-12-06
-->

On 2026-12-06 six critics reviewed version 1 of [PLAN.md](PLAN.md)
independently, one per component, with read access to the factory code,
the replay report and the project notes. They are opinions. The column
"Checked" says which claims were verified against code or arithmetic
before they changed the plan.

## The verdicts, one line each

| Component | Verdict |
| --- | --- |
| Harness | Calls an outer retry orchestrator "the loop", treats plumbing fixes as design evidence, and the bake-off changes four things at once |
| Tools | A list of nouns. The local model calls no tools today, and 6 single trials cannot decide anything |
| Context | "Every failure was a context failure" is false, and the slice re-tests what run 2's carve-out already solved |
| Model | 16k is a setting, not a model limit, so the 20b to 120b test mixes window with model. Kill blocks money already spent |
| Goals, checks, stop | The goal check is the same model family grading its own reading. The stop list overclaims what the runner does |
| Swarm and the whole plan | "Swarm" is a sequential pipeline. n=4 reused items cannot support any kill criterion |

## Where they agreed (3 or more critics)

| Finding | Critics | Checked | Change made |
| --- | --- | --- | --- |
| n=4, one run each, cannot detect anything short of 0 against 4 | 4 of 6 | Fisher exact: 0/4 vs 4/4 p = 0.029; 1/4 vs 3/4 p = 0.49 | Section 7 added: held-out set of 8 or more, 3 runs per configuration, per-criterion scoring |
| Slices break "one variable per run" | 5 of 6 | Read each slice: C1 changed 4 things, G1 2, H1 at least 4 | Slices split (H0/H1, G1a/G1b, M0/M1/MP, S0/S1) or the bundle is named |
| Run 2 (carve-out, all 4 items wired) is the real baseline, not the blind replay | 3 of 6 | Only in project notes, not in the repo | Baselines moved to run 2. Copying its report into the repo is part of C1 |
| The series claim could not fail | 2 of 6 | The v1 definition put frontier planner and judge in the harness | Claim narrowed: models held fixed, matched window |

## Single-critic findings that changed the plan

| Finding | Checked | Change |
| --- | --- | --- |
| The judge never sees the ticket, so it verifies the planner's goal | `judge.py` lines 63 to 67: card id, goal, criterion, interface, notes, paths, diff | Section 5 states it. Item-level V1 added; judge advisory if V1 catches what it missed |
| gpt-oss-20b supports 131k context | OpenAI model page | M0 added on the 5080 before any model swap |
| No wall-clock or USD cap, no no-progress stop | `runner.py`: only per-command timeouts (1800, 3600, 900 s) and `retries` | Added to G1a |
| Aider runs with no tools | `worker_aider.py` lines 135 to 137: `--map-tokens 0`, `--no-detect-urls`, `--no-auto-lint`, `--no-auto-test` | Section 2 "Have" rewritten |
| No harness SHA in results; worktree force-recreated | Read in `runner.py` | H0 added, series rule 5 added |
| S1 confounded model with concurrency, and may target the wrong bottleneck | Run 3 was 2m40s locally; run 2 was about 4 h | S0 time split first; S1 on the same model |
| MCP servers on limesalt are irrelevant to a factory on lemonpepper | Factory paths are all lemonpepper | Dropped from section 2 |

## Not accepted, or open

- **Seventh component.** Accepted as section 7 (measurement). Zo named
  six; this is a recommendation, listed as open decision 3.
- **The human gate as an eighth component.** One critic proposed it. Kept
  inside section 5 as escalation (`escalate/<item>.md`), because the only
  human step today is Zo reading findings.
- **Return the Mac.** Raised as a kill outcome. Left out: whether a
  return window exists is unknown, and M1 decides what the lane is for.

## Unverified claims still in the plan

- Run 2 figures (4 of 4 wired, 3.9x and 6.8x overbuild, about 28 USD,
  about 4 h) and "9 of 10 behaviour failures" come from project notes.
  The source report is on lemonpepper at `F:\Factory\reports\2026-11-24.md`.
- Whether the runner executes as the `claude_agent` account.
- Whether 20b fits in 16 GB VRAM at num_ctx 32k.
- gpt-oss tool calling through opencode on LiteLLM.

## Outside sources the critics read

- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/)
- Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents): init script, progress file, fixed start routine per session
- Anthropic, [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system): coding has fewer parallel tasks than research; multi-agent uses about 15x the tokens of chat
- OpenAI, [gpt-oss-20b model page](https://developers.openai.com/api/docs/models/gpt-oss-20b): 131,072-token context
- oMLX, [gpt-oss-120b on M4 Max](https://omlx.ai/benchmarks/ohfrl8hz)
- Fireworks, [gpt-oss tool calling](https://fireworks.ai/blog/gpt-oss-tool-calling-fireworks) (vendor claim: serving fixes moved tool-use scores 5 to 10 percent)
