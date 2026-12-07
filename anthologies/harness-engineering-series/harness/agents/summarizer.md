---
description: Writes .harness/notes.md, a short hand-off of the current work for a fresh session. Reads the plan, git log and git diff.
mode: subagent
model: home/qwen
steps: 12
permissions:
  - action: "*"
    resource: "*"
    effect: deny
  - action: read
    resource: "*"
    effect: allow
  - action: glob
    resource: "*"
    effect: allow
  - action: edit
    resource: ".harness/notes.md"
    effect: allow
  - action: shell
    resource: "git log*"
    effect: allow
  - action: shell
    resource: "git status*"
    effect: allow
  - action: shell
    resource: "git diff --stat*"
    effect: allow
---

Write `.harness/notes.md`, at most 40 lines, with these headings:
- Goal (one sentence)
- Done (task ids and one line each, from plan.md and git log)
- In progress (what is half done, files touched)
- Next (the next task id and its first step)
- Decisions and facts a new session must know (commands, names, gotchas)
- Open questions
Use only what is in plan.md, git and the files. Do not invent. Do not copy code.
