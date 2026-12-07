# Parity: Kiro Crew dashboard vs Studio

Parity: 0 have, 1 better, 21 partial, 10 missing (32 rows)

**Have** means the backend works and the UI shows it. **Partial** means the backend works and its test passes, but the UI does not work today: `qa\QA-REPORT.md` item 1 has the page failing at load, so no UI row can count as Have until `qa\smoke.js` passes its UI rows. **Better** means Studio does more than Kiro Crew. **Missing** means not built.

Test ids:

- Plain ids (such as `approvals-registry`) are rows in `verify.ps1`, re-derived from raw files in `evidence\<ts>\`.
- `ev:<id>` ids are rows in that run's `checks.json`.
- `smoke:"..."` ids are checks in `qa\smoke.js`.
- `shot:` ids are screenshots in `evidence\<ts>\screenshots\`.

Sources: the two reference images (Kiro Crew sidebar, VS Code Project Manager) and the Kiro Crew feature-map docs.

| # | Feature (Kiro Crew) | Studio | Evidence |
|---|---|---|---|
| 1 | Sessions sidebar: list across bots | PARTIAL | `GET /api/threads` with `state`; `ev:run-list-state`; UI dead (QA #1) |
| 2 | Sessions: folders, pin, rename | MISSING | not built |
| 3 | Sessions: search across history | PARTIAL | `ev:search`, `smoke:"search finds the thread"`; UI dead |
| 4 | Sessions: tags / columns board | MISSING | not built |
| 5 | Bots: identity, avatar, instructions, model, tools (file-defined) | PARTIAL | `hash:bots/poet.json`, `ev:bot-create`, `smoke:"bot create / edit / delete"` |
| 6 | Bots: own memory | PARTIAL | `memory-save`, `memory-use`, `memory-control`, `ev:memory-recalled` (flat list; Cognee pending) |
| 7 | Bots: goals and key results | MISSING | not built (out of scope by order) |
| 8 | Bots: own dashboard tab | MISSING | not built |
| 9 | Artifacts: versions and revert | PARTIAL | `artifact-save-update-revert`, `artifact:*` hash rows |
| 10 | Artifacts: side panel render (sandboxed) | PARTIAL | `ev:artifact-revert` (CSP sandbox header); UI dead |
| 11 | Artifacts: library | PARTIAL | `GET /api/artifacts`; UI dead |
| 12 | Artifacts: pin, folders, comments | MISSING | not built |
| 13 | Inline widgets in chat (sandboxed HTML) | MISSING | the old UI had one; the new UI has none (`public\` is owned by the design job) |
| 14 | Clickable file paths + file viewer | PARTIAL | `ev:file-api` (403 outside the root), `smoke:"IDE link: /api/file serves a repo file"` |
| 15 | Diff cards for file edits | PARTIAL | `diff-card-data`, `ev:diff`, `file.change` events (`run-events-raw`) |
| 16 | Suggested-reply chips | PARTIAL | `ev:suggestions` |
| 17 | Tool approval prompts (once / always / reject) | PARTIAL | `approval-once`, `approval-reject`, `approval-always`, `approvals-registry`; UI dead |
| 18 | Model picker per session | PARTIAL | `ev:model-per-thread` (model seen in the real request, `ollama-tap.jsonl`); QA #6 picker empty |
| 19 | Context-usage meter | PARTIAL | `ev:ctx-size`, `ev:usage-stored`, `ev:opencode-usage` |
| 20 | Schedule: recurring prompts that really run | PARTIAL | `schedule-run-now`, `schedule-timer` |
| 21 | Schedule: one-shot | PARTIAL | `schedule-timer` (one-shot pauses after it fires) |
| 22 | Background workers a bot starts and reads reports from | MISSING | not built |
| 23 | Notifications bell | PARTIAL | `notifications`; QA #4 Inbox dead |
| 24 | Apps: Discover | MISSING | not built |
| 25 | Apps: Library | MISSING | not built |
| 26 | Apps: Task Runner | MISSING | not built |
| 27 | Remote machine (second gateway, e.g. habanero) | PARTIAL | `baseUrl` is one setting; untested on habanero; llama-server `/v1` needs the opencode engine (the direct engine speaks Ollama `/api/chat` only) |
| 28 | Theme customisation (light/dark, accent, font) | PARTIAL | settings keys exist; `shot:ui-desktop-dark`, `shot:ui-desktop-light`; UI dead |
| 29 | Engine choice per bot (Studio loop or OpenCode harness) | BETTER | `opencode-engine`, `opencode-permission`, `ev:opencode-run-events` |
| 30 | Real tools in the work root (read, write, list, run) with root confinement | PARTIAL | `write-file`, `ev:root-escape`, `ev:projects-root` |
| 31 | Command deny list | PARTIAL | `deny-probes-rerun-now` (38 of 38), `denied-model`; labelled best effort |
| 32 | Projects: favourites + git repos as the work root | PARTIAL | `ev:projects-git`, `ev:projects-root` |
