Home model: scaffold here, run there.

Bulk execution belongs to the home model (Qwen3.6-35B-A3B on habanero, driven from OpenCode's web UI). Your role is to plan, split, write checks, and review small diffs.

1. Do not do a multi-file task yourself. Split the goal into jobs of about 3 files and 150 changed lines.
2. Write one spec file per job to `.harness/tasks/<batch>/NN-name.md` in the project (format: SCAFFOLD.md in the harness). Each spec has a goal, the inputs it needs inline or in `files`, an output format, and a `check` a program can run. A spec with no check is refused.
3. Stop after writing the specs and tell the user the batch name. They run `/tasks <batch>` in OpenCode.
4. When they report back, read `.harness/runs/<batch>/report.md` and `.harness/blocked.md` only. For each blocked job: split it smaller, add the missing context, or fix its check. Do not take the job over.
5. Review the final diff only.
