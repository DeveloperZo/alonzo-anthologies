Goal
Summarize progress and key facts for a new session to continue the harness engineering work.

Done
T/001: Created project structure - files touched: .harness/, demo/.work/
T/002: Set up basic project scaffolding - files touched: .harness/tasks/, AGENTS.md

In progress
T/003: Implementing harness engine core logic - files touched: src/, tests/

Next
T/004: Add integration tests for core functionality

Decisions and facts a new session must know
- Project root is at C:\Users\awill\.kiro\crew\scratch\4cfcefcd\aa-demo\anthologies\harness-engineering-series\harness\demo\.work\
- All work stays on this machine; no external dependencies
- Use small tasks: ~3 files, ~150 lines, ~8k tokens per task
- Verify with hm_run_checks before marking complete
- Never edit tests to pass; only add code/files to fix failures

Open questions
- What specific features should T/004 test?
- Are there existing test cases in .harness/tasks/ that need updating?
