window.SYS_SNAP = {
  "snapshot_at": "2026-12-09T18:51:26.764Z",
  "host": "WIN-MPISA5DBMQF",
  "probes": [
    {
      "id": "studio",
      "machine": "lemonpepper",
      "name": "Studio :4321",
      "kind": "http",
      "up": true,
      "ms": 115,
      "detail": "{\"status\":\"ok\"}",
      "open": "http://127.0.0.1:4321/"
    },
    {
      "id": "studio-task",
      "machine": "lemonpepper",
      "name": "StudioServer task",
      "kind": "task",
      "up": false,
      "ms": 0,
      "detail": "task Ready"
    },
    {
      "id": "opencode",
      "machine": "lemonpepper",
      "name": "OpenCode :4400",
      "kind": "http",
      "up": true,
      "ms": 488,
      "detail": "alive, HTTP 401 (needs auth)"
    },
    {
      "id": "cognee",
      "machine": "lemonpepper",
      "name": "Cognee :4477",
      "kind": "http",
      "up": true,
      "ms": 95,
      "detail": "{\"ok\":true,\"cognee_version\":\"1.6.12\",\"llm_model\":\"habaneropowder\",\"extraction_model\":\"habaneropowder"
    },
    {
      "id": "relay",
      "machine": "lemonpepper",
      "name": "Relay (litellm) :4000",
      "kind": "http",
      "up": true,
      "ms": 91,
      "detail": "I'm alive!",
      "open": "http://127.0.0.1:4000/ui"
    },
    {
      "id": "board",
      "machine": "lemonpepper",
      "name": "Board gatekeeper :8089",
      "kind": "http",
      "up": true,
      "ms": 89,
      "detail": "alive, HTTP 404"
    },
    {
      "id": "board-tasks",
      "machine": "lemonpepper",
      "name": "Board collector + Gatekeeper tasks",
      "kind": "task",
      "up": true,
      "ms": 0,
      "detail": "collector Running; gatekeeper Running"
    },
    {
      "id": "ollama",
      "machine": "lemonpepper",
      "name": "Ollama :11434",
      "kind": "http",
      "up": true,
      "ms": 74,
      "version": "0.40.21",
      "detail": "loaded: nomic-embed-text:latest",
      "models_loaded": [
        "nomic-embed-text:latest"
      ]
    },
    {
      "id": "lmstudio",
      "machine": "lemonpepper",
      "name": "LM Studio :1234",
      "kind": "http",
      "up": true,
      "ms": 80,
      "detail": "3 models listed"
    },
    {
      "id": "llama-test",
      "machine": "lemonpepper",
      "name": "llama.cpp test server (3.8 etc.)",
      "kind": "proc",
      "up": true,
      "ms": 0,
      "detail": "1 llama-server process(es): 46672|llama-server.exe"
    },
    {
      "id": "kirocrew",
      "machine": "lemonpepper",
      "name": "Kiro Crew gateway :5476",
      "kind": "http",
      "up": true,
      "ms": 70,
      "detail": "responds"
    },
    {
      "id": "hermes",
      "machine": "lemonpepper",
      "name": "Hermes gateway (task HermesGateway)",
      "kind": "task",
      "up": true,
      "ms": 0,
      "detail": "task Running; process running",
      "last": "2026-12-09T18:50:35.062Z",
      "task_state": "Running",
      "note": "Task state Ready with no process means the gateway is down. This is the failure that went unseen."
    },
    {
      "id": "discord-agents-hub",
      "machine": "cloud",
      "name": "Discord agents-hub bot (#shared)",
      "kind": "proxy",
      "up": true,
      "ms": 0,
      "detail": "proxy: gateway running, log age 0.0 h",
      "last": "2026-12-09T18:50:35.062Z",
      "note": "PROXY. True presence not read (needs bot token; probe refuses to read it)."
    },
    {
      "id": "factory",
      "machine": "lemonpepper",
      "name": "Factory supervisor",
      "kind": "task",
      "up": null,
      "ms": 0,
      "detail": "STOP file present; task \"Factory nightly\" Disabled; 0 matching processes",
      "state": "stopped (as intended)",
      "last": "2026-12-03T04:37:18.391Z"
    },
    {
      "id": "replay",
      "machine": "lemonpepper",
      "name": "Serennovas replay runner",
      "kind": "job",
      "up": null,
      "ms": 0,
      "detail": "idle (no replay process)",
      "last": "2026-12-09T18:49:36.658Z",
      "latest_dir": "serennovas-38"
    },
    {
      "id": "habanero-llama",
      "machine": "habanero",
      "name": "habanero llama.cpp :8080 (habaneropowder)",
      "kind": "http",
      "up": true,
      "ms": 49,
      "detail": "alive, HTTP 401 (needs auth)"
    },
    {
      "id": "habanero-meter",
      "machine": "habanero",
      "name": "habanero meter/worker :8081 (relay habanero-worker)",
      "kind": "http",
      "up": true,
      "ms": 94,
      "detail": "alive, HTTP 401 (needs auth)"
    },
    {
      "id": "habanero-meter2",
      "machine": "habanero",
      "name": "meter :8099",
      "kind": "tcp",
      "up": false,
      "ms": 2088,
      "detail": "ECONNREFUSED"
    },
    {
      "id": "splash",
      "machine": "habanero",
      "name": "Splash model :8082",
      "kind": "http",
      "up": true,
      "ms": 49,
      "detail": "alive, HTTP 401 (needs auth)"
    },
    {
      "id": "inkling",
      "machine": "habanero",
      "name": "Inkling model :8084",
      "kind": "http",
      "up": false,
      "ms": 2500,
      "detail": "TimeoutError"
    },
    {
      "id": "langfuse",
      "machine": "langfuse-box",
      "name": "Langfuse :3000",
      "kind": "http",
      "up": false,
      "ms": 2500,
      "detail": "TimeoutError"
    },
    {
      "id": "ts-lemonpepper",
      "machine": "lemonpepper",
      "name": "Tailscale: lemonpepper",
      "kind": "tailnet",
      "up": true,
      "ms": 0,
      "detail": "online; windows; 100.120.232.28",
      "last": null
    },
    {
      "id": "ts-zos-mac-studio",
      "machine": "habanero",
      "name": "Tailscale: zos-mac-studio",
      "kind": "tailnet",
      "up": true,
      "ms": 0,
      "detail": "online; macOS; 100.99.221.23",
      "last": null
    },
    {
      "id": "ts-habanero",
      "machine": "habanero",
      "name": "Tailscale: habanero",
      "kind": "tailnet",
      "up": false,
      "ms": 0,
      "detail": "not on this tailnet"
    },
    {
      "id": "ts-limesalt",
      "machine": "limesalt",
      "name": "Tailscale: limesalt",
      "kind": "tailnet",
      "up": false,
      "ms": 0,
      "detail": "offline; windows; 100.69.136.33",
      "last": "2026-12-08T20:26:26.1Z"
    },
    {
      "id": "ts-alonzos-s24-ultra",
      "machine": "phone",
      "name": "Tailscale: alonzos-s24-ultra",
      "kind": "tailnet",
      "up": true,
      "ms": 0,
      "detail": "online; android; 100.65.194.18",
      "last": "2026-12-09T14:50:00.1Z"
    }
  ]
}
;
