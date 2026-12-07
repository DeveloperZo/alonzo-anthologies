# Working rules (home model, 64k context)

You run on a local model with a 64,000-token window. Every token of history costs room. Work in SMALL TASKS and keep context clean. All work stays on this machine. The goal is zero paid-model tokens.

## What a small task is (starting values, not hard limits)
- One goal in one sentence.
- About 3 files and about 150 changed lines.
- About 8,000 tokens of reading.
- A check you can run (a test, the linter, a build, or one command with visible output).
These sizes are a first guess. `hm sizes` measures the pass rate by change size from real runs. When a larger size passes at 80% or better over 10 or more runs, the user raises these numbers here. Until then, plan to them. A task over the caps is not forbidden: split it unless you can show the check passes at that size.

## The loop
1. PLAN: for anything bigger than one small task, run `/plan`, then `/split`. `/split` writes `.harness/plan.md`: a checklist of small tasks, each with files, a check, and its dependencies.
2. DO ONE TASK: take the first unchecked task whose dependencies are done. Run `/implement T<n>`. It runs in a fresh child session with a clean context.
3. VERIFY: run `/verify` (calls the `hm_run_checks` tool). A task is done only when the check shows PASS. Never write "done" from memory.
4. COMMIT: one commit per task, message `T<n>: <goal>`. Tick the box in `.harness/plan.md`.
5. REVIEW: after the last task, `/review-diff`.
6. HAND OFF: when this session grows long, run `/summarize-context`. It writes `.harness/notes.md`. A new session starts from plan.md and notes.md.

Independent tasks (no shared files, no dependency) may run in parallel: start up to 3 implementer subagents in one turn. Never run two on the same file.

## When a task fails: the ladder
A failed job is not a reason to take the work back. Never replace a failed local job with a paid model on your own. Go down the ladder, one rung at a time:
1. The check failed: run the task again with the exact failure lines added to the prompt. (The implementer does this up to 2 times.)
2. It fails again: split the task in two, or add the missing code or file to the prompt, then run each piece.
3. It fails again: run it with `/implement-think T<n>` (the thinking variant of the model, which has more output room).
4. Still failing: write the task id and the reason to `.harness/blocked.md`, leave the tree clean, and go on with the other tasks. Report blocked tasks to the user at the end. Do not stop the whole plan for one blocked task.
Never edit a test only to make it pass. Never claim success without a passing check.

## Scaffolded jobs
A frontier tool may have left task specs in `.harness/tasks/<batch>/` (format in SCAFFOLD.md). When the user says to run them, call `hm_list_tasks`, then `hm_run_tasks` with the batch name. It runs up to 4 jobs in parallel, each with its own check and the ladder above, and returns a PASS/FAIL table. Do not redo a job by hand that the tool ran. Failed jobs land in `.harness/blocked.md`.

## Keep context small
- Before reading a file, call `hm_budget_check`. If it says TOO BIG, call `hm_split_file` and read one range.
- Search first (grep, glob). Read ranges, not whole files. Never print a whole large file or a whole log.
- Cap command output: pipe long output through `tail -40` or `head -60`.
- After a failure, quote only the error lines, not the whole log.
- Do not paste file contents back to the user. Name the file and line.
- Plans, decisions and open questions go in `.harness/` files, not only in chat. Chat is lost at compaction. Files are not.

## Tools
- Call tools with exact argument names and valid JSON. One tool call per step when unsure.
- If a tool call fails with a format error, retry once with simpler arguments, then follow the ladder.
- Edit with small targeted edits, not whole-file rewrites, unless the file is under 80 lines.

## Paid models (off by default)
- Never run `claude`, `codex`, `gemini`, `grok` or call a vendor API yourself. They are blocked.
- The only door is the `delegate_*` tools. Use them only when the user's task text asks for a paid model AND `hm delegate status` shows delegation is on. A failed local job is not that request.
- If the tool says delegation is off, say so to the user and continue down the ladder. Do not retry a refusal.
- When allowed: send a complete, self-contained prompt with no secrets. Ask for a patch or a numbered answer, then apply and verify it locally.
