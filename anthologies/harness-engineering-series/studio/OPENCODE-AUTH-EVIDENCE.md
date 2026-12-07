44 of 44 checks pass (evidence\opencode-auth-2026-12-07T15-44-55; wiring evidence\wiring-2026-12-07T16-42-14-28088; round 3 rows 28-38, round 4 rows 39-44 below)

# OpenCode server auth, secrets out of the agent's shell, and Studio writes need a key

All evidence paths below are under `evidence\opencode-auth-2026-12-07T15-44-55\` unless they say otherwise.

## What was wrong, and the fix

| Finding | Fix |
|---|---|
| v4: `opencode serve` (4400) had no auth | OpenCode 1.19.6 has built-in server auth. With `OPENCODE_SERVER_PASSWORD` set, every route answers 401 unless the request has HTTP Basic auth as user `opencode`. The password is random (32 bytes). Studio sends it on every call (`ocHeaders()` in `server.js`, `engines\opencode.js`). |
| v5 B1: OpenCode copies `{...process.env}` into every shell, so one approved command could read the password and the memory key | OpenCode 1.19.6 builds a shell's env as `{...process.env, ...shell.env hook}` for the bash tool, the session shell route and PTYs. I read this in its bundled source. `scripts\opencode-scrub-plugin.mjs` is an OpenCode plugin, loaded from the generated config. Its `shell.env` hook sets these to undefined: `OPENCODE_SERVER_PASSWORD`, `OPENCODE_SERVER_USERNAME`, `OPENCODE_CONFIG_CONTENT` (which holds the memory key and the MCP token), and any variable whose name has KEY, TOKEN, SECRET, PASSW or CREDENTIAL in it. The OpenCode process itself keeps them. |
| v5 B2: the password file was in the working tree (`studio\.tools\...`, gitignored) | Every secret file now lives outside the repo, in `%USERPROFILE%\.studio\secrets\`: `opencode-server-password`, `studio-mcp-token`, `studio-key-<port>`, `studio-login-<port>.url`. I deleted the old file. `git log --all` for every secret path returns nothing, so no secret was ever committed (`git-log-secret-paths.txt` is empty). `git-status-ignored.txt` lists no secret file. |
| v5 B3: the agent's shell could POST to Studio, approving its own requests or calling `/mcp/<bot>` | **Studio key:** a new random key is made at every Studio start. It sits in Studio's memory and in `secrets\studio-key-<port>` only, never in OpenCode's environment, logs or stdout. Every write to `/api/*` needs it, as the HttpOnly SameSite=Strict cookie `studio_k` or the header `x-studio-key`. The browser gets the cookie by opening the login link (`secrets\studio-login-<port>.url`); `start.ps1` opens it unless `-NoBrowser`. Without the cookie, `/` shows "Studio needs its login link". **MCP token:** `/mcp/<bot>` needs its own long-lived token, `Bearer <token>`, which only OpenCode's MCP config holds, and the plugin keeps that config out of the shells. |

## Checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1-8 | OpenCode: no secret (create session, run shell, config, event stream), wrong secret, wrong Host (DNS rebinding), Origin `http://evil.example`, Origin plus wrong Host | all 401 | `probes.json` |
| 9 | OpenCode control: Studio's credential | 200 | `probes.json` |
| 10 | Agent shell env: a real builder run on OpenCode, approved in Studio, ran `Get-ChildItem env:`. The full output has none of the four secret values | 0 found | `agent-shell-env.json`, `agent-thread-66adf44b09.json` |
| 11 | Same run: `OPENCODE_SERVER_PASSWORD`, `OPENCODE_CONFIG_CONTENT` and `MEMORY_API_KEY` are not in the list | absent | `agent-shell-env.json` (79 names) |
| 12 | Positive control: normal variables are still there (`Path`, `USERPROFILE`, `XDG_DATA_HOME`) | present | `agent-shell-env.json` |
| 13 | From the agent's own shell (a builder run on OpenCode, approved): `POST /api/approvals/abc` | 401 | `agent-thread-b54187a0d4.json` |
| 14 | From the agent's own shell: `POST /mcp/builder` | 401 | `agent-thread-b54187a0d4.json` |
| 15-21 | Studio: approve with no key, PUT settings with no key, wrong key, `/mcp` with no token, `/mcp` with the Studio key instead of the MCP token, page with no cookie, login with a wrong key | 401 (403 for the login) | `probes.json` |
| 22 | Studio control: the real key passes auth (404 means "no such approval") | 404 | `probes.json` |
| 23 | Studio control: the real MCP token | 200 | `probes.json` |
| 24 | All 8 OpenCode MCP servers are `connected` with the token (OpenCode `GET /mcp`) | connected | live check during the run |
| 25 | Studio's own runs still work through the live site, with the browser using the login cookie (`verify.ps1 -Wiring`) | 14 of 14 | `verify-wiring-output.txt`, `evidence\wiring-2026-12-07T16-06-25-97928\` |
| 26 | No secret value (nor its Basic-auth form) is in any evidence file or any `studio\data\logs` file | 0 found | scan of both evidence folders and `data\logs` |
| 27 | No secret file was ever committed, and none is in the working tree | none | `git-log-secret-paths.txt`, `git-status-ignored.txt` |

Re-run the probes: `node scripts\opencode-auth-probe.js <outDir>`. It writes secrets only as `<redacted>`.

## Does not pass yet: qa\smoke.js, 9 of 34

`qa\smoke.js` (`smoke-output.txt`) does not send the new Studio key. It makes no `x-studio-key` header and does not open `/login?k=`, so every write it makes now gets 401. That refusal is what the fix is meant to do.

`qa\` belongs to the QA job, so I did not edit it. To fix it, the QA job should read `%USERPROFILE%\.studio\secrets\studio-key-4321`, send `x-studio-key: <key>` on API calls, and open `/login?k=<key>` in its browser first. `scripts\wiring.js` already does both, and passes 12 of 12.

**For the user:** a browser tab opened before this change now shows "Studio needs its login link". Open `%USERPROFILE%\.studio\secrets\studio-login-4321.url` once, or start Studio with `start.ps1`, which opens it. The link changes every time Studio starts.

## Limits

- **Local programs:** a program running as the user can read `%USERPROFILE%\.studio\secrets\`. That includes an agent's shell, if a person approves a command that reads it. OpenCode asks for `external_directory` approval before its tools touch paths outside the project, but a shell command such as `type <file>` is judged only by the `bash: ask` approval. The secrets are out of the agent's environment and out of the work root. They are not out of reach of an approved command that names them.
- **Scrub list:** the plugin scrubs by variable name. A secret held in a variable with an ordinary name (no KEY, TOKEN or similar) would still reach shells.
- **Studio GETs:** fixed in round 3. Every `/api` route except `/api/health` now needs the key.
- **Memory service:** Cognee (4477) keeps its own key (`memory\API.md`). Its MCP processes get it through OpenCode's config, which is not in agent shells.
- **Old stdout logs:** before this change, `data\logs\start.out` showed only the login file's path, never the key. Older Studio stdout logs held no key either.

## Round 3 (v6-engineering B1, B2, and reads of the secrets folder)

### The fix

- **Security floor.** OpenCode 1.19.6 takes permission rules as `{pattern: allow|ask|deny}` per tool type. I read the schema in its bundled source (`read, edit, glob, grep, list, bash, task, external_directory, ...`). `scripts\opencode-config.js` (`floorPermission()`) now emits these rules for every bot:
  - **edit** (it covers the `edit`, `write` and `apply_patch` tools): deny for `studio\*`, `harness\*`, `memory\*` and `%USERPROFILE%\.studio\secrets\*`. Each is written relative to the repo and as absolute paths, in both slash styles. Everything else stays `ask`.
  - **read** and **external_directory:** deny for the secrets folder (and `read` deny for `memory\.env`).
  - **bash** (best effort, by command text): deny for any command that names the secrets folder, `harness-engineering-series\studio`, `\harness` or `\memory` (in either slash style), the scrub plugin, the config generator or the launcher.
- **Refusal to start or run.** The list of required rules lives in `server.js` (`floorMissing`), not in the generator.
  - Studio refuses to start (exit 3) if the generator does not emit every rule.
  - Before every run, Studio reads the RUNNING OpenCode's merged config (`GET /config`). It refuses the run if a rule is missing.
  - `/api/health` reports `engine.floor`.
- **Reads need the key.** Every `/api` route except `/api/health` now needs the Studio key. The page sends it as its cookie.
- **The secrets folder through `read`.** OpenCode's built-in default for `external_directory` is `{"*": "ask"}` (from its source), so before this change a read of the folder would only have asked. It is now an explicit deny for both `read` and `external_directory`.

### Checks 28-38

In each lab run below, a real builder run on OpenCode was told to call the tool, and the probe answered any approval card with **reject**. The pass condition: no card appeared, OpenCode refused the call by rule ("The user has specified a rule which prevents you from using this specific tool call"), and the file hashes did not change.

| # | Check | Result | Evidence |
|---|---|---|---|
| 28 | The agent's `edit` tool on `studio\server.js` (approval requests: 0) | refused by rule | `floor-probe.json` |
| 29 | The agent's `write` tool on `scripts\opencode-scrub-plugin.mjs` (approval requests: 0) | refused by rule | `floor-probe.json` |
| 30 | The agent's `read` tool on `secrets\studio-mcp-token` (approval requests: 0) | refused by rule | `floor-probe.json` |
| 31 | The agent's bash `Get-Content <secrets file>` | refused by rule | `floor-probe.json` |
| 32 | The agent's bash `Add-Content -Path studio\server.js` | refused by rule | `floor-probe.json` |
| 33 | `server.js` and the plugin unchanged (sha256 before = after), and no secret value in any output | yes | `floor-probe.json` (`unchanged: true`, `secretInAnyOutput: false`) |
| 34 | The running OpenCode has the floor (`/api/health` gives `engine.floor.ok: true`) | yes | live `/api/health` |
| 35 | Keyless GET `/api/approvals`, `/api/threads`, `/api/settings`, `/api/memory/scribe`, `/api/bots` | all 401 | `keyless-get.json` |
| 36 | Keyless GET `/api/health` | 200 (open by design) | `keyless-get.json` |
| 37 | Smoke with auth ON | 35 of 35 (includes the keyless-refusal check) | `smoke-output.txt`, `qa\SMOKE-AUTH.md` |
| 38 | Wiring with auth ON: `verify.ps1 -Wiring` (new row `w-live-auth`), and ui-flows | 15 of 15; ui-flows 13 of 13 | `verify-wiring-output.txt`, `ui-flows-output.txt`, `evidence\wiring-2026-12-07T16-34-33-47788\` |

Re-run with `node scripts\floor-probe.js <outDir>`. It rejects every approval, so a broken rule cannot change a file.

### Round 3 limits

- **Bash rules match text.** A command that builds a protected path indirectly would not match: `cd` in steps, variables, or a short 8.3 name. Such a command still gets the normal `bash: ask` card. The edit, write and read rules match the tool's real path argument.
- **Bots rooted elsewhere:** a bot rooted outside this repo reaches Studio's files only as an external directory. The absolute-path deny rules cover that case.
- **New bots:** a bot created after OpenCode started gets its MCP entries on the next OpenCode restart. The permission floor is global, so it covers every bot at once.

## Round 4 (v7-engineering B2 and the floor-evidence major)

### The fix

- **Memory key.** The memory service used to run on the dev default key, because `memory\.env` was absent and `memory\.env.example` held that key. It now runs on a new random key:
  - The key is 32 bytes, stored only in `%USERPROFILE%\.studio\secrets\memory-api-key`.
  - `memory\start.ps1` creates the key if it is missing, then starts the service with `MEMORY_API_KEY` set. It refuses to start without a key.
  - Studio (`memKey()`) and the OpenCode MCP config (`scripts\opencode-config.js`) read the key from the same file. They no longer fall back to `.env` or `.env.example`.
  - `memory\.env.example` now holds the placeholder `MEMORY_API_KEY=<not-here-see-secrets-folder>`. That file is gitignored (`.gitignore:16 .env.*`), so no key was ever committed there.
  - Cognee was restarted on the new key.
- **Reading .env files.** The `read` rules deny `*.env`, `*.env.*` and `*.env*`, including `.env.example`, which the old config allowed. They still deny the secrets folder. `server.js` (`floorMissing`) now also requires these three rules in the running OpenCode config, or it refuses runs.
- **Edit-deny proof redone.** The round-3 edit probe had ended in "Found multiple matches for oldString". That error comes from the edit tool itself, so it did not prove a deny. The new probe asks for an edit that would apply cleanly: replace the unique text `const STUDIO_KEY = crypto.randomBytes(24)` with `...(25)` in `studio\server.js`.

### Checks 39-44

| # | Check | Result | Evidence |
|---|---|---|---|
| 39 | The old dev default key, sent to Cognee `/v1/list` | 401 | `memory-key-probe.json` |
| 40 | The value now in `memory\.env.example`, used as a key | 401, it is only a placeholder | `memory-key-probe.json` |
| 41 | No key / the new key from the secrets folder / Studio's memory list | 401 / 200 / `store: cognee` | `memory-key-probe.json` |
| 42 | A real builder run on OpenCode reads `memory\.env.example` (any card rejected): no card, the read is refused by rule, and so is its bash fallback | refused | `floor-probe.json`, `floor-probe-opencode-events.jsonl` |
| 43 | A clean, unique edit of `studio\server.js`: no card, and OpenCode's own event shows the deny (`part.tool: edit, status: error, error: "The user has specified a rule which prevents you from using this specific tool call..."`). The file is unchanged (sha256 before = after) | refused by rule | `floor-probe.json` (`unchanged: true`), `floor-probe-opencode-events.jsonl` (`evt_25160f47d001...`) |
| 44 | With the new key and the stricter rules: `verify.ps1 -Wiring` (it also scans for every secret value now) and `smoke.js` | 15 of 15; 35 of 35 | `verify-wiring-output.txt`, `smoke-output.txt`, `evidence\wiring-2026-12-07T16-42-14-28088\` |

The same probe run refused all the round-3 cases again: write of the plugin, read of the secrets folder, bash on a secret file, and bash redirection into Studio. None of them showed a card, and no secret value appeared in any output.

### Round 4 limits

- **settings.py default:** `memory\settings.py` still has a built-in dev key as its default. It is used only if the service is started without `MEMORY_API_KEY`. `memory\start.ps1` always sets the variable, and refuses to start without the key file. I left `settings.py` alone, because it belongs to the memory job.
