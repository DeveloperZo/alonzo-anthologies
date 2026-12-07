# The home interface: OpenCode's web UI on habanero

The interface is the harness. OpenCode serves its own web UI from habanero (the Mac Studio). You open it in a browser on lemonpepper (the Windows desktop). A frontier tool only scaffolds and plans (see `../SCAFFOLD.md`). The live pane for the model server is in the other repo (see the end).

Status: written on Windows, never run on a Mac. See "Untested".

## What OpenCode offers today

From the OpenCode docs ([Web](https://opencode.ai/docs/web/), [Server](https://opencode.ai/docs/server/), read 2026-12-06):

- The web UI is served by the same server as the terminal UI. `opencode serve --hostname 0.0.0.0 --port 4096` runs it in the foreground, for a supervisor such as launchd.
- Password: `OPENCODE_PASSWORD` sets a fixed password. Without it, `opencode serve` makes a new random one at every start. Browsers and other clients use HTTP Basic auth with user `opencode`. (OpenCode 1 called the variable `OPENCODE_SERVER_PASSWORD`; the launcher sets both.)
- It listens on localhost by default. Remote access beyond the LAN is `opencode pair --remote` through OpenTunnel. Not used here.
- The terminal UI can attach to the same server: `opencode --server http://habanero.local:4096`. Web and terminal share sessions.
- The server has no TLS. It speaks cleartext HTTP.

## Why this and not another UI

The user asked for the interface to be the harness. OpenCode's web UI already has chat, sessions, agents, slash commands, tool calls and diffs. Building a second chat or task app would duplicate it and drift from it. This folder adds only what the web UI lacks.

## What the web UI lacks, and what fills it

| Gap | Fill |
| --- | --- |
| Run a batch of small jobs, each with its own check, and see pass or fail per job | `lib/tasks.py`, exposed as the harness tools `hm_list_tasks` and `hm_run_tasks`, the `/tasks` command and `hm tasks`. The PASS/FAIL table appears in the OpenCode session itself, so no extra page is needed. |
| Pick up task specs a frontier tool wrote | The spec format and the rules snippets: `../SCAFFOLD.md`, `../rules/`. |
| Live tokens per second, slots, context use, memory, local versus paid share | Not in OpenCode. A read-only page in the williams-home-library repo: `mac-studio/ui/README.md`. Open it in a second tab. |
| One login for both pages, HTTPS | Not in OpenCode (cleartext, password only). See "Auth and HTTPS" below. |

## Start it on habanero

After the model server (`williams-home-library/mac-studio/install.sh`) and `../install.sh` have worked:

```
cd anthologies/harness-engineering-series/harness/web
chmod +x install-web.sh uninstall-web.sh opencode-web.sh
./install-web.sh                      # boot daemon, asks for sudo once
./install-web.sh --bind localhost     # same, but 127.0.0.1 only (for Tailscale serve)
LAUNCH_MODE=agent ./install-web.sh    # login LaunchAgent, no sudo, starts when you log in
```

Options: `--port N` (default 4096), `--workspace DIR` (default `~/Code`). It makes `~/.arbitrage/opencode_password` once (random, mode 600), installs `~/.arbitrage/harness/opencode-web.sh`, writes `com.local.arbitrage.opencode` to `/Library/LaunchDaemons` (or `~/Library/LaunchAgents`), and checks that the server answers with the password and not without it. Logs: `~/.arbitrage/logs/opencode.log` and `opencode.err.log`. Remove with `./uninstall-web.sh`.

## Open it from lemonpepper

1. On habanero: `cat ~/.arbitrage/opencode_password`.
2. In a browser on lemonpepper: `http://habanero.local:4096`. If the name does not resolve on Windows, use the Mac's IP address: `http://<ip>:4096` (`ipconfig getifaddr en0` on the Mac).
3. Sign in with user `opencode` and that password.
4. Optional: `opencode --server http://habanero.local:4096` in a terminal on lemonpepper attaches to the same sessions.

## Auth and HTTPS

- Auth: the password is always set by the launcher. The installer refuses to finish quietly if the server answers without one (it prints a warning). The launchd plist holds no secret; the launcher reads the password file.
- What is cleartext: this connection. The password and every prompt and reply cross your home network as plain HTTP. Anyone on that network could read them. Do not forward the port to the internet, ever.
- How to fix it: run `./install-web.sh --bind localhost`, then publish it over HTTPS with Tailscale (both machines on one tailnet): `tailscale serve --bg --https=443 http://127.0.0.1:4096` on the Mac. Open `https://habanero.<your-tailnet>.ts.net`. Tailscale holds the certificate. The alternative is a reverse proxy with a local certificate (for example Caddy with `tls internal`) in front of `127.0.0.1:4096`. Neither is set up by this folder.
- macOS firewall: allow incoming connections for the `opencode` program when asked.

## Untested

- All of it on a Mac: the installer, the launchd job, the launcher, `opencode serve` under launchd as a daemon (environment, `HOME`, the config under `~/.config/opencode`).
- Whether your OpenCode version uses `OPENCODE_PASSWORD` (2.x per the docs) and answers `/api/info` as the installer's check expects.
- Reaching `habanero.local` from Windows (mDNS). Use the IP if it fails.
- The model's tool calling through OpenCode, and the 64k window: run `hm doctor`.
- `lib/tasks.py` was exercised on Windows against a stand-in server only (`mac-studio/rehearsal/` in the other repo), not against the real model.

## The other repo

The model server, the offload layer, the live pane and the rehearsal rig are in `williams-home-library`, folder `mac-studio/`. Start at `mac-studio/ui/README.md`. This folder does not import from it.
