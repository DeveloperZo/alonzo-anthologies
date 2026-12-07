---
description: Turn the plan into a checklist of small tasks in .harness/plan.md.
agent: plan
---

Read `.harness/plan-draft.md` (or use this goal if there is none: $ARGUMENTS).

Write `.harness/plan.md` as a checklist. One line per task, exactly this format:

`- [ ] T1: <one-sentence goal> | files: a.py, b.py | check: <command or hm_run_checks name> | after: none`

Rules:
- Aim for tasks of about 3 files and about 150 changed lines, with about 8,000 tokens of reading. These are starting values (see AGENTS.md and `hm sizes`), not hard limits. Split anything clearly bigger.
- A task must have a check. If the project has none, make T1 "add a check" first.
- `after:` lists task ids that must be done first. Tasks with no shared files and no `after` link can run in parallel.
- Order: tests or check first when cheap, then the smallest working slice, then the rest.
- At most 20 tasks. If more are needed, write phase 1 only and add a final line `- [ ] REPLAN: plan phase 2`.
Then print the task list and which tasks can run in parallel. Do not implement.
