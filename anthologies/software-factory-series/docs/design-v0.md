# Software factory v0: queue, cards, first benchmark

2026-11-22. Draft for Zo. Builds on [gap-analysis.md](gap-analysis.md). Nothing here is built yet. Nothing in the Serennovas repo has been changed.

## Principle

Frontier models are the interface: they write cards and judge results. Local models (`gpt-oss:20b` via LiteLLM on lemonpepper) do the direct work. Everything runs on lemonpepper, so it moves to local Claude Code without changes.

## Layout on lemonpepper

```
F:\Factory\
  queue\
    inbox\      <card>.yaml written by the planner (frontier)
    process\    card being worked; one at a time in v0
    output\     card + diff + gate log, accepted by the judge
    finding\    card + diff + gate log + reason, rejected or out of retries
  runs\<card-id>\   worker transcript, gate output, judge verdict, attempts.jsonl
  worktrees\<card-id>\   git worktree of F:\Programming\Serennovas on branch factory/<card-id>
```

The directories are the state. One runner process moves a card between them. No watcher per stage in v0.

## Card schema

```yaml
id: M-UI-050-c1
milestone: knowledge/milestones/M-UI-050-blast-sequence-display-wrap-prelaunch.md
criterion: "Change submit info log copy to a short preview (first 24-32 bp + length + job id)"
base: main                      # or a commit, for replays
side: ui                        # ui | api; picks the gate
goal: >
  One paragraph, plain, written by the planner. What changes and what does not.
read:                           # context the worker gets; keep under ~9k tokens total
  - apps/web/serennovas-react-ts/src/hooks/blast/hook.ts
  - skills/serennovas-ui-dev/SKILL.md
write:                          # only these paths may change; the runner rejects anything else
  - apps/web/serennovas-react-ts/src/hooks/blast/hook.ts
  - apps/web/serennovas-react-ts/src/hooks/blast/sequencePreview.ts
  - apps/web/serennovas-react-ts/src/hooks/blast/sequencePreview.test.ts
accept:                         # commands run by the gate, all must exit 0
  - npm run typecheck
  - npm run lint
  - npx vitest run src/hooks/blast
hidden_tests: []                # replay only: tests copied in after the worker finishes
retries: 2
```

The `write` list matters most. It keeps the worker's change small enough for a 16k-context model, and the runner can check it mechanically.

## Flow

1. **Plan** (frontier). Milestone in, cards out. Also checks the code first (see "Docs drift" below).
2. **Work** (local). Worktree, harness, card.
3. **Gate** (no model). Reject edits outside `write`, then run `accept`. On failure, feed the gate output back to the worker, up to `retries`.
4. **Judge** (frontier, via the LiteLLM `paid` route so Langfuse prices it). Input: card, diff, gate log. Output: `{"verdict":"accept"|"reject","reasons":[...]}`.
5. Move to `output\` or `finding\`. No commit to main, no push. Zo merges.

Expected token split **(guess)**: planner and judge add up to a few thousand frontier tokens per card. The worker's read-edit-retry loop is where the bulk goes, all local.

## First benchmark: replay M-UI-050

M-UI-050 makes a poor live first test because the work is already done. Commit `ffb911c7` (2026-07-05, "search ui bug fixed", 5 files, +74 -9) implements it, but the milestone still reads `planned`. That makes it a good **replay**:

- `base: ffb911c7^`, the commit before the fix.
- Cards are cut from the milestone's exit criteria, with no peek at the real diff.
- `hidden_tests`: the real `sequencePreview.test.ts` from `ffb911c7`, run after the worker finishes. If the worker passes tests it never saw, that is real evidence.
- Score per harness: hidden tests pass, gate passes, retries used, wall time, local vs frontier tokens from Langfuse.

The same replay runs for each candidate harness. That makes it the harness bake-off, item 2 on the build list.

## Measuring value per token (Zo, 2026-11-22)

Every replay runs three ways on the same cards from the same base commit:

| Arm | Who does the work |
| --- | --- |
| **F** frontier only | Claude Code alone, no factory. The baseline: what the work costs today |
| **L** factory | Frontier plans and judges, the local worker codes |
| **H** history | The real commit. Outcome reference only, no tokens |

Outcome score per run, out of 10 (first proposal, open to change):

- 4: hidden tests from the real commit pass. Partial credit is per test.
- 2: the gate passes (typecheck, lint, the visible tests).
- 2: a blind frontier comparison of the arm's diff against H, on the milestone's criteria, with H and the arm in random order. Better 2, equal 1, worse 0.
- 1: scope. No edits outside `write`, and the diff is no more than twice the size of H's.
- 1: hands-off. No human edit was needed.

Cost per run: frontier dollars (Langfuse, list price), local tokens, wall time.

Headline numbers: **outcome per frontier dollar** for L against F, and the outcome gap between L and F. If L scores within 1 point of F at a fraction of its frontier spend, the factory pays. If L gets there only with many retries and much more wall time, the report shows that too. Raw token counts only appear as supporting detail.

Scope (Zo, 2026-11-22): replay only 1 or 2 milestones, M-UI-050 first. They form the foundation and harden it. After that the factory runs on new milestones and adapts as issues appear. The frontier-only baseline runs on the replays only. Live milestones are scored on gate, judge and frontier spend.

## Where results and mistakes are recorded (Zo, 2026-11-22)

No separate tracking system. The factory writes into what the project already uses:

- **Milestone Evidence.** For each criterion a card closes, the runner adds a line under the milestone's `Evidence` section (already required by `knowledge/_definitions/milestone.md`): the branch, the gate result and the judge verdict. This goes on the card's branch, so it merges with the code.
- **Technical debt.** A problem a card finds outside its scope becomes a `TD-*.md` in `knowledge/technical-debt/` in the usual format. It is not fixed in place.
- **Factory mistakes** (the worker failed, the planner cut a bad card, the judge was wrong) go to a dated log beside the factory code, one line per run with a link to `runs\<card-id>`. This is the one new file, and it is a log, not a system.

`runs\<card-id>` and Langfuse stay as raw data. They are not tracking.

## Findings from reading the repo

- **Docs drift.** M-UI-050 is done in code but marked `planned`. Its TD-UI-023 is already in `completed/`. Eight milestones marked `completed` are still in the active folder, and two have no status line. The planner can't trust a milestone's status, so it must check the code and `git log` before cutting cards. The reconcile step is itself a candidate local task (compare exit criteria with the diff), with a frontier spot check.
- **Two milestone formats.** Newer ones have numbered `AC-n` criteria (for example M-UI-061, M-UI-062, M-API-058). Older ones have checkbox "Exit criteria" (M-UI-050, M-UI-047). The planner must handle both.
- **No `node_modules` in the checkout.** Each worktree needs `npm ci`, about 1 to 3 minutes **(guess)**. Worth a shared npm cache, or one prepared worktree that is reset between cards.
- **Gate commands exist.** UI: `npm run typecheck`, `npm run lint`, `vitest run`. Build also runs two `tsx` guard scripts. API side not checked yet (`BlastPrimeFunctions.Tests` exists).

## Next live milestone after the replay **(recommendation)**

M-UI-047 (claim-status badges, planned, UI-only, Vitest criteria). Its data wiring depends on what the poll response already carries, so the planner must check that first. If the field isn't there, the milestone needs API work and isn't a first pick.

## Build order (incremental)

1. Runner skeleton plus gate on one worktree, with a stub worker that applies the real diff. This proves the plumbing with no model.
2. Plug in harness A on the replay, then harness B.
3. Planner prompt (frontier), then judge prompt.
4. One live milestone.
5. Later: parallel cards, board-sync, the reconcile step.
