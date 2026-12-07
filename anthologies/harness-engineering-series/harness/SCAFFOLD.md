# Scaffold flow: a frontier tool plans, the home model does the work

The frontier tool (Claude Code, Kiro Crew, Codex) scaffolds and splits. It does not do the bulk. It writes one small spec file per job. The home interface (OpenCode's web UI on habanero, with this harness) picks the specs up, runs each job on the local model, runs each job's check, and shows pass or fail.

## Steps

1. In your project, ask the frontier tool to scaffold: "Split this goal into jobs. Write one spec file per job to `.harness/tasks/<batch>/`. Do not do the jobs." Paste the rules snippet for your tool (below) into its rules file once.
2. Open the home interface in a browser on lemonpepper (`http://habanero.local:4096`, sign in as `opencode`; see `web/README.md`).
3. In the project folder run `/tasks <batch>` in OpenCode, or `hm tasks run <batch>` in a shell on the Mac. Both call `lib/tasks.py`.
4. Read the PASS/FAIL table. Each failed job is in `.harness/blocked.md` with its reason. Send those back to the frontier tool to split or rewrite, or fix them in OpenCode. Re-run the batch: jobs that already passed are skipped.
5. Review the diff (`/review-diff` in OpenCode, or the frontier tool on the small diff only).

`hm tasks list` shows the batches and says which spec files are not valid. A spec without a check is refused.

## Spec file format

One job per file, `.harness/tasks/<batch>/NN-name.md`. Files directly under `.harness/tasks/` form the batch named `default`.

```
---
id: 02-parse-dates
files: ["src/dates.py"]
write_to: src/dates.py
max_tokens: 2048
think: false
retries: 2
check: {"type": "contains", "text": "def parse_date"}
---
## Goal
Add a function parse_date(text) to the file. It returns a datetime.date from an ISO string and raises ValueError otherwise.

## Inputs
Text the job needs, pasted here. Anything large goes in `files` instead.

## Output format
The complete new contents of src/dates.py, no commentary.
```

| Field | Meaning |
| --- | --- |
| `id` | Letters, digits, dot, dash, underscore. Unique in the batch. Defaults to the file name. |
| `files` | JSON list of paths relative to the project. Read on the Mac and added to the prompt. Total must fit one 64k slot with the reply. |
| `write_to` | Optional. The reply replaces this file only after the check passes. The old file is kept as `<file>.hm-bak`. |
| `max_tokens` | Reply room. Default 2048. |
| `think` | `true` starts with thinking on. The third try always uses thinking. |
| `retries` | Extra tries after the first. Default 2. |
| `check` | Required. One JSON line. Types below. |
| `## Goal` | Required. |
| `## Inputs`, `## Output format` | Optional. |

Check types: `python_syntax`; `json_keys` with `keys`; `json_array` with `min_items` or `exact_items`; `regex` or `not_regex` with `pattern`; `contains` with `text`; `command` with `cmd` (a list; put `{output}` where the reply file path goes), optional `cwd` and `timeout`. A `command` check may only run programs listed in `HM_CHECK_CMDS` (default: dotnet, npx, npm, node, tsc, python, python3, pytest, ruff, cargo, go, swift, make, eslint).

## What the runner does with a job

Try 1: the job as written. Try 2: the same job plus the failure reason and the previous answer. Try 3: thinking on and double `max_tokens`. If all fail, the job is written to `.harness/blocked.md` and the batch goes on. Four jobs run at the same time, one per llama-server slot. The harness never gives a failed job to a paid model.

Results land in `.harness/runs/<batch>/`: `manifest.jsonl` (one line per job), `<id>.txt` (the reply), `report.md` (the table).

## Writing good jobs (for the frontier tool)

- One output per job. Under about 3 files and 150 changed lines; reading under about 8,000 tokens.
- Every job has a check a program can run. Prefer the project's own tests via a `command` check.
- Put what the local model needs inside the spec. It sees only the goal, inputs and listed files.
- Independent jobs go in one batch. A job that needs another's output goes in a later batch.

## Rules snippets

Paste the text for your tool into the file named below. Each is short on purpose.

- Claude Code: `rules/claude-code.md` into the project's `CLAUDE.md`.
- Kiro Crew: `rules/kiro-crew.md` into the bot's instructions or steering.
- Codex: `rules/codex.md` into `AGENTS.md`.
