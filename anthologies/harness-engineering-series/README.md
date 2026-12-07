# Harness engineering series

<!--
Purpose: Entry point for the harness engineering series: where its code lives and where the model server it talks to lives.
Status: draft
Owner: zo
Human id: harness-engineering-series-readme
Update trigger: when a project is added to this series or the harness moves
Last updated: 2026-12-06
-->

Code only so far. No series prose has been written.

The home interface is OpenCode's web UI. Start at [harness/web/README.md](harness/web/README.md). The scaffold flow for frontier tools is [harness/SCAFFOLD.md](harness/SCAFFOLD.md).

| Project | What it is |
| --- | --- |
| [harness/](harness/) | A local agent harness: OpenCode 2 pointed at a home llama-server, with check runner, size log, usage report and an optional paid-model delegate. Start at [harness/HARNESS.md](harness/HARNESS.md). |

The model server's live pane (tokens per second, slots, memory, local versus paid share) is at `williams-home-library/mac-studio/ui/README.md`.

The harness needs only a model server's base URL and API key (`HOME_LLM_BASE_URL`, `HOME_LLM_API_KEY`). The server it was written for, and the offload layer that sends other agents' work to it, are in the `williams-home-library` repo under `mac-studio/`. This code does not import from them.

Status: written and tested on Windows (31 tests). Never run on a Mac.
