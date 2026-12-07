27 of 27 checks pass (evidence\opencode-auth-2026-12-07T15-44-55, wiring evidence\wiring-2026-12-07T16-06-25-97928)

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
- **Studio GETs:** GET routes on Studio still need no key. They are read-only, and the page loads them.
- **Memory service:** Cognee (4477) keeps its own key (`memory\API.md`). Its MCP processes get it through OpenCode's config, which is not in agent shells.
- **Old stdout logs:** before this change, `data\logs\start.out` showed only the login file's path, never the key. Older Studio stdout logs held no key either.
