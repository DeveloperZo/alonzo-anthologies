smoke.js 35 of 35 · ui-flows.js 13 of 13 · verify.ps1 -Wiring 15 of 15 · wiring.js 12 of 12, all with auth ON

# Tests log in the way the user does

Studio now requires its per-boot key on every `/api` route except `/api/health`. The tests get the key as follows:

- **`qa/auth.js`:** reads the key from `%USERPROFILE%\.studio\secrets\studio-key-<port>`. That folder is outside the repo, and only the test process reads it. The key is never printed, logged or put in an environment variable, so an agent's shell, which is OpenCode's child, never sees it.
- **Browsers:** they open the login link `/login?k=<key>`, as the user does. This sets the HttpOnly `studio_k` cookie. The page then loads fresh.
- **API calls:** they send the `x-studio-key` header.
- **`ui-flows.js`:** removes the key from its HAR file before exiting.
- **`verify.ps1`:** reads the same file for its live probes.

The old smoke run had 34 checks, and it was at 9 of 34 without the key. One check is new, so there are 35.

| Check | Result |
|---|---|
| **New negative check:** "no key: the same write is refused (401), and the page asks for the login link" | `POST /api/threads` and `POST /api/approvals` with no key: 401. Wrong key: 401. `GET /` with no cookie: 401. `GET /api/approvals` with no key: 401. `GET /api/health`: 200, it stays open. With the key: passes auth (404, "no such approval") |
| All other 34 checks, backend and UI in 4 sizes and themes | pass |
| `verify.ps1 -Wiring`, new row `w-live-auth` | approve with no key 401, with the key 404, `/mcp` with no token 401 |

**Test fix that is not about auth:** the keyboard check "Tab reaches the composer" used a fixed 40 Tab presses. Every run in the list is one Tab stop, and the list now holds over 50 runs, so the budget is now 40 plus the number of runs.

**Flaky run:** one smoke run failed "stop mid-run" once, with "stream ended before first delta": the model gave no text before the stream ended. The next full run passed 35 of 35. I did not change that check.

Raw outputs:

- `studio\evidence\opencode-auth-2026-12-07T15-44-55\smoke-output.txt`
- `studio\evidence\opencode-auth-2026-12-07T15-44-55\ui-flows-output.txt`
- `studio\evidence\opencode-auth-2026-12-07T15-44-55\verify-wiring-output.txt`
- `studio\evidence\wiring-2026-12-07T16-42-14-28088\ (rerun after the round-4 memory key change: still 15 of 15 and 35 of 35)`
