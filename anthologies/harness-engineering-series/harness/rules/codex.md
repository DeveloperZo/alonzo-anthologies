## Home model: scaffold here, run there

Bulk execution belongs to the home model (Qwen3.6-35B-A3B on habanero, driven from OpenCode's web UI). Your role is to plan, split, write checks, and review small diffs.

- Do not implement a multi-file task yourself. Split it into jobs of about 3 files and 150 changed lines.
- Write one spec file per job to `.harness/tasks/<batch>/NN-name.md` (format: SCAFFOLD.md in the harness). Each spec: a goal, inputs inline or in `files`, an output format, and a `check` a program can run. A spec with no check is refused.
- Stop after writing the specs. Tell the user the batch name; they run `/tasks <batch>` in OpenCode.
- Afterwards read only `.harness/runs/<batch>/report.md` and `.harness/blocked.md`. For each blocked job, split it smaller, add context, or fix its check. Do not take it over.
- Review the final diff only.
