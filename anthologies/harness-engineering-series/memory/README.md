# memory: Cognee memory for Studio bots and OpenCode

Local service over [Cognee](https://github.com/topoteretes/cognee) 1.6.12 (Python >=3.10,<3.15; here 3.12). No cloud, no paid keys.

| Piece | Choice |
|---|---|
| Chat/answer LLM | OpenAI-compatible `http://127.0.0.1:11434/v1`, model `habaneropowder` (`MEMORY_LLM_*`) |
| Graph extraction LLM | `gpt-oss:20b` via the same endpoint (`MEMORY_EXTRACT_MODEL`). The 9B model is unreliable for this: see EVIDENCE.md |
| Embeddings | `nomic-embed-text` via Ollama `/api/embed`, 768 dims |
| Storage | `memory\data\` (Cognee defaults: SQLite, LanceDB, Ladybug graph), per-bot dataset |
| Service | FastAPI on `127.0.0.1:4477`, API key + Host check |

## Run
```powershell
cd memory
.\start.ps1                 # service on http://127.0.0.1:4477
.\run_evidence.ps1          # wipes data\, runs the full proof (about 4 min), writes evidence\<timestamp>\
.\verify.ps1                # re-checks newest evidence from raw files; exit 0 = all pass
```
Config: copy `.env.example` to `.env`. Routes and the OpenCode MCP snippet: `API.md`.

## Install (already done)
```powershell
uv venv --python C:\Python312\python.exe .venv
uv pip install --python .venv\Scripts\python.exe cognee fastapi uvicorn "mcp<2"
```
Exact versions: `requirements.lock.txt`.

## Switch to habanero later
Set in `.env`: `MEMORY_LLM_ENDPOINT=http://<habanero>:<port>/v1` and `MEMORY_LLM_MODEL=habaneropowder`. Set `MEMORY_EXTRACT_MODEL` and `MEMORY_EXTRACT_ENDPOINT` to the extraction model there. Changing the embedding model needs a fresh `data\` (vector size).

## Windows path trap
LanceDB fails when the data path is long ("failed to persist temp file", os error 3). `settings.py` maps `data\` to drive `M:` with `subst` (per user, no admin, resets at reboot, recreated at each start). Set `MEMORY_SUBST_DRIVE` if M: is taken. Cognee itself is told the short path through `settings.apply()`.

## Sources
[Cognee LLM providers](https://docs.cognee.ai/setup-configuration/llm-providers), [embedding providers](https://docs.cognee.ai/setup-configuration/embedding-providers), version and Python range from [PyPI](https://pypi.org/project/cognee/).
