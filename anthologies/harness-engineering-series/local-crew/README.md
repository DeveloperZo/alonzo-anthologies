# local-crew

<!--
Purpose: Entry point for the local-crew project: a fully self-hosted agent harness
with chat UI, persistent memory, and MCP tool access. No data leaves the owner's machines.
Status: planning
Owner: zo
Human id: local-crew-readme
Update trigger: when the stack is first stood up, or a component decision changes
Last updated: 2026-12-06
-->

A self-hosted alternative to Kiro Crew, assembled from production-ready
open source components. One `docker compose up` on a Mac Studio and you
have a chat UI backed by an agentic harness with persistent graph memory.
Nothing phones home.

## Why

Kiro Crew (and every hosted platform) routes prompts through third-party
infrastructure. For sensitive work, the model inference can be local but
the conversation framing is not. local-crew closes that gap: the chat UI,
the agent harness, the memory store, and the model runtime all run on
hardware you own.

This is the IHE answer from the harness-engineering series: not a chat
window bolted onto a hosted service, but an owned shell.

## Stack

| Layer | Component | Why |
| --- | --- | --- |
| Chat UI | Open WebUI | Production-ready, Docker, model picker, works with Ollama |
| Agent harness | Strands (AWS open source) | Python, MCP-native, runs on any Ollama model |
| Tool layer | MCP servers (filesystem, shell) | Open spec, Strands speaks it natively |
| Memory | Cognee | Graph + vector hybrid, ships its own MCP server, fully self-hosted |
| Model runtime | Ollama | Runs on Apple Silicon, no cloud dependency |
| Orchestration | Docker Compose | One file, one command |

## Target hardware

Mac Studio (Apple Silicon). The setup targets macOS but the Docker
Compose stack runs on any Linux host with Docker and an accessible
Ollama endpoint.

## Files

| File | Purpose |
| --- | --- |
| `docker-compose.yml` | Starts Open WebUI, Cognee, and supporting services |
| `strands-agent/` | The Strands agent definition: system prompt, MCP tools, memory wiring |
| `setup.sh` | Installs Ollama, pulls the model, then starts the Docker stack |
| `verify.sh` | Smoke test: confirms each service is live and the agent responds |
| `PLAN.md` | Build plan: deliverables, sequence, open decisions |

## Status

Planning. See `PLAN.md` for the build sequence.

The Mac Studio hardware is not yet on hand. The Docker Compose stack
can be tested on any macOS or Linux machine with Docker and Ollama
in the meantime.
