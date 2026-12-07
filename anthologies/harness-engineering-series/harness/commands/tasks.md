---
description: Run the scaffolded task specs in .harness/tasks with their checks.
agent: build
---

Call `hm_list_tasks`. If $ARGUMENTS names a batch use it, else use the only batch listed (ask if there are several). Call `hm_run_tasks` with that batch. Print the PASS/FAIL table it returns. For each FAIL, read its reason and follow the ladder in AGENTS.md. Do not do the jobs yourself.
