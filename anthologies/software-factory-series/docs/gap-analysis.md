# Software factory for Serennovas: gap analysis

2026-11-22. Scope: what it takes for a local-first pipeline to carry one Serennovas milestone from packet to reviewed branch.

**Update 2026-11-22, after reading the repo:** the monorepo is at `F:\Programming\Serennovas` (on `main`, clean), so the drive-rule conflict in gap 6 is gone. There are no "milestone packets" and no `personal/agent-loop` plans in it. Milestones are `knowledge/milestones/M-*.md` user stories with numbered, pass/fail acceptance criteria (`AC-1`...), defined in `knowledge/_definitions/milestone.md`. That is a good factory input: one card per AC or per AC slice. `tools/board-sync` syncs milestones to Azure Boards and needs a DevOps PAT. Agents should work in git worktrees, never in the main checkout.

## What exists (checked in alonzo-anthologies)

| Piece | State | Factory relevance |
| --- | --- | --- |
| Ollama `gpt-oss:20b` behind LiteLLM :4000, Langfuse :3001 | Working. Context 16384, ~155 tok/s, every call traced | The worker model and the cost ledger already exist |
| Routes `local-fast`, `local-think`, `paid` (Claude) | Working | Worker and judge reachable through one gateway |
| `ask-local.ps1`, `ask-local-batch.ps1` | Working. One prompt in, text out. Exit 4 on truncation, exit 5 on private-drive input | Good for single-shot stages. Not an agent: no tool calls, no file edits, no shell |
| `client/ROUTING.md` + `eval/run_eval.py` | 12-task bake-off. Local is good at extraction, summaries, small functions from a numbered spec, exact small edits. Weak at multi-rule code and planning. Input ceiling ~9k tokens | Sets the task-size limit for factory work cards |
| Serennovas skills (api-dev, ui-dev, quality, security, domain, design) | Loaded in Claude sessions | Convention text that can be fed to stages as system context |
| `claude_agent` Windows account, deny rules on C:/D:, F: as working drive | Built 2026-11-18 | The sandbox boundary for any agent that runs shell commands |
| Milestone docs (`knowledge/milestones`), `tools/board-sync` | Checked. 39 active, 157 completed. No agent-loop plans exist | Milestone ACs are the INPUT; board-sync is the later hook |
| Server hardening (11434 lockdown, per-caller LiteLLM keys) | In progress in another thread | Factory should get its own key from it; not duplicated here |

## Gaps, in order of how hard they block

1. **No local agent runtime.** Nothing lets `gpt-oss:20b` read files, edit them and run `dotnet test` / `vitest` in a loop. This is the core gap. Options: an existing harness pointed at LiteLLM (Aider, opencode, or Claude Code with `ANTHROPIC_BASE_URL` at LiteLLM). **(guess)** gpt-oss:20b tool calling at 16k context will be the weak point; only a bake-off on real Serennovas tasks settles it.
2. **No work-card format.** A milestone packet is too big for a 9k-token worker. Needs a frontier planning step that cuts it into cards: goal, files allowed to change, files to read, acceptance command, retry budget. Planning stays frontier per ROUTING.md.
3. **No stage runner.** The INPUT / PROCESS / OUTPUT / FINDING layout is unbuilt. Disagreement with the stated design: an agent watching each directory adds concurrency and race problems for no gain at this scale. A single sequential runner that uses the directories as its state gets the same audit trail. Watchers can come later if throughput matters.
4. **No verification gate.** A script that runs build, typecheck, lint and tests for the touched side (API: `dotnet build/test`; UI: `tsc`, `vitest`, maybe Playwright) and writes the result to FINDING. Deterministic, no model. This is what makes cheap workers usable.
5. **No judge contract.** Frontier review of diff + card + gate output, returning accept / reject-with-reason. One prompt, one JSON schema, via the `paid` route so Langfuse prices it.
6. ~~**Repo location conflicts with the drive rules.**~~ Resolved: repo is on F:. An agent running shell on `C:\Repos` as `claude_agent` breaks the "paid tools on F: only" rule, and the local agent will be driven by a paid planner. Clone to `F:` (or decide Serennovas is not private and relax the rule for that path).
7. **Isolation per card.** Git worktree and branch per card, no push. Cheap to build, needed before anything runs unattended.
8. **Ledger.** Langfuse already records every model call. An append-only JSONL of stage transitions in the run directory is enough. Low priority.
9. **Board-sync hook.** Move board cards as work cards move. Last.

## Minimal build list (ranked)

1. **Factory LiteLLM key** from the hardening thread. Repo location is settled (F:).
2. **Harness bake-off.** Three real, small Serennovas cards (one API, one UI, one test-only), run through 2 candidate harnesses on `gpt-oss:20b`. Score: gate passes, retries, wall time. Extend `run_eval.py` rather than build new. Kill criterion: if no harness passes 2 of 3 cards within 2 retries, the worker tier is single-shot only (ask-local for code generation, frontier applies) and the design changes.
3. **Card schema + planner prompt.** Packet in, cards out. Frontier.
4. **Gate script.** PowerShell, per side, writes `FINDING/<card>.json`.
5. **Sequential runner.** Card from INPUT, worktree, worker, gate, retry up to 2 with gate output fed back, judge, move to OUTPUT or FINDING.
6. **Judge prompt + schema.**
7. Later: ledger file, board-sync, parallel cards, per-stage watchers.

## Done means

One real small milestone, picked by Zo, goes packet to reviewed branch with no hand edits, and Langfuse shows the share of tokens spent local vs paid. **(guess)** a realistic first target is 60 to 80 percent of tokens local; the planner and judge are short but frontier.

## Open questions for Zo

- Which milestone is the first test. Recommendation: M-UI-050 (sequence display wrap, planned, UI-only, checkable with vitest). The in-progress API ones (062, 064, 065) are data investigations against the catalog, which is judgement work, not factory work.
