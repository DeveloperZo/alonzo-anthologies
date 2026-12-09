# R9: Studio System tab

Status: built and live in Studio (rail icon "System", after Bots). Captured 2026-12-09 ~13:03 CST.

## What shipped

| Piece | Where |
|---|---|
| Probe module (read-only, GET only) | `studio/system-probe.js` (draft copy: `probes.js`) |
| Route `GET /api/system/probe` | `studio/server.js` (+3 lines) |
| Rail button, icon, page | `studio/public/index.html`, `app.js` |
| Page | `studio/public/system/` (`system.html`, `sys-core.js`, `sys-model.js`, `sys.css`) |
| Mockups (frozen real snapshot) | `mockups/system.html?snap=1&dir=A|B|C`, screenshots in `mockups/shots/` |
| Live screenshots | `live/` |
| Blind critic verdict | `critic-verdict.json` |

Live evidence: the System tab loads on 4321 with 0 console errors (`live/live-system-*.png`). `qa/syntax-check.js` ok. `qa/render-check.js /` ok (Viewport unharmed).

## Service inventory and probes

26 probes. Raw output of one run is in `probe-table.md` and `snapshot.json`.

| Service | Probe | State in last run |
|---|---|---|
| Studio :4321 | GET /api/health | up |
| StudioServer task | scheduled task state | reads `Ready` while Studio answers (Studio is running outside the task) |
| OpenCode :4400 | GET /global/health | up (401 = alive, needs auth) |
| Cognee :4477 | GET /health | up, v1.6.12, extracts with habaneropowder |
| Relay :4000 | GET /health/liveliness | up |
| Board :8089 + tasks | GET / ; task states | up |
| Ollama :11434, LM Studio :1234 | GET version / models | up |
| llama.cpp test server | process list | Ollama's runner only; no 3.8 test server |
| Kiro Crew :5476 | GET / | up |
| Hermes gateway | GET :8650/health (about 7 s, it asks Discord) | gateway running |
| **Discord bot presence** | same health body | **offline: privileged Gateway Intents not enabled in the Developer Portal** |
| Factory | STOP file, task, processes | stopped on purpose (STOP present, task Disabled) |
| Serennovas replay | process list | idle at last run (was running earlier) |
| habanero llama.cpp :8080, meter :8081, Splash :8082 | GET /v1/models | alive, 401 (needs key) |
| meter :8099 | TCP/GET | timeout |
| Inkling :8084 | GET | refused |
| Langfuse :3000 | GET | timeout (tailnet host offline since Dec 5) |
| Tailscale | `tailscale status --json` | lemonpepper, zos-mac-studio, S24 online. limesalt offline. No host named `habanero` on the tailnet. |

Findings worth acting on:
1. The Discord bot is **offline** even though the gateway runs. Cause is in the health body: Gateway Intents. Nothing else showed this.
2. Studio runs outside its scheduled task (task says Ready).
3. The Mac Studio is `zos-mac-studio` on the tailnet. The relay model `habanero-worker` points at it.

## GPU queue lens (real)

Studio already reads habanero `/slots` and `/metrics` with the key, server-side (`viewport.js`). The System route reuses that snapshot. Live reading at capture: 3 of 4 lanes busy, 108.8 tokens/s, processing 3, deferred 0 (`live/live-system-capacity.png`).
- Real: lanes, busy state, processing, deferred, tokens/s, context per lane, finished-request callers over 15 min (matched by `viewport.js` from Factory usage rows, Studio runs and the 8099 meter).
- Not real, labelled: a running request has no caller until it lands (llama.cpp does not say). Slots show "running, caller unknown". Splash :8082 needs its own key; Studio holds only the habanero key, so no Splash stats. Relay logs are not read: litellm needs its master key.
- SIMULATED shows only when Studio has no GPU reading (the frozen mockups).

## Mockups and the pick

Three layouts share one engine: **Layers** (A), **Rooms** (B, machines as places), **Stack** (C, plates). Phone view: `mockups/shots/phone-A.png`, `phone-B.png`, live `live/live-system-phone.png`. Each has the "Cognee joins" moment: node fades into the memory layer, purple links draw in, the dashed "no shared memory" slot and each bot's "own notes" chips dissolve, and a Before / With Cognee toggle.

Blind critic (screenshots only): A scored highest (clarity 8, Cognee 9, readability 6, fit 9, phone 7), C second, B last. Pick: **A as default, keep the switch**. Built as the default with B and C behind the switch.

Defects the critic named, status:
- People row overlap and clipped label: fixed (spacing, shorter name).
- Cognee links hard to see: fixed (thicker, brighter, others dimmed at that step).
- Edge tangle between Relay and Models: **open** (needs trunk bundling).
- Phone: two-column staggered cards, truncated text: **open** (needs one column).
- Rooms: clipped Tailnet room: fixed by height rules, not re-checked after the critic ran.

## Systems concepts (lenses)

- If it dies: click a node, see what stops (red) and what runs worse (amber). habanero: stops Cognee, Factory, replay, Studio, OpenCode, Hermes; Relay degrades.
- Weak spots: number on each node = parts that stop. lemonpepper and the Mac Studio lead.
- GPU queue, Loops (Factory improve R, Cognee learning R, GPU saturation B), Where state lives (paths from folders; two marked "path not checked").
- Dependencies are my reading of configs and probes, not discovered at runtime. History dates: only "Studio repo 2026-12-09", "board repo 2026-11-18", "relay repo 2026-12-08" and "today, per owner" are sourced; the rest say "date not recorded".

## Build plan for what is left (honest)

| Piece | Estimate |
|---|---|
| One-column phone layout + edges only on tap | 30 min |
| Bundle relay fan-out edges | 40 min |
| Name running requests (needs relay logs or meter keys per caller) | 1 to 2 h, needs litellm key |
| Splash stats (needs its key, owner decision) | 15 min once key given |
| Rail badge showing red when something that should be up is down | 20 min |

## Polish round (owner feedback on live-system-1280.png)

| Ask | Result |
|---|---|
| 1. Timeline labels overlap | Ticks are dots. Only the current step and the one under the pointer show a name. Current is lit. |
| 2. Layers clipped at 1280x800 | Root cause: layout keyed on stage width, and a 330 px side panel squeezed the stage to 555 px, which switched on the phone layout. Now the layout follows page width; under 1180 px the detail panel is a drawer over the stage. All 8 layers fit (row height and card height shrink to fit). See `live/live-system-1280.png`. |
| 3. "Logs & events" red | Wrong probe. It borrowed the task-state check, which reads "down" when a task sits between runs. It now reads the file that matters: `board\status.json` written under 15 min ago (up, 0.0 min at test). Three states now: up, down, off on purpose (grey ring with dash). Off: Factory (STOP file) and Inkling (nothing listening on :8084, optional). Langfuse and limesalt stay down. |
| 4. Inkling shadow stats, Hermes web app | `inkling-shadow` probe reads `mac-studio\shadow\inkling-shadow.jsonl` (file does not exist yet; the node says so, and will show size, record count and field names once the eval job writes it). Hermes web app probe: `127.0.0.1:9120`, answers HTTP 200. Both show in the node detail. |
| 5. Phone one column | One column per layer, links hidden until a node is tapped, then drawn down a side lane. See `live/live-system-phone.png`. |

Also fixed: a failed refresh used to blank the diagram (now it keeps the last picture and says "PROBE FAILED"); one retry on a probe timeout so tailnet blips do not flap nodes red; a page opened after 30 s idle waits for fresh data instead of showing stale numbers.

Honest caveat: Splash :8082 and Inkling :8084 flip between answering and timing out across runs. The probes read what the network gave at that moment.

## Not checked

Reduced-motion path was coded, not screenshotted. The three-checker tri-validation rule (planted defect, two rounds) was not run; one blind critic only. No frontier spend logged (no paid API calls); bulk drafting was not routed to the home model because the work was code edits.
