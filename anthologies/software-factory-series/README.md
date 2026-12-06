# Software Factory Series

<!--
Purpose: Entry point for the software-factory series: the design and build of ForgeAgent, a pipeline that takes a story from Ready for Dev to deployed working code.
Status: active
Owner: zo
Human id: software-factory-series-readme
Update trigger: when a new document is added or a phase completes
Last updated: 2026-12-06
-->

The software factory is a production pipeline. A story marked Ready for
Dev goes in; deployed, observed, working code comes out. The agent that
runs it is ForgeAgent.

This series lives in alonzo-anthologies because it is project work:
plans, specs, build artifacts, and running history. The private
infrastructure it deploys to (lemonpepper, `E:\WHL`) stays in
williams-home-library.

## Relationship to other series

| Series | What it is | How they connect |
| --- | --- | --- |
| software-factory-series (this) | The factory: pipeline design, ForgeAgent, stories | Runs on the harness; deploys to whl infrastructure |
| harness-engineering-series | The owned agent shell (local-crew, IHE work) | Provides the runtime the factory runs inside |
| home-library-series | The home server (lemonpepper, relay, Ollama) | The deploy target and model backend |

The factory uses the harness as its agent runtime, and deploys to the
home server. The three are separate projects with separate lifecycles.

## Documents

| File | What it covers |
| --- | --- |
| [forge-agent.md](forge-agent.md) | ForgeAgent: the full factory design, packet structure, seven steps, rules, open decisions |

## Status

ForgeAgent is designed but not yet built. The set-up order and open
decisions are in `forge-agent.md`. The next concrete step is runner
fixes (see "Set-up order" in that doc), pending a go-ahead.
