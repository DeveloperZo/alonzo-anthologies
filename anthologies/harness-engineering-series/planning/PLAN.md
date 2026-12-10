# Plan: the components

<!--
Purpose: For each component of the harness, what Zo already has, what the evidence says, the open question, the first slice and the kill criterion.
Status: draft (revised after grilling)
Owner: zo
Human id: harness-plan
Update trigger: when a slice starts or finishes, a kill criterion fires, or a review changes a component
Last updated: 2026-12-06
-->

Everything here is a plan. Evidence cites runs from 2026-11-22 to
2026-11-25. Two kinds of figures are marked: **(notes)** means the figure
is in project notes but not yet in a repo document, and **(guess)** means
an estimate.

This is version 2. Six critics reviewed version 1 on 2026-12-06, one per
component. Their findings and what was accepted are in
[GRILLING.md](GRILLING.md).

## Working definition and the claim

A **harness** is the code and text around a fixed set of models: the
orchestrator, the worker loop, the tools, the context each call gets,
the goal and checks, and the stop rules. **Models** are the weights and
the route: the local worker (gpt-oss:20b today) and the frontier planner
and judge (Opus and Sonnet today). Model settings that the hardware
allows (context window, output cap) are harness choices.

**The claim:** on Zo's work, with models held fixed, harness changes
move value per frontier dollar more than a worker model swap does at the
same context window. Section 4 holds the test that can break it.

Version 1 put the planner and judge models inside the harness. That made
any model swap count as a harness win, so the claim could not fail.

## Series rules

1. **Sealed replays are the benchmark.** See section 7 for the dev set
   and the held-out set.
2. **One variable per run.** Where a slice must change a bundle, the
   bundle is named as one variable and the write-up says so.
3. **Value per frontier dollar.** Outcome against the real fix, divided
   by frontier spend. Wall time is reported beside it.
4. **The checker never does the work.** From Gatekeeper.
5. **Pinned code only.** Every run records the git SHA of runner, worker
   and judge. A run on uncommitted files is invalid (the 2026-11-25 rule).
6. **Nothing runs on a schedule until Zo restarts it.**

## Section 1: harness (the loop)

| | |
| --- | --- |
| **Have** | `../software-factory-series/runner/runner.py` is the **orchestrator**: queue, worktree, baseline, attempts, scope check, gate, hidden tests, judge. It never calls a model. The **worker loop** is one Aider shot per attempt (`worker_aider.py`, no auto-test, no auto-lint, no repo map), retried up to 2 times with 3500 chars of gate feedback. Frontier work runs in Claude Code, including headless `claude -p` plays |
| **Evidence** | M-UI-050 went from 1 of 4 cards to 4 of 4 across three runs with the same model. The changes were plumbing fixes plus one card wording fix, and the cards were cut knowing the real fix. That shows a broken harness scores near zero. It does not show harness design beats model choice. The blind replay landed 1 of 4 items |
| **Gaps** | No harness version in `result.json`. A run cannot resume (the worktree is force-recreated). Attempts carry no progress notes, only the feedback tail |
| **First slice** | H0: write runner, worker and judge SHAs and the Ollama and LiteLLM versions into every `result.json`, and add a progress file per card that each attempt reads. H1: Aider against a tool-calling worker (opencode on LiteLLM, tools as in section 2) on 6 frozen cards (3 new-file, 3 small edits that fit the budget), 3 runs per arm, 30 tool-call cap. Model, cards, read lists, retries and gate held fixed |
| **Kill criterion** | The tool-calling worker survives only if it lands at least 2 more card-runs out of 18, with median wall time under 2x Aider's, and hits the call cap on 3 runs or fewer. A tie ends work on agentic local loops until the 120b model is in, and the write-up counts it as evidence for a strict harness |

## Section 2: tools

| | |
| --- | --- |
| **Have** | The local worker calls **no tools**. Aider emits edits to files it was handed. Gate commands are run by the runner, not the model. LiteLLM routes are model routes, not tools. Safety that worked: the `write` scope check plus the judge (together they caught a fake repository written to turn the gate green). 13abedd removed Aider's URL fetch after it acted on gate output |
| **Lesson from 13abedd** | Gate output is untrusted text going back into the model. Any tool loop needs a no-network rule |
| **Open question** | Which tools gpt-oss:20b calls reliably through this serving stack. Tool-call quality depends on the chat template and parser as much as the model, so Ollama and LiteLLM versions are part of the measurement |
| **First slice** | T1 is H1's tool layer, measured on its own. Three tools only: `read_region(path, start, end)` capped at 2k tokens, `grep(pattern, glob)` capped at 50 lines, `run_gate()` returning a 3500-char tail. No network, no free shell, run as the `claude_agent` account (not yet shown to be the case). 6 micro-tasks, 5 trials each, Sonnet runs the same 30 as the ceiling. Every call logged as valid, malformed, wrong argument or over budget |
| **Kill criterion** | Local stays on Aider's edit format if more than 10 percent of its calls are malformed or wrong over 30 trials, or any trial overflows the window despite the caps. If Sonnet also fails, the tools or their descriptions are at fault, not the model |

## Section 3: context, skills and memory

These are three things, and only one reaches the local worker.

| Store | Who reads it | Status |
| --- | --- | --- |
| Card `read` list, carved regions, `intent.md` | Local worker, judge | The only context the worker sees. Real input budget is about 9 to 10k tokens after the 6144 output reserve |
| Skills (`local-models`, `diagramming`, six Serennovas, four Gatekeeper Bastion) | Frontier planner only | No evidence yet on whether they change plans |
| `_KNOWLEDGE/Context/`, `CLAUDE.md`, claude.ai project memory | Frontier sessions | Settled: the repo is canonical (repo `CLAUDE.md`). An agent that is not Claude cannot read project memory. Drift is real: run 2 results exist only in notes |

| | |
| --- | --- |
| **Evidence** | The replay failures were three kinds, not one: the window (ProfilePage.tsx about 20k tokens, model capacity at this setting), founder intent (planner's "not doing" list contradicted the ticket, 9 of 10 behaviour failures **(notes)**), and a retry bug (fixed in 8cbdcce). Run 2 added a frontier carve-out step and landed wired code on all 4 items **(notes)** |
| **Open question** | Can a cheap read-only context bundle do what the frontier carve-out commit did, for less frontier money? |
| **First slice** | C1: run 2's cards and `intent.md` frozen. One change: replace carve-out commits with read-only carved regions plus the signatures they depend on, under 9k tokens. Baseline is run 2 (items landed, A/B verdicts, frontier USD). K2 alongside: copy the run 2 report from `F:\Factory\reports\2026-11-24.md` into `../software-factory-series/docs/` |
| **Kill criterion** | If the bundle lands fewer wired items than run 2, or saves less than 25 percent of run 2's frontier spend (about 28 USD **(notes)**), keep the carve-out step and drop the bundle builder |

## Section 4: model

| | |
| --- | --- |
| **Have** | gpt-oss:20b on the RTX 5080, run at num_ctx 16384 with a 6144 output cap, about 155 tok/s. The model supports a 131,072-token window ([OpenAI](https://developers.openai.com/api/docs/models/gpt-oss-20b)), so 16k is a setting, not a limit. Frontier: Opus plans, Sonnet judges and reviews. Mac Studio M5 Max 128 GB on order for gpt-oss-120b, expected 2026-12-22 to 2026-12-31 |
| **Evidence** | 9 of 40 Aider runs hit a token limit, mostly the old 4096 output cap **(notes)**. Opus planning on M-UI-035 was about 11.85 USD of 12.24, with 63 percent cache reads of a 300 to 400k context **(notes)**. gpt-oss-120b on an M4 Max 128 GB measured 60.9 tok/s at 8k and 45.6 at 16k ([oMLX](https://omlx.ai/benchmarks/ohfrl8hz)); M5 Max figures not found |
| **First slices** | M0 (today, 5080): the 4 dev replays with 20b at num_ctx 32k and an 8k output cap, if VRAM fits. This separates window from model. M1 (Mac): 20b and 120b on the Mac at the same window, output cap, quant, timeouts and prompts, 3 runs per item. MP: one arm with Sonnet as planner in place of Opus, all else fixed |
| **Kill criterion** | If 120b does not raise the hidden-test pass rate by 15 points or cut frontier USD per landed item by 25 percent against 20b at the matched window, the routing rule (new files local, large-file edits frontier) becomes policy and the Mac runs as a second 20b lane. If M0 alone closes the large-file gap, the window was the bottleneck all along |

The Mac is already bought, so "no more hardware money" is not a real
kill. The real decision M1 makes is what the Mac lane is for.

## Section 5: goals, checks and stop

Three jobs, kept apart.

| Job | Have | Gap |
| --- | --- | --- |
| **Goal** | Ticket, milestone ACs, card `goal`, `intent.md` | The planner misread both founder tickets, and every check downstream verified the misread |
| **Check** | Baseline, ratchet, scope check, gate, hidden tests, judge, blind A/B | The judge sees card goal, criterion and diff, never the ticket (`judge.py` lines 63 to 67), so it cannot catch a misread. It accepted green work the A/B rated worse. No check at item level after the last card |
| **Stop** | `retries`, a context-size precheck (worker exit 3, not a spend cap), per-command timeouts (1800 s commands, 3600 s worker, 900 s judge), Aider's 600 s model timeout, LiteLLM key budget of 25 USD | No wall-clock cap per card, no frontier USD cap per item, no stop when an attempt repeats the last diff and failures, no escalation (`finding/` notifies nobody) |

| | |
| --- | --- |
| **First slice** | G1a, with no model in the goal check. A script splits the ticket into sentences. Each must map to a card id, to an `intent.md` "not doing" line that quotes it, or to "needs Zo". An unmapped or contradicted sentence stops the item and writes `escalate/<item>.md`. After the last card, Gatekeeper V1 runs the item's ACs and appends to the V2 log. Runner gains a wall-clock cap per card, a frontier USD cap per item, and a stop on a repeated diff plus failure set. G1b (V3: refuse "verified" without a log entry for the commit) is a later run |
| **Kill criterion** | Mapping rules frozen before the run. On run 2's planner output it must stop both founder items and pass both M-UI-061 items; a miss or a false stop drops it, and founder tickets go to Zo for intent before cutting. Item-level V1 must fail M-UI-061 web for its unwired parts; if it passes, the judge stays advisory and cannot accept an item alone |

## Section 6: roles and concurrency

Renamed from "swarm". What runs today is a pipeline of separated roles
(preparer, planner, worker, judge, blind reviewer, orchestrator), one
after another. The separation is what made the replay honest: the audit
passed on all four plays. Nothing has run in parallel, and cards that
build on a carve-out commit cannot.

| | |
| --- | --- |
| **Open question** | Where the hours go. Local edits take minutes (M-UI-050 run 3: 2m40s). Replay run 2 took about 4 hours **(notes)**, split unknown |
| **First slice** | S0: from Langfuse and `attempts.jsonl`, split one replay's wall time into planner, worker, gate and judge. S1 runs only if worker plus gate is at least 40 percent. S1: two lanes on the same model (20b on both machines), one queue, a lease file, independent cards only, single-lane control, 2 runs each |
| **Kill criterion** | Stays role separation if median wall time drops less than 30 percent, any card's verdict differs from single lane, frontier spend per item rises over 10 percent, or one double claim or orphaned lease occurs |

The swarm visual on the floor dashboard waits for S1 to show there is
something to draw.

## Section 7: measurement (added after grilling)

Version 1 smuggled this into the other sections. Nothing owned cost or
score accounting, the worker budget undercounts on retries **(notes)**,
and one night's run was invalid because unpinned files were installed.

| | |
| --- | --- |
| **Have** | Langfuse traces every LiteLLM call. Blind replay protocol with sealed answer keys. The floor dashboard |
| **Problem** | 4 items reused for every slice. With 4 binary outcomes only 0 against 4 is significant (Fisher p about 0.03; 1 against 3 is about 0.49). No run was ever repeated, so variance is unknown. The items are also the ones the slices were designed against |
| **First slice** | B1: freeze the 4 items as the dev set. The preparer seals at least 8 more from milestones nobody has studied, as a held-out set opened only for kill calls. Every configuration runs 3 times. Score per acceptance criterion as well as per item. Each kill threshold is written into this file before its held-out run |
| **Kill criterion** | None. Without this, no other kill criterion in the plan can fire honestly |

## Build order

1. **B1 and H0.** Pinning and the held-out set. Without them no result
   counts.
2. **S0.** Cheap, read-only, and it decides whether S1 is worth building.
3. **G1a.** Intent comes before context in the pipeline, and it targets
   the failure that survived run 2.
4. **M0.** One config change on today's hardware, and it may make C1
   unnecessary.
5. **C1**, then **H1** with T1.
6. **M1, MP and S1** when the Mac is in.

## Open decisions (Zo)

1. Settled 2026-12-06 (Zo: "fold gatekeeper in"): Gatekeeper's
   Protocol is a chapter of this series, at `gatekeeper/`.
2. Restarting factory runs, manual only, for B1, S0 and G1a.
3. A seventh component (measurement). Zo named six.
4. The factory code and Serennovas item names are in a public repository.
   They were already on a public branch; merging puts them on `main`.

## Changelog

- 2026-12-06: Version 2 after six-critic grilling. Claim narrowed, section 6 renamed, section 7 added, every first slice and kill criterion rewritten.
- 2026-12-06: First version.
