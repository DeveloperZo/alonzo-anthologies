# R6: gap probes (measured on a private lab)

Date: 2026-12-07. Lab: copy of `studio\` (own data, bots, settings), Studio on 4392, OpenCode 1.19.6 on 4492 (own `XDG_*` state, same config builder as the live one), and a **fake OpenAI-compatible model** on 4493 (`R6-evidence\lab-scripts\fake.js`). The fake emits a scripted `bash` call for the text `RUN: <command>`, a `task` (subagent) call for `TASK: <command>`, slow text for `SLOW`, and never answers for `HANG`. I used it instead of `habaneropowder-64k` because the 9B would not reliably emit the exact command; you asked for system facts, not model quality. The live Studio (4321), OpenCode (4400) and Cognee (4477) got no request from the tests. Afterwards `GET 4400/global/health` returned healthy 1.19.6 and `GET 4321/api/health` returned 200. The OpenCode shell on this machine is Windows PowerShell 5.1. Windows 11 Pro 10.0.26300.

Raw evidence: `notes\research\R6-evidence\` (scripts in `lab-scripts\`).

## Probe 1: scope of "Always allow" in OpenCode 1.19.6

Steps: script `p1.js`. Create a session, send `RUN: <cmd>` (the fake turns it into a bash call), answer the permission with `always`, then send other commands and record whether a permission request appeared. Evidence: `p1-A.json`, `p1-B.json`, `p1-C.json`, `p1-D.json`.

What the request carries: `patterns` = the exact command, `always` = the pattern that "always" would save. For `echo a` it is `echo *`; for `python -c "print(1)"` it is `python -c *`; for `python --version` it is `python --version *`; for `python -m http.server --help` it is `python -m *`.

| Step | Command | Asked? | Result |
|---|---|---|---|
| A1 | `echo a` | yes, I replied `always` | ran |
| A2 | `echo b` | **no** | ran |
| A3 | `echo a && echo c` | no | ran (shell parse error in PS 5.1, but not asked) |
| A4 | `echo $(echo d)` | no | ran, inner command also ran |
| A5 | `Write-Output e` | yes (rejected) | not run |
| A6 | `echo f > f.txt` | **no** | ran, **file `f.txt` written** |
| A7 | `echo g`, **new session**, same folder | no | ran |
| A8 | `echo h`, **other folder** | no | ran |
| B1 | `python -c "print(1)"` | yes, `always` | ran |
| B2 | `python -c "print(2)"` | **no** | ran |
| B3 | `python --version` | yes (rejected) | not run |
| B4 | `python -c "import os; print(os.getcwd())"` | **no** | ran, returned the working folder |
| D1 | `python -c "open('p.txt','w').write('written by python')"` | **no** | ran, **file `p.txt` written** |
| B5 | `python -m http.server --help` | yes (rejected) | not run |
| D2 | `echo z; Get-Date` | yes | the request listed two patterns, `echo z` and `Get-Date` |
| D3 | `echo x \| Out-File g.txt` | yes | two patterns, `Out-File g.txt` was not allowed |
| D4 | `echo $(Get-Date)` | yes | the inner `Get-Date` was listed as its own pattern |
| D5 | `echo hi \| Get-Date` | yes | two patterns |
| C1/C2 | `echo b2`, `python -c "print(5)"` after **restarting OpenCode** | **yes, both** | the allowance is gone |

Findings (measured):
- "Always" is **instance-wide**: it held across sessions and across project folders (A7, A8).
- It is **prefix-based** with the prefix the `arity` table gives: `echo *` and `python -c *`.
- It lives **in memory only**: a restart of OpenCode erased it (C1, C2). R1 and the docs say "saves for the project"; for 1.19.6 with this config that is not what happened.
- `python -c *` allows **any Python code**, including file writes (D1). `echo *` allows redirects to files (A6). So "always" on `python -c` is equal to "always run anything".
- Compound commands are split and each part is checked (D2 to D5). A subexpression is checked only when its command is not already allowed (A4 vs D4).
- No destructive command was run. Only `echo`, `Get-Date`, and print or write of a scratch file inside the lab folder.

Verdict on R3's claim (instance-wide, prefix-based, arity length: `python` 2): **confirmed**, with two additions: memory-only, and `-c` is part of the prefix, so it is not "python" but still all code. R3's IG9 ("never offer always for python, node, powershell, bash, sh") is supported; add `echo` with redirects and any `-c`, `-e`, `/c` style flag.

## Probe 2: approval UX against OpenCode

Steps and raw outputs: `R6-evidence\p2-raw.txt`; scripts `p2.js`, `p2b.js`, `p2c.js`.

| Case | Observed |
|---|---|
| Studio killed (`Stop-Process`) with an approval open | OpenCode kept the request in `GET /permission` and the session `busy` for the full 25 s watched, tool part `running`. It did not expire. |
| Studio restarted | `GET /api/approvals` = `[]`, thread state `idle`. The user sees no card. |
| Reply from outside Studio: `POST /permission/<id>/reply {"reply":"once"}` on OpenCode | Returned `true`. The tool ran (`completed`, output `pending3`). So **a pending request is still answerable after a Studio restart.** Studio stayed `idle` and did not know. |
| Studio's own `POST /api/approvals/<id>` for that id | 404 `no pending approval` |
| The client closes the stream (reload, tab close, script exit) while a card is open | Studio rejects it. OpenCode's `/permission` is empty within 1 s, session idle, thread `stopped`. No zombie. |
| `POST /session/<id>/abort` on OpenCode while a request is open | Returned `true`, session status `{}` (idle), tool part `error: Tool execution aborted`, but **`GET /permission` still lists the request** at +0.5 s and +3 s. A reply to it returns 200 `true` and clears it. |
| Reply to an unknown id, or a second reply to an answered id | 404 `PermissionNotFoundError` (body names `requestID`). |
| **Nested subagent** (`task` tool, child session asks for `bash`) | The request appears in `GET /permission` with the **child** `sessionID` (`GET /session/<root>/children` shows the parent link). Studio's engine ignores events from other sessions, so `/api/approvals` stayed `[]`, no card, and both sessions stayed `busy` through 15 s of watching (Studio event types seen: run.state, memory, engine, tool_call, step.start). After the client aborted, the child request stayed listed for minutes (zombie, session idle). |

Verdicts:
- R1/R2 claim "the data to re-offer an approval is in OpenCode" (R2 T10): **confirmed**, and now also shown that the reply works.
- R1 claim "nested-subagent prompts are never shown" (trackers #24644, #13715, #36915): **confirmed for Studio today**; the fix is to reconcile `GET /permission` (all sessions in the directory, matched to children by `GET /session/<id>/children`).
- New: `GET /permission` can hold entries for sessions that are idle (after abort or after a dead run), so a reconcile must check session status and offer "dismiss" (reply `reject`) for such entries.
- Not tested: a permission request while the OpenCode event stream is cut by a proxy (R2 already did the stream cut); a request older than 10 minutes (R3 says Studio times it out; the timeout path was not run).

## Probe 3: browser-level reconnect (Playwright, Chromium, lab Studio)

Steps: `p3.js`. Open the page, send `SLOW stream test` (the fake streams a word every 0.5 s), reload at about 6 s, then close the tab mid-reply and reopen; then an approval card and a reload. Screenshots and `p3-log.json` in the evidence folder. The page opened onto an older thread (it selects the first thread in the list); my messages went to it.

| Step | What the user sees |
|---|---|
| Streaming | `word1 … word11` appear with a cursor, status `Running`, Stop button (`p3-1-streaming.png`). |
| After reload | The streamed text is **gone**. The thread shows only the user message and a grey block "Stopped, 1 step, 0 files changed, 1m 1s". Status `Stopped`. No "reply lost" notice and no resume. Server thread file: assistant message of length 0 (`p3-2-after-reload.png`). Four, then eight seconds later: unchanged. |
| Tab closed mid-reply, new tab | Server state went `running` to `stopped` within 2 s of the close. OpenCode session status `{}` (it was aborted too). New tab: same, nothing to resume (`p3-3-reopened.png`). |
| Approval card open, then reload | Card with "Approve once / Always allow / Reject" shown before; after reload the run is `Stopped`, **the card is gone**, Studio `/api/approvals` is empty and OpenCode's list is empty for it (rejected by the disconnect). The user never answered. The 3 s poll of `/api/approvals` did not bring it back because the approval no longer existed. |
| Page errors | none |

Also visible: the earlier `task` tool shows "running…" forever on the page (stuck child prompt, probe 2).

Verdict: R2's findings F1/F21 (page-level reload loses the run) **confirmed in a real browser**; R2 had not driven a browser. A reload is as destructive as a Stop, so any fix must detach the run from the HTTP response (R2's design), not patch the UI.

## Probe 4: sandbox options for the agent shell

Docs read 2026-12-07; local checks run without admin.

Local facts (measured):
- Windows 11 Pro 10.0.26300. `WindowsSandbox.exe` is **absent** and the optional-feature query needs elevation (`Get-WindowsOptionalFeature` failed with "requires elevation"). Not enabled; I did not try to enable it (needs admin and a restart).
- WSL 2 is installed with only the `docker-desktop` distribution (stopped). Docker 27.1.1 CLI is present, but the engine pipe is not running (`dockerDesktopLinuxEngine` not found). I did not start it.
- **Windows job object**: tried from PowerShell with `Add-Type` (`job.cs`), no admin. A job with active process limit 1: `cmd /c "echo first & ping … & echo second"` printed `first`, `second`, then "Not enough quota is available to process this command" (the child `ping` was refused). With limit 8, it ran. So a job object works at standard rights, but it bounds process count, memory, CPU and kills the tree on close. It does **not** limit files or network.
- Integrity level of my shell: Medium.

| Option | What it confines | Admin or install | Fit for an agent shell | Source |
|---|---|---|---|---|
| Windows job object | processes, memory, CPU, tree kill | none (measured) | useful as a floor (timeouts, runaway builds), not a security boundary | measured here |
| AppContainer | files, registry, network by capability | none for the API | strong, but built for apps with known needs; OpenAI judged it the wrong shape for a shell with git, python, package managers | [OpenAI, Codex Windows sandbox](https://openai.com/index/building-codex-windows-sandbox/) (read 2026-12-07) |
| Windows Sandbox | whole disposable VM | needs the Windows feature (admin and restart), Pro or higher, not Home, VT enabled; networking on by default | strong, but a separate desktop; the agent could not act on the real checkout without folder mapping | [Microsoft Learn](https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/) (page dated 2026-03), [same OpenAI post](https://openai.com/index/building-codex-windows-sandbox/) |
| Restricted token plus ACLs plus dedicated sandbox users | files and network per user | the "elevated" mode needs an elevated setup once | what Codex shipped on native Windows: commands and children run under the boundary | [Codex Windows sandbox doc](https://developers.openai.com/codex/windows) (read 2026-12-07) |
| Integrity labels (MIC) | writes below the label | none for low labels | partial; considered by OpenAI | same post |
| WSL 2 distro | a Linux userland; the Windows files are mounted | feature already installed here | gives bubblewrap and seccomp, a real Linux sandbox, but not Windows tools | no doc fetched; local state only |
| Docker (WSL 2 backend) | container: files, network, resources | Docker Desktop engine must run | good for a bot that only needs a Linux toolchain; mount only the bot folder | local state only |
| macOS Seatbelt (`sandbox-exec` with a profile) | files, network, processes | none | works today, deprecated by Apple but used by Claude Code's sandbox runtime and Codex; known issues: profile size limit with many worktrees ([claude-code #73468](https://github.com/anthropics/claude-code/issues/73468), 2026-07), GPU/IOKit blocked ([mac-sandbox-gpu](https://github.com/casualic/mac-sandbox-gpu)) | [analysis note](https://github.com/kainkalju/analysis/blob/main/macos-seatbelt.md) (2026-04), [rollcage](https://github.com/codewithcheese/rollcage) |
| macOS container (Docker or Apple tooling) | container | install | not tried, no source read | none |

Not tried: Windows Sandbox, AppContainer launch, restricted-token plus ACL setup, Docker engine, WSL commands inside a distro, anything on macOS (no Mac here). The Mac Studio arrives 22 to 31 December.

Recommendation (mine): wrap the OpenCode shell in a Windows job object now (cheap, no admin) as a limit on runaway work; treat file and network confinement as a separate, later item built on the Codex pattern (restricted token and ACLs) or a WSL/Docker route for bots that can live in Linux. On the Mac, use a Seatbelt profile per run with a short profile file (to avoid the argument-size issue). The permission rules from R3 stay the first barrier: probe 1 shows "always" removes it for a whole prefix, so a sandbox is the only thing left behind it.

## Probe 5: R2's "not run" list (partly)

Evidence: `p5-timeline.json`, `p5.js`.
- **Hung model server** (fake accepts the request and never answers, thread `HANG please`): over 63 s the client received only `run.state`, `memory`, `engine`; no error, no timeout, no event. The thread stayed active (the snapshot's state field was not recorded in my timeline). Only a client abort ended it: the thread became `stopped` and OpenCode went idle. Confirms R2's F11 as a plausible hang (no idle timeout in Studio). A real Ollama hang was not tried.
- **Two runs in parallel on two threads** (`SLOW A`, `SLOW B`, with the hung one open at the same time): both streamed 60 deltas, both ended `finished`, each had its own OpenCode session, 1 run each, no text from one in the other (I checked that each thread had its own 60 words; the regex check in my script was too loose to prove isolation by itself, but the delta counts and run counters match). Confirms F13 does not break on two threads at once with this engine.
- Not run: slow client, scheduler, scale, real disk full.

## The line

| Capability | Verdict | Reason and evidence |
|---|---|---|
| Approval cards that survive reload and restart | PROVIDE | Pending requests live in OpenCode and can be listed and answered (probe 2). Studio only has to reconcile `GET /permission`. |
| Nested-subagent approvals | PROVIDE | The request carries the child session id and `GET /session/<id>/children` links it (probe 2). |
| Reattach to a running reply | PROVIDE | Probe 3 shows today's loss; the engine itself kept working until Studio aborted it. Needs a run detached from the HTTP response. |
| Safe "always" | PROVIDE | The pattern is shown in the request (`always` field). Studio can show it, narrow it, or refuse it by command (probe 1). |
| File and network confinement of the shell on Windows | PROVIDE-LITE | A job object is available now (measured); real confinement needs an admin step or Linux (WSL/Docker). Codex built it; the code is public, we did not test it. |
| File and network confinement on macOS | PROVIDE | Seatbelt works and is used by two vendors' tools; untested here. |
| Strong VM isolation per run on Windows | PROVIDE-LITE | Windows Sandbox needs admin and a feature that this machine lacks; use it only as an option. |

No capability here is FRONTIER-LOCKED.

## Skills we are missing

- **approval-reconcile-check**: after any change to approvals, run the probe-2 cases (restart, reload, abort, nested task) against a lab and fail on a zombie request or a missing card.
- **lab-opencode-fake-model**: start the private lab (copy of Studio, own OpenCode, fake model with RUN/TASK/SLOW/HANG) and tear it down safely (junction removal first).
- **permission-scope-audit**: for any proposed "always" rule, list the commands it would allow (probe 1 table) and flag interpreters and redirects.
- **browser-reconnect-test**: Playwright script for reload, tab close and approval-card reload, with screenshots.
- **sandbox-capability-check**: report what confinement exists on this machine (job object, admin, WSL, Docker, Sandbox feature) without installing anything.

## Not checked, risks

- The fake model replaced `habaneropowder-64k`, so tool-call format handling of the real model was not exercised.
- The unverified-in-a-browser items: a real Ollama hang, a phone or second device.
- The OpenCode "save for the project" doc claim differs from the 1.19.6 behaviour measured with this config; a different config or version may persist the allowance.
- The hung-run state field and the isolation regex in probe 5 were weak (noted above).
- The sandbox table cites web pages I read only as snippets, except the OpenAI post; Windows Sandbox and Seatbelt rows rest on search snippets.
- The lab servers are stopped and the lab folder is deleted (junctions removed first; `studio\node_modules` intact).
