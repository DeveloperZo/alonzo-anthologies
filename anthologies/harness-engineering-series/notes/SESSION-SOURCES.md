# Session sources: can Studio read other harnesses' sessions reliably?

Investigation, read only. Date: 2026-12-07. Machine: lemonpepper (Windows). No harness was installed or launched. No session store was modified, copied or locked. SQLite files were opened with `mode=ro` (Cursor state db also `immutable=1` on the small db). Throwaway scripts lived in the session scratch dir and are deleted. No raw private content is quoted below: only field names, counts and structure.

## Verdict in one line

Build the first adapters for **Claude Code** and **Kiro (CLI V3 store + Kiro Crew)**. They are installed here, parsed cleanly, are append-only JSONL and carry tool calls with results, model and timestamps. Everything not installed here is **NO-GO for now** because it was not parsed; that is "unverified", not "unreadable".

Verdict counts (11 sources): GO 0, GO WITH ADAPTER TESTS 4 (Claude Code, Kiro CLI V3, Kiro Crew, Kiro IDE), NO-GO 7 (Codex, OpenCode, Cursor, Gemini CLI, Cline/Roo, Aider, Copilot Chat).

No source earns plain GO: Claude Code's docs say the transcript format is internal and "changes between versions". Every adapter needs a version check and a fixture test.

## Summary table

| Source | Installed here | Location (Windows / macOS) | Format | Documented? | Live read? | Resume? | Verdict |
|---|---|---|---|---|---|---|---|
| Claude Code | Yes (CLI on PATH; transcripts written by 2.1.330) | `%USERPROFILE%\.claude\projects\<cwd-slug>\<session-id>.jsonl`; subagents in `<session-id>\subagents\agent-*.jsonl` + `.meta.json` / `~/.claude/projects/...` | JSONL, one object per line | Path and resume: yes. Line format: "internal, changes between versions" (official docs) | Yes, append-only, no lock seen | Yes: `claude --resume <id>` or `<transcript-path>`, `--fork-session` | GO WITH ADAPTER TESTS |
| Codex CLI | No (only `~/.codex/config.toml`) | `~/.codex/sessions/YYYY/MM/DD/rollout-<ts>-<uuid>.jsonl` (both OS) | JSONL (per third-party docs) | Path via community docs; `codex resume` exists | Append-only (unverified) | `codex resume` (unverified here) | NO-GO for now (not parsed) |
| Kiro CLI | V3 store present (`~/.kiro/sessions`, written via Kiro Crew); `kiro-cli` not on PATH | `%USERPROFILE%\.kiro\sessions\<workspace-hash>\sess_<uuid>\{session.json,messages.jsonl,tool-outputs\}` / `~/.kiro/sessions/...` | JSONL events + JSON header; V2 was SQLite under `~/.kiro` | Resume flags and `/chat save` archive: yes. Store layout: no | Yes, append-only; per-session lease files in `~/.kiro/session-leases` | Yes: `kiro-cli chat --resume-id <id>`; V3 refuses a session open in another terminal | GO WITH ADAPTER TESTS (V3 only) |
| Kiro IDE | Yes (1.6.42) | `%APPDATA%\Kiro\User\globalStorage\kiro.kiroagent\{workspace-sessions\<b64 path>\<uuid>.json, <hash>\<hash>.chat}` / `~/Library/Application Support/Kiro/User/globalStorage/kiro.kiroagent/` | JSON blobs (`.json` history, `.chat` per execution) | No | Only on file write; not append-only | No external resume | GO WITH ADAPTER TESTS (read-only viewer) |
| Kiro Crew | Yes | `%USERPROFILE%\.kiro\crew\sessions\dashboard_chat-<n>-<ts>.jsonl` / same under `~` | JSONL, first line is a metadata header | No (own product, internal) | Yes, append-only, `.lock` sidecar files | Via Kiro Crew only | GO WITH ADAPTER TESTS |
| OpenCode | No (log dir only) | `~/.local/share/opencode/opencode.db` (SQLite) ; `opencode debug paths db` prints it; legacy `storage/` JSON tree | SQLite (was JSON files) | CLI path command and a server API: yes. Schema: no | Via server API (documented) | Server API / TUI | NO-GO for now (not parsed; format changed Feb 2026) |
| Cursor | Yes | `%USERPROFILE%\.cursor\chats\<hash>\<agent-id>\store.db`; `%USERPROFILE%\.cursor\projects\<id>\agent-transcripts\<id>\<id>.jsonl`; IDE: `%APPDATA%\Cursor\User\globalStorage\state.vscdb` / `~/Library/Application Support/Cursor/User/globalStorage/state.vscdb` | SQLite content-addressed blobs (JSON + protobuf); transcript JSONL; 21.8 GB KV db | No | WAL on the IDE db | No documented outside resume | NO-GO (lossy transcripts, protobuf blobs, 21.8 GB db) |
| Gemini CLI | No (only `~/.gemini/antigravity`) | `~/.gemini/tmp/<project-hash>/chats/session-*.json` | JSON; newer builds reported to use `incremental.jsonl` | Resume: yes (`gemini --resume`, `--list-sessions`). Layout: no | Unknown | Yes | NO-GO for now (not parsed; format moved) |
| Cline / Roo | No (Kilo Code settings only) | `%APPDATA%\Code\User\globalStorage\saoudrizwan.claude-dev\tasks\<id>\{ui_messages.json,api_conversation_history.json}` (Roo: its own extension id) | JSON arrays | Partly (Cline enterprise docs name the files) | Rewritten whole | In extension only | NO-GO for now (not parsed) |
| Aider | Yes (0.86.2) | `<repo>\.aider.chat.history.md` (+ optional `.aider.input.history`, `.aider.llm.history`) | Markdown, per repo | Files yes; no schema | Append-only text | `--restore-chat-history` (docs, not re-checked) | NO-GO (lossy, scattered, no run id) |
| Copilot Chat (VS Code) | Yes | `%APPDATA%\Code\User\workspaceStorage\<hash>\chatSessions\<uuid>.json` or `.jsonl` / `~/Library/Application Support/Code/User/workspaceStorage/...` | Old: full JSON. New: JSONL patch journal | No | JSONL journal is live | No | NO-GO (two formats, changing now) |

## Common run schema (proposed)

One `Run` per session, plus child `Run`s for subagents. Fields a source cannot fill stay `null`; the adapter must never invent them.

```
Run {
  run_id        string   "<harness>:<native id>"
  harness       enum     claude-code | kiro-cli | kiro-crew | kiro-ide | ...
  source_path   string   file the run came from (for deep links, never copied)
  source_format string   adapter name + detected version (e.g. "claude-code/2.1.330")
  cwd           string?  repo or workspace path
  git_branch    string?
  title         string?
  started_at    iso8601? ended_at iso8601?   (ended_at null while live)
  model         string?  (last model; per-message model lives on the message)
  parent_run_id string?  child_run_ids string[]
  resume        { supported: bool, command: string? }
  usage         { input, output, cache_read, cache_write }? (sum)
  messages      Message[]
}
Message {
  id, parent_id?, role: user|assistant|system|tool, ts?, model?
  text          string
  thinking      string?        (redacted by default)
  tool_calls    ToolCall[]
  usage         { input, output, cache_read, cache_write }?
}
ToolCall { id, name, input(json), output(text or ref), ok: bool?, started_at?, ended_at? }
FileEdit  { path, tool_call_id, kind: write|edit|delete }   // derived from tool names, flagged "derived"
```

Rules for the schema: store a reference (path + byte offset) to large tool output, do not inline it; keep an `unknown` bucket count per run so a parse that drops lines is visible.

## Source sections

### Claude Code: GO WITH ADAPTER TESTS

Evidence
- Installed. `claude --version` printed 2.1.92; the transcripts I read carry `version` 2.1.330 (an older binary is on PATH; read the version from each transcript line, not from the binary).
- 785 files under `.claude/projects`, 24 project folders on this machine. Folder name is the cwd with non-alphanumerics turned into `-` (matches the [session docs](https://code.claude.com/docs/en/sessions)).
- Parsed two sessions (5 KB and 16 MB). Line types seen: `user`, `assistant`, `attachment`, `queue-operation`, `file-history-snapshot`, `last-prompt`. Common fields: `sessionId`, `uuid`, `parentUuid`, `timestamp`, `cwd`, `gitBranch`, `version`, `isSidechain`, `entrypoint`.
- Content blocks in `message.content`: `text`, `thinking`, `tool_use` (`id`, `name`, `input`), `tool_result` (`tool_use_id`, `content`). Tool results also carry a top-level `toolUseResult` and `sourceToolAssistantUUID`. `message.usage` has `input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`; `message.model` is set (a placeholder `<synthetic>` appears on injected messages: skip it for model).
- 16 MB sample: 453 `tool_use`, 349 `tool_result`, 155 `thinking`, 54 `text`. The call and result counts differ, so the adapter must tolerate calls with no result (interrupted, or results stored on another line).
- Subagents: a folder `<session-id>\subagents\` with `agent-<id>.jsonl` and `agent-<id>.meta.json` (keys: `agentType`, `description`, `toolUseId`, `spawnDepth`, `model`, `finished`, ...) plus `.prefix.json`. `toolUseId` links child to the parent's `tool_use`.
- File edits: no dedicated record; derive from `tool_use` names (Edit, Write, MultiEdit) and `file-history-snapshot` lines.

Stability
- The format is **not** a stable contract. The docs state the entry format is internal and changes between versions, so direct parsers can break on any release. The documented route for stable data is `claude -p --output-format stream-json`, the Agent SDK, and hooks that receive `transcript_path`.
- Documented and stable: path rule, `--resume <id|name|transcript-path>`, `--continue`, `--fork-session`, `/export`.
- Format changes in the last 6 months: I found no dated changelog of line-format changes. The subagents folder with `.meta.json`/`.prefix.json` and background sessions (docs mention agent view, v2.1.257+/v2.1.285) are recent additions. Treat as "changing additively".

Live reading: append-only, no lock file seen. Docs warn that two processes resuming one session both write to one transcript, so a line order can interleave; order by `parentUuid` chain and `timestamp`, never by position alone.

Resume: `claude --resume <session-id>` from any directory (docs). Studio can show the command and cwd; it must not write into the transcript.

Privacy: tool results carry whole file contents and command output. The 16 MB sample had 0 matches for AWS keys, bearer tokens, `sk-` keys, GitHub tokens or private-key headers, and 16 email addresses. `~/.claude/.credentials.json` sits beside the transcripts: the adapter must only ever open `projects/**.jsonl` and `.meta.json`, never the parent folder wholesale. Thinking blocks should be hidden by default.

### Kiro CLI (V3 store): GO WITH ADAPTER TESTS

Evidence
- `kiro-cli` is not on PATH, but `~/.kiro/sessions/<workspace-hash>/sess_<uuid>/` holds V3 sessions on this machine (44 `.lock` files, 20 `messages.jsonl`). They were created through Kiro Crew's harness (lease files name `clientName: kirocrew`). The same store is what the CLI V3 writes; the [session docs](https://kiro.dev/docs/cli/chat/session-management/) say the CLI keeps sessions "in the database", and the [V3 migration guide](https://kiro.dev/docs/cli/v3/migration-guide/) says V3 uses a different session store from V2. I could not verify V2's SQLite path here (no `kiro-cli` data dir found), so V2 is out of scope.
- `session.json`: `schemaVersion` ("1.0.0"), `dataModelVersion` (1), `id`, `title`, `workspacePaths`, `createdAt`, `lastModifiedAt`, `modelId`, `status`, `agentMode`, plus a `_meta.kiro.customAgents` block that embeds full agent prompts (large; skip).
- `messages.jsonl`: each line `{id, timestamp, payload}`; `payload.type` is one of `user`, `assistant`, `tool_call` (`toolCallId`, `toolName`, `args`, `status`), `tool_result` (`toolCallId`, `content`, `success`), `turn_start`/`turn_end` (`turnId`, `executionId`, `stopReason`), `usage_summary` (credits, `requestIds`, context breakdown), `session_metadata`, `pending_interaction`/`interaction_resolved` (approvals), `session_start`. 2,045 lines in the 2.7 MB sample, 239 tool calls matched by 239 results. Large outputs are spilled to `tool-outputs\<tool>-<id>.txt`.
- Token counts are not per-message; `usage_summary` gives credits and context size per turn. Map to `usage` as `credits` (extra field) and leave token counts null.
- Parent and child: `~/.kiro/session-relationships` exists (only a lock file seen here). Not mapped yet.

Stability: layout is undocumented, but it carries explicit `schemaVersion` and `dataModelVersion`. That is the best version hook of all sources. Guide says V2 sessions are copied to V3 on resume, so the same conversation can appear twice.

Live reading: append-only JSONL. `~/.kiro/session-leases/sess_*.lease` hold pid and `acquiredAt`: use them to show "live". A `.index` file in each workspace folder is access-denied to my process (owner lock): do not depend on it; list by directory scan.

Resume: `kiro-cli chat --resume-id <id>`, `--resume`, `--resume-picker`, `/sessions`. V3 exits if the session is open elsewhere (docs, 3.6+), so Studio must show the command, not run it.

Privacy: the first `session_start` content and `session.json` carry the whole agent prompt and memory block. Sample had 0 key matches, 2 `secret/token = value` pattern hits (need review), 3 emails. Redact the `session_start` body and `customAgents` by default.

### Kiro Crew: GO WITH ADAPTER TESTS

Evidence
- 48 files in `~/.kiro/crew/sessions/`: `dashboard_chat-<n>-<epoch>.jsonl` plus `.lock`, `.index`, `.msg-count`, `.page-index`, `.search-cache` sidecars (ignore sidecars).
- Line 1 is a header with `_type`, `created_at`, `title`, `agent`, `model`, `workspace`, `project`, `folder_id`, `origin`, `closed`, `closed_at`, tags. Then lines with `role`: `user`, `assistant`, `tool`, `inject`, each with `ts`, and `meta`. Tool lines hold `meta.tool_call_id`, `purpose`, `input`, `output`, `kind`, `mcp_server`, `done`. Assistant lines hold `meta.turn_stats` (`elapsed_ms`, `credits`, `model`, `ttft_ms`). Largest file 836 KB: 150 tool, 4 user, 3 assistant.
- Tool call and result are one line (no pairing needed). No token counts, only credits.
- Parent/child: Kiro Crew spawns sessions; link by `~/.kiro/crew/session_map.json` and the `~/.kiro/crew/sessions` header `origin`. Not mapped yet.

Stability: internal product of the user's own stack, no public format. Changes are under the user's control, so fixture tests are cheap. Dedup caveat: the same conversation also appears in the Kiro V3 store (`session_map.json` maps Crew ids to Kiro session ids); show one run, prefer the Kiro V3 file for tool detail.

Live: append-only, `.lock` files present: read without taking the lock. Resume: only from Kiro Crew itself.

Privacy: user messages inject long prompts including system text and memory. Same redaction as Kiro CLI.

### Kiro IDE: GO WITH ADAPTER TESTS (read-only viewer)

Evidence
- `kiro.kiroagent` in globalStorage holds `workspace-sessions\<base64 workspace path>\<uuid>.json` (226 B to ~8 KB each in the folders sampled): `history[]` with `message{role,content,id}`, `title`, `sessionId`, `workspacePath`, `selectedModel`, `autonomyMode`, plus a config block with model list. And `<32-hex>\<32-hex>.chat` files (1,007 across the store): `executionId`, `actionId`, `context[]`, `chat[]` (roles `human`, `bot`, `tool`), `metadata` (`modelId`, `modelProvider`, `workflow`, `startTime`, `endTime` in epoch ms), `validations`.
- Sample `.chat`: 33 messages with start and end time; the old sample was from Feb 2026, so the layout has held at least ~9 months for that file kind.
- Tool call input/output are strings inside `chat[]` tool entries; no structured token usage.

Stability: undocumented; no changelog found. Evidence is one parsed file per kind. I rate it adapter-tests-only because I have not proven 6 months of stability beyond the one old file.

Live: the files are rewritten, not appended. Poll by mtime and re-read whole file.

Resume: none outside the IDE.

Privacy: `context[]` embeds file contents and editor problems; `.chat` files are 200 KB each. Redact `context` by default.

### Codex CLI: NO-GO for now (unverified)

Not installed: only `~/.codex/config.toml` (MCP server entry). Per third-party docs, sessions are JSONL at `~/.codex/sessions/YYYY/MM/DD/rollout-<timestamp>-<uuid>.jsonl`, and `codex resume` lists them ([format notes](https://github.com/kvsankar/agent-history/blob/master/docs/codex-format.md), [path and resume](https://betelgeuse.work/codex-resume/), [bridge tool that rewrites Claude and Codex sessions](https://github.com/FacuVCanale/session-bridge)). Many community tools read it, which is a good sign, but I did not parse a real file, found no OpenAI statement that the format is stable, and cannot claim a verdict. Revisit after the user installs Codex and runs one session; then re-run the probe. Likely outcome: GO WITH ADAPTER TESTS.

### OpenCode: NO-GO for now (unverified)

Not installed; `~/.local/share/opencode` has only `log/` (version 2.4.5 lines from 2026-12-07) and `repos/`. No `opencode.db`. Evidence that the format moved: OpenCode switched from JSON files to SQLite (Drizzle) in the v1.1.53 beta line ([plugin compatibility issue](https://github.com/code-yeongyu/oh-my-openagent/issues/1662)), and a migration bug orphaned old JSON sessions for incremental upgraders ([opencode issue 13654](https://github.com/anomalyco/opencode/issues/13654), [ccusage issue 966](https://github.com/ccusage/ccusage/issues/966)). That is a format change inside 6 months. The better route is documented: OpenCode runs one shared background server that owns sessions, with an [API reference](https://opencode.ai/docs/cli/) and `opencode debug paths db`. Since OpenCode is the user's planned harness for habaneropowder, read through the server API, not the db. Probe again once installed.

### Cursor: NO-GO (partial reader possible later)

- Installed. Three stores:
  1. `~/.cursor/projects/<id>/agent-transcripts/<id>/<id>.jsonl`: 1,141 `.jsonl` in the tree sample; lines `{role, message.content[]}` with only `text` and `tool_use` blocks. No timestamps, no tool results, no usage, no model. One 3 MB file: 276 user, 2,508 assistant, 3,938 `tool_use`. Readable but too lossy for a run view.
  2. `~/.cursor/chats/<hash>/<agent-id>/store.db` (SQLite, tables `meta`, `blobs`): `meta` value is hex-encoded JSON (`agentId`, `latestRootBlobId`, `name`, `mode`, `createdAt`); `blobs` are content-addressed, 40 JSON messages (roles system/user/assistant/tool; blocks `tool-call`, `tool-result`, `text`, `redacted-reasoning`) and 92 binary protobuf-like blobs that form the tree. Reasoning is redacted. Reading the order needs the protobuf root; undocumented.
  3. IDE `state.vscdb`: 21.8 GB, 785,651 rows in `cursorDiskKV` (`agentKv` 473,882, `bubbleId` 257,518, `composerData` 1,450), with a live WAL. Bubbles have about 65 fields.
- No documented format or export. No web check was made for Cursor changes; unknown stability. The 21.8 GB db makes casual reads risky.
- Verdict NO-GO as a source for v1. A transcripts-only "text and tool calls" reader could be revisited as a low-fidelity import.

### Gemini CLI: NO-GO for now (unverified)

Not installed (`~/.gemini` has only `antigravity/mcp_config.json`). Documented: auto-saved sessions, `gemini --resume`, `--list-sessions` ([Gemini CLI session docs](https://geminicli.com/docs/cli/session-management/), [Google blog](https://developers.googleblog.com/pick-up-exactly-where-you-left-off-with-session-management-in-gemini-cli/)). Community notes put them at `~/.gemini/tmp/<sha256 of project root>/chats/session-<date>-<id>.json` as single JSON files ([format notes](https://github.com/kvsankar/agent-history/blob/master/docs/gemini-format.md)). A [splitrail PR](https://github.com/Piebald-AI/splitrail/pull/155) says newer Gemini CLI writes `incremental.jsonl` and nested subagent session paths: a format change in the last 6 months. Not parsed; unstable by report.

### Cline / Roo Code: NO-GO for now (unverified)

Not installed (Kilo Code is, with only an MCP settings file). Per [Cline docs](https://docs.cline.bot/enterprise-solutions/monitoring/prompt-storage) and [community parser notes](https://github.com/getagentseal/codeburn/blob/main/docs/providers/vscode-cline-parser.md), each task is a folder `tasks/<taskId>/` in the extension's globalStorage with `ui_messages.json` (usage in `api_req_started` entries) and `api_conversation_history.json`. A [Cline issue](https://github.com/cline/cline/issues/7742) asks for docs on rebuilding task history, and a [Stack Overflow report](https://stackoverflow.com/questions/79807883/cline-ai-extension-history-not-loading-in-vs-code-empty-taskhistory-json-and) shows `taskHistory.json` going empty with 10 MB+ tasks. A newer standalone Cline layout was reported as different ([omnilogue issue 582](https://github.com/jhlee0409/omnilogue/issues/582)). Not parsed. Likely GO WITH ADAPTER TESTS once a real task exists.

### Aider: NO-GO (as a run source)

Installed (0.86.2). Found one `.aider.chat.history.md` (16 KB) in a worktree under `F:\Programming\williams-home-library`. It is Markdown: `# aider chat started at <date time>` headers, `####` user turns, `>` tool lines. Sample: 3 session starts, 9 user turns. No tool-call structure, no run id, no model per turn, no token fields I could rely on, and files live inside each repo, so discovery means scanning repos. It is a text log, not a run. Resume exists through aider's chat-history restore flag (from aider docs; not re-checked here). A thin "transcript only" import is possible but does not meet the run shape.

### Copilot Chat (VS Code): NO-GO

Installed. `workspaceStorage\<hash>\chatSessions\` holds 25 `.json` files (up to 13.7 MB) and 7 `.jsonl` files here. `.json`: `version` 3, `requests[]` each with `message`, `response[]` parts (`text`, `toolInvocationSerialized`, `inlineReference`, `textEditGroup`, ...), `result.timings`, `result.metadata`, agent id. `.jsonl`: a journal starting `{kind:0, v:<full snapshot>}` followed by `{kind:1, k:<path>, v:<patch>}` lines that must be replayed. So VS Code has moved from whole-file JSON to a patch journal, and keeps the flat file when it migrates ([codeburn notes](https://github.com/getagentseal/codeburn/blob/main/docs/providers/copilot.md), [splitrail PR 155](https://github.com/Piebald-AI/splitrail/pull/155)). A second store (`GitHub.copilot-chat/transcripts/`) also exists ([AI-Engineering-Coach issue 87](https://github.com/microsoft/AI-Engineering-Coach/issues/87)). Two live formats plus replay logic, undocumented, changing now: no.

## Privacy: what the bridge must redact

- Never open credential neighbours: `~/.claude/.credentials.json`, `~/.kiro/crew/.local_secret`, `token_signing.key`, `.vault`, `auth-store-staging`. Adapters open only the session file globs listed above.
- Default-hide: `thinking` blocks, Kiro `session_start` body and `customAgents`, Kiro IDE `context[]`, tool outputs over a size cap (store a reference).
- Pattern-redact on ingest and on display: AWS keys (`AKIA...`), bearer tokens, `sk-` style keys, GitHub tokens, private-key headers, `key|secret|password|token = value` assignments, `.env` contents, emails, and the home path if the user wants to share an export.
- Counts from my pattern scan (no values read out): Claude 16 MB sample, 0 key patterns, 16 emails. Kiro V3 2.7 MB sample, 0 key patterns, 2 `token/secret = value` hits, 3 emails. Cursor transcript 3 MB sample, 1 `sk-` hit, 5 assignment hits, 3 emails. So real secrets do show up in raw logs. Redaction is required, and "0 hits" is not a guarantee.
- Studio stores no copy of session text by default: index metadata (ids, titles, times, paths, offsets) and read through the source file on demand.

## Build plan (GO WITH ADAPTER TESTS sources only)

Order and reason:
1. **Claude Code**: most data (tool results, usage, model, subagents, resume), documented resume, the user runs it daily.
2. **Kiro CLI V3 store**: explicit `schemaVersion`, clean pairing of tool calls and results, lease files for liveness.
3. **Kiro Crew**: same family; also dedupe against item 2 via `session_map.json`.
4. **Kiro IDE**: read-only, lowest fidelity, last.

Shared adapter contract (every adapter):
- `detect(path) -> {ok, version}`; `list() -> RunSummary[]` (cheap: stat plus first and last line); `read(run_id, from_offset) -> Run`. Incremental read keeps a byte offset per file and only parses new complete lines (ignore a trailing partial line).
- Never write to a source. No locks taken. Open files with shared read.

Per adapter fixture test (one small committed fixture, hand-trimmed and redacted, under the adapter's `fixtures/` dir):
- Claude Code: a 12-line transcript with a user turn, assistant text, one `tool_use` with matching `tool_result`, one `tool_use` with no result, a `<synthetic>` model line, a subagent `.meta.json`. Asserts: message order by `parentUuid`, tool pairing, usage sums, unmatched call kept, child linked by `toolUseId`.
- Kiro CLI V3: `session.json` + 15-line `messages.jsonl` with `turn_start`, `tool_call`/`tool_result`, `usage_summary`, `pending_interaction`. Asserts pairing by `toolCallId`, turn boundaries, credits mapped, `session_start` body hidden.
- Kiro Crew: header + user/assistant/tool/inject lines. Asserts single-line tool pairing and `turn_stats`.
- Kiro IDE: one `workspace-sessions` json and one `.chat`. Asserts roles map and ms epoch times.

How a format change gets caught (never silent mis-parsing):
1. **Version gate.** Each adapter has a tested range: Claude Code `version` per line, Kiro V3 `schemaVersion`+`dataModelVersion`. A value outside the range marks the run `unsupported-version` in the list and shows a banner; it is not parsed as if known.
2. **Strict shapes.** Each line type is validated against a small schema (required keys and types). Unknown line type or missing required key increments `unknown_lines` for the run. If `unknown_lines / lines` passes 2%, or any required key is missing on a known type, the run is marked `degraded` and the UI shows a count. Counts are never hidden.
3. **Failing test on real data.** A `verify-adapters` script (offline, read-only) samples the newest N sessions of each installed harness, runs the adapter, and exits non-zero on any `degraded` or `unsupported-version`. Run it before Studio starts and in the test suite when sources exist. A harness upgrade then fails a check the same day, with the version named.
4. **Fixture drift.** When the check fails, the fix is: add a new trimmed fixture for the new version, extend the schema, widen the range. The old fixture stays so old sessions still pass.

Not built here by design: any write path, resume execution (Studio shows the exact command and cwd and a copy button; the user launches it), and any NO-GO source.

## What I did not check

- Nothing was probed for Codex, OpenCode, Gemini CLI, Cline/Roo (not installed): only docs and third-party notes, so those are unverified, not rejected.
- macOS paths come from docs, not from habanero. Re-run this probe there.
- "Last 6 months" format-change evidence is thin for Claude Code and Kiro (no dated changelog read). Cursor stability was not searched on the web.
- Kiro CLI V2 (SQLite) was not located on this machine.
- Parsed 1 to 3 real sessions per source; edge cases (compaction lines, very large sessions, rewound branches) are not covered.
