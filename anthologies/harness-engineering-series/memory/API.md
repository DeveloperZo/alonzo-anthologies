# Memory service API

Base URL: `http://127.0.0.1:4477` (bound to 127.0.0.1 only). Start: `memory\start.ps1`.
Backed by Cognee 1.6.12. One Cognee dataset per bot (`bot_<bot>`), each with its own graph store, so bots cannot see each other.

## Auth
- Every route except `GET /health` needs the shared key: header `X-API-Key: <key>` (or `Authorization: Bearer <key>`).
- Key comes from `MEMORY_API_KEY` in `memory\.env`. Default for dev: `dev-memory-key-change-me`. Change it.
- The `Host` header must be `127.0.0.1:4477` or `localhost:4477`. Anything else gets `403 {"error":"bad_host"}`.
- Missing or wrong key: `401 {"error":"unauthorized"}`.
- `bot` must match `^[a-z0-9][a-z0-9_-]{0,47}$`, else `400`. Use the Studio bot id.

All bodies are JSON. Errors: `{"detail": "..."}` with a 4xx/5xx status.

## Routes

### GET /health  (no key)
`200 {"ok":true,"cognee_version":"1.6.12","llm_model":"habaneropowder","extraction_model":"gpt-oss:20b","embedding_model":"nomic-embed-text:latest","data_dir":"..."}`

### POST /v1/add   (fast, ~0.2s)
Store one fact. Not searchable by graph until `cognify`; `CHUNKS` search works only after `cognify` too.
```json
{"bot":"scout","text":"The user's dog is named Biscuit.","source":"remember-tool"}
```
`200 {"ok":true,"id":"<uuid>","bot":"scout","cognified":false,"ms":210}`
`text` 1..20000 chars. `source` free text (default `"api"`), kept for `list`.

### POST /v1/cognify   (slow: 30-90 s per bot with gpt-oss:20b; run in background)
Builds the knowledge graph and vector index for every un-processed item of this bot. Incremental: only new items cost time.
```json
{"bot":"scout"}
```
`200 {"ok":true,"bot":"scout","graph":{"nodes":17,"edges":19,"entities":4},"ms":60165}`
`500` if Cognee fails. Calls are serialized in one queue (Cognee's local stores are single-writer), so a long cognify delays other writes.

### POST /v1/search
```json
{"bot":"scout","query":"What is the dog's name?","type":"CHUNKS","top_k":5}
```
`type`: 
- `CHUNKS` (default): the stored passages nearest to the query. ~0.2 s, no LLM. **Always returns the nearest top_k even if none is relevant**, so filter or rank on your side, or use GRAPH_COMPLETION when you need "not found".
- `GRAPH_COMPLETION`: an LLM answer over the graph. 14-20 s. Returns `"Not mentioned."` when memory has no answer.
- `SUMMARIES`, `RAG_COMPLETION`: also accepted.

`200 {"ok":true,"bot":"scout","type":"CHUNKS","results":[{"text":"...","id":"...","document_id":"<item id>","document_name":"..."}],"ms":309}`
GRAPH_COMPLETION results: `[{"answer":"Biscuit."}]`.
A bot with nothing stored returns `results: []`. `document_id` equals the `id` from `add`/`list`.

### GET /v1/list?bot=scout
`200 {"ok":true,"bot":"scout","items":[{"id":"<uuid>","source":"remember-tool","text":"...","created":"<iso>"}],"graph":{"nodes":12,"edges":13,"entities":3}}`

### POST /v1/forget
One item: `{"bot":"scout","id":"<uuid>"}` -> `200 {"ok":true,"bot":"scout","removed":1}`. Removes the file, graph nodes and vectors of that item.
Everything of the bot: `{"bot":"scout","all":true}`.
An id that belongs to another bot: `404`.

## Suggested Studio wiring
1. `remember` tool: `POST /v1/add`, then queue `POST /v1/cognify` (debounce per bot, e.g. 30 s after last add).
2. Before a run: `POST /v1/search` type `CHUNKS`, top_k 5, put the texts in the prompt.
3. Memory panel: `GET /v1/list`, delete button calls `/v1/forget`.
4. Timeouts: add/search/list 30 s; cognify 600 s; GRAPH_COMPLETION 120 s.

## OpenCode (MCP, stdio)
Wrapper `memory\mcp_server.py` talks to this service. Put in `opencode.json` (project root) or `~/.config/opencode/opencode.json`:
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "memory": {
      "type": "local",
      "command": [
        "F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\memory\\.venv\\Scripts\\python.exe",
        "F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\memory\\mcp_server.py"
      ],
      "environment": {
        "MEMORY_URL": "http://127.0.0.1:4477",
        "MEMORY_API_KEY": "dev-memory-key-change-me",
        "MEMORY_BOT": "opencode"
      },
      "enabled": true
    }
  }
}
```
Tools: `memory_remember(text, source)`, `memory_search(query, type)`, `memory_list()`, `memory_forget(id)`. The service must be running. The MCP stdio handshake and all four tools were exercised by `mcp_check.py` (see EVIDENCE.md check 25); it has not been loaded inside a live OpenCode.
