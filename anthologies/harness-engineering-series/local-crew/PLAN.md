# local-crew build plan

<!--
Purpose: Ordered deliverables for standing up the local-crew stack.
Status: active
Owner: zo
Human id: local-crew-plan
Update trigger: when a phase completes or a decision changes
Last updated: 2026-12-06
-->

## Outcome

One command on a Mac Studio starts a fully local agent stack: chat UI,
agent harness with MCP tools, persistent graph memory, and an Ollama
model. No data leaves the machine.

## Done when

- `bash setup.sh` on the Mac Studio completes without error
- `bash verify.sh` passes all checks
- A conversation in Open WebUI gets an agentic reply via Strands
- Cognee retains a fact from one session and recalls it in the next
- No outbound network traffic to any third-party service during a session
  (confirmed with Little Snitch or equivalent)

## Phases

### Phase 1: Docker Compose skeleton

Deliverable: `docker-compose.yml` that starts Open WebUI, Cognee, and
Ollama (via host network). Each service starts and its health check passes.

Open decisions:
- Cognee default backend is SQLite + LanceDB (embedded, no extra
  containers). Accept this for now; swap to Postgres + pgvector later
  if needed.
- Open WebUI version to pin.

### Phase 2: Strands agent wiring

Deliverable: `strands-agent/` folder with an agent definition that:
- Reads the system prompt from `strands-agent/system.md`
- Connects to Ollama on the host
- Exposes filesystem and shell MCP tools (scoped to a working directory)
- Is reachable as an OpenAI-compatible endpoint so Open WebUI can call it

Open decisions:
- Strands ACP server port.
- Whether Open WebUI calls Strands directly or via LiteLLM as a proxy.

### Phase 3: Cognee memory wiring

Deliverable: Strands agent calls Cognee's MCP server to read and write
memory on every turn. A fact saved in one session is retrieved in the next.

Open decisions:
- Cognee MCP server address inside Docker network.
- Memory scope: one store per user, or one global store.

### Phase 4: setup.sh and verify.sh

Deliverable: `setup.sh` installs Ollama and pulls the model, then runs
`docker compose up -d`. `verify.sh` confirms each service and runs the
memory round-trip test.

### Phase 5: Network isolation check

Deliverable: a one-page runbook for confirming no outbound traffic
leaves the host during a session. Tool: Little Snitch (macOS) or
`tcpdump` as a fallback.

## Parked

- Multi-user auth: Open WebUI has built-in user accounts. Enable after
  Phase 1 is stable.
- Scheduler / patrol loops: defer until the core stack is proven.
- Langfuse logging: optional add-on after Phase 3; adds observability
  without changing the data-privacy posture if kept on-machine.
- Mobile access over Tailscale: straightforward once the stack is up.

## Changed

- 2026-12-06: Initial plan. Stack chosen: Open WebUI + Strands + Cognee +
  Ollama + Docker Compose. Cognee chosen over Chroma for graph-vector
  hybrid memory and native MCP support.
