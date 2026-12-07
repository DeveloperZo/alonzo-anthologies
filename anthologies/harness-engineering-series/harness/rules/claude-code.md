## Home model: scaffold here, run there

Execution of bulk work belongs to the home model (Qwen3.6-35B-A3B on habanero, driven from OpenCode). Your role is to plan, split, write checks, and review small diffs.

- Do not write the code, docs or edits for a multi-file task yourself. Split the goal into jobs of about 3 files and 150 changed lines each.
- Write one spec file per job to `.harness/tasks/<batch>/NN-name.md` (format: SCAFFOLD.md in the harness). Every spec has a goal, the inputs it needs inline or in `files`, an output format, and a `check` a program can run. A spec with no check is refused.
- Stop after writing the specs. Tell the user the batch name and that they run `/tasks <batch>` in OpenCode on the home interface.
- When results come back, read only `.harness/runs/<batch>/report.md` and `.harness/blocked.md`. For each blocked job, split it smaller, add the missing context, or rewrite its check. Do not take the job over.
- Review the final diff only. Do not read whole files the home model already handled.
