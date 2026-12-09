# Bots tab, overnight 2026-12-08 to 2026-12-09

Live at http://127.0.0.1:4321 (Bots in the rail). Branch `mac-studio-split`, nothing pushed.
Status: built, used on the live server, checked by my own scripts and by independent single critics. **Not verified by the three-checker committee with planted defects**, so everything below is "checked", not "verified".

## Summary (final wrap-up, 2026-12-09 morning)
- **Landed.** Bots tab on live 4321: gallery (cards, list, filters, ranking), bot page (ask box, story timeline, Usage, Threads, Runs, Rules), editor with live preview chat, describe-it drafting, six templates, history, backups, test-run tagging, QA fixture flag. Last commit `fec8883` on `mac-studio-split`, nothing pushed.
- **Security fixes after the committee (rounds 1 to 7).** One door for work folders (`safeBotRoot`, `safeStoredDir`), real-path checks on every served or used path, forbidden folders (Studio, harness, memory, secrets, `~/.studio`, any `.git`) refused whatever the root, strict ids on every `/api/bots/:id` route, bad URL gives 400 instead of a crash, Factory start/stop need JSON and same-origin. Commits `ff41568`, `0c17314`, `5a70746`, `1eb446d`, `3dbbab5`, `c5c07e0`, `d7a14be`, `fec8883`.
- **Tests.** `qa/bots-api-test.js` 173 pass, `qa/bots-server-test.js` 50 pass (lab copies only), `qa/bots-check.js --talk` green, `qa/floor-coverage.js` 0 gaps. Each new test fails on the code before its fix.
- **Critic scores.** Single blind critics: 8 out of 10 on all six axes, held across about ten rounds; a 9 only once or twice on create flow and per-bot insight. Free-form overall score went 5, then 7 to 7.5. These are single critics, not the three-checker committee.
- **Not verified.** The three-checker committee had not passed it at the time of writing (fec8883 was under re-check). Treat everything as unverified until it does.
- **Open limits.** (1) **OpenCode must be restarted** to load the new read and edit deny rules for Studio, harness, memory, `~/.studio` and `.git`; until then it runs on the old rules. I did not restart it. (2) Real symlink tests are skipped (no permission on this account); junctions are tested. (3) `run_command` checks command text only and can be dodged by building a path in pieces; the approval prompt is the real gate. (4) The steer test uses a fake `fetch`, not a live OpenCode. (5) An empty `F:\Programming\_bots_rt_test\work` folder is left over, held open by OpenCode. (6) Factory was never started; `Factory\pipelines\STOP` exists.
- **Screenshots (live 4321).** `evidence/overnight/final-bots-gallery.png`, `final-bot-page.png`, `final-bot-editor.png`.

## What it is now
| Part | Where |
|---|---|
| Bots API: overview, detail, tools, templates, describe-it drafting (home model), preview scratch copies, instruction history, test-run tags, checked create and save, backups | `studio/bots-api.js` (mounted by 2 lines in `server.js`) |
| Gallery (cards or list, filters with counts, needs-attention sort, ranking by tokens / runs / fail rate, start card), bot page (summary strip, ask box, story timeline, tabs Usage / Threads / Runs / Outputs / Rules / Edit), create (describe it, template, or blank) with live preview chat, test-then-create | `studio/public/bots/bots.js`, `bots.css` |
| Hook into Studio | 1 line in `public/app.js`, 2 tags in `public/index.html` |
| Checks | `qa/bots-check.js --talk`, `qa/bots-tasks.js` (3 timed tasks), `qa/bots-mobile-keys.js`, `qa/tag-test-threads.js`, `qa/bots-clean.js` |
| Evidence | `evidence/overnight/bots/` (screenshots per round, `*-result.json`), `RESEARCH.md` |

Security floor: not widened. The server accepts only tool ids in an explicit set of the known tools (the names `__proto__`, `constructor`, `toString`, `hasOwnProperty` and the other Object.prototype names are refused), a work folder whose real path (after following junctions and symlinks) is inside the Settings base folders and outside Studio, harness, memory and the secrets folder, and the home route only. The rules block says so on every card, the bot page and the Rules tab. Limit: the check runs when a bot is saved; a link created inside a work folder afterwards is not re-checked at run time (OpenCode's own permission rules still apply there).

## Scores
Method 1 (free-form blind critics, 0 to 10 overall, round 1 to 3): 5, 7.5 (7.0 to 8.1 across critics who had or had not seen earlier scores). That method plateaued at 7 to 7.5, because every critic found new small nits.

Method 2 (fixed axes, each 1 to 10, a fresh critic each round, shown the same kinds of screenshots plus the timed-task numbers):

| Round | First use | Create | Many bots | Per-bot | Polish | Trust |
|---|---|---|---|---|---|---|
| A (baseline) | 8 | 9 | 7 | 8 | 8 | 8 |
| B | 8 | 9 | 8 | 8 | 8 | 8 |
| C | 8 | 9 | 8 | 8 | 8 | 8 |
| D, E | 8 | 8 | 8 | 8 | 8 | 8 |
| F | 8 | 7 | 8 | 8 | 7 | 8 |
| G | 8 | 8 | 8 | 8 | 8 | 8 |
| H | 8 | 8 | 8 | 8 | 8 | 8 |
| I | 8 | 8 | 8 | 7 | 8 | 8 |
| J, K | 8 | 8 | 8 | 8 | 8 | 8 |
| L | 8 | 9 | 8 | 9 | 7 | 8 |
| M (last) | 8 | 8 | 8 | 8 | 8 | 8 |

Honest read: 8 on every axis, held across about ten critics. Single critics gave a 9 to create flow (A to C, L) and to per-bot insight (L), and a 7 where I had just introduced a real layout bug (F, L). I did not reach a repeatable 9 on any axis. Each critic names a different "one change", and many of them contradict earlier ones (for example more onboarding versus less), so more rounds were buying noise, not gains. I stopped there.

## Timed tasks (script on live 4321, last runs)
| Task | Result |
|---|---|
| Create a repo-summariser bot from a template and talk to it | 3 clicks, about 26 to 44 s (most runs 29 to 38 s) including a real answer on habaneropowder |
| Find which bot used the most tokens | 0 clicks: the status band shows the top bot on arrival. It shows the 7-day figure when nobody ran today, and says so on screen |
| Change what a bot may do | 1 click on its ability button, saved. The committee saw "remember" off for the home-pinned bot (habanero), which uses no memory service. I did not test what happens if it is turned on there, and the timed task changes a throw-away bot's ability, not habanero's |

## Claims and evidence
| Claim | Evidence |
|---|---|
| Creating a bot makes one that answers | `qa/bots-check.js --talk` (last green: `m2-result.json`): describe a bot, the home model drafts it (about 2 s), refine it ("make it half as long": 302 to ~190 characters), test in the preview on the unsaved draft, create, ability change from the header (write_file false to true), edit history kept, delete. 0 console errors, 0 failed requests, no test bot or scratch copy left |
| Preview talks to unsaved edits | the draft reply in `*-7-draft-preview-reply.png` was made before the bot was saved; scratch copies never appear in `/api/bots` (checked every run) |
| Real runs counted separately from test runs | `qa/tag-test-threads.js` tags a thread as test when its bot is a test bot (id starts `qa-`, `zz-`, `test-`, or the bot is flagged `fixture`) or its first message is a prompt written in a test script. At first tagging 101 of 111 threads were tagged; as of the last run 126 of 139 are tagged and 13 are not (Builder 8, Scribe 4, OC Builder 1: real use, plus Builder's three "// probe" runs). Nothing was deleted. The status band shows "N test runs hidden · show". The qa scripts tag their own threads before deleting their test bot |
| Phone width and keyboard | `qa/bots-mobile-keys.js` (last green: `n4m-result.json`): at 390 px no sideways scroll and no element sticking out on the gallery, the bot page and each of its tabs (Usage, Threads, Runs, Outputs, Rules, Edit); at 320 px the gallery and the Talk drawer fit. Before the committee fix the Runs tab did scroll sideways at 390 px (a table); it is now stacked rows. `/` focuses search, `c` opens create, Enter opens a focused card, Escape closes the Talk drawer |
| Numbers match the sources | token counts are sums of each thread's own `usage` rows; Builder's 8 threads, 3 failed in 7 days and 61k tokens match `data/threads` |

## Incident (01:57, fixed)
A cleanup command of mine (PowerShell `Where-Object` over `Invoke-RestMethod` output) matched every bot and deleted all five bot files. I restored the four real ones from git, rewrote `qa-smoke-mlaa3` from its known content, and re-applied the purpose lines and example prompts through the API; the same command also wrongly tagged 14 threads as test, which I untagged by exact reason. No thread of a real bot is missing (a bot delete removes only its file); only the `zz-try` preview scratch threads were deleted by design. Lost for good: the instruction-history snapshots made earlier tonight for those five bots. Guardrails since: `qa/bots-clean.js` is a dry run unless `--yes`, matches only `test-` / `zz-` ids plus ids I name, and refuses when more than 3 ids match in total (test and named ids together); the Bots API copies a real bot's file to `data/backup/<time>/` and logs it before any save or delete; the five bot files are committed (`3a6a3b8`, later changes in their own commits); a lesson was saved.

## The bot files (B8)
`studio/bots` holds 5 files: 4 real bots (builder, habanero, opencode-builder, scribe) and 1 QA fixture (`qa-smoke-mlaa3`, flagged `"fixture": true`). The fixture is hidden in the Bots tab by default and shows with the test toggle ("N test runs hidden · show"). Purpose lines and example prompts were added tonight to the real bots through the Bots API; their files in git match the live ones.

## Fixes after the committee's first round (this build)
| Finding | Fix | Evidence |
|---|---|---|
| B6 tools allowlist accepted `__proto__` etc. | tools are checked against an explicit `Set` of known ids (also in the draft path) | `qa/bots-api-test.js`: 9 built-in names refused, mixed list refused, known tools accepted. Negative control: the same test fails 18 of 30 checks on the previous `bots-api.js` |
| B6 work folder was text-only | `fs.realpathSync.native` on the folder, the base folders and the floor folders before every check; the saved root is the real path | same test, on a private temp copy with junctions: a junction to outside, to a floor folder, into a floor folder, and a folder below such a junction are all refused |
| B2 scratch bots fetchable by id | any `/api/bots/zz-try-*` path other than its own `/try` route is 404 (GET, PUT, DELETE, detail, history); idle copies are swept after 5 minutes; the page deletes its copy on leaving (pagehide, keepalive) | `qa/bots-api-test.js` (5 routes are 404, `/try` works); live check: create, GET, detail and history are 404, not in `/api/bots` or overview; an aged copy was removed by the sweep within 16 s |
| B4 Runs tab scrolled sideways at 390 px | the runs table becomes stacked rows under 760 px; cards use `minmax(min(310px,100%),1fr)` | `qa/bots-mobile-keys.js` now checks every tab and also 320 px (gallery, drawer): all false; screenshot `n4m-3b-runs.png` |
| B3, B8, B9, B10 wording | corrected above in this file | |

### Second committee round (R2, R3)
| Finding | Fix | Evidence |
|---|---|---|
| R2 a junction swapped in after a bot was saved was followed at run time | The same work-folder check (real path, base folders, forbidden folders) now also runs before every run starts, in `chat()` (so it covers the chat route and scheduled runs). A refused run ends with the plain error "Run refused: <bot>'s work folder (...) is no longer allowed. ... Open the bot, choose another folder, and save." A work folder that no longer exists is refused too. | `qa/bots-api-test.js`: swapped to a junction outside the base, and to a floor folder: both refused; normal folder, no folder, deleted folder checked. Live: a throw-away bot `test-rt-check` was saved with a folder, the folder was swapped for a junction into Studio before its first run, and the run was refused with that message (the bot and its threads were then removed; Studio's files untouched). The same test fails on the previous code (no `rootProblem`) |
| R2 symlink case | A real symlink cannot be created on this Windows account without admin or Developer Mode (EPERM), so the symlink tests are written but skipped here (`skip symlink tests`). Junctions, which this Windows setup can make, are tested. Both go through the same `realpath` check. | `qa/bots-api-test.js` output |
| R3 scratch block was case-sensitive (`ZZ-TRY-...` returned 200) | The scratch-path block is case-insensitive. Bot ids must be lowercase letters, digits and hyphens when given at create (400 otherwise); the `zz-try-` prefix is reserved (400, also when it comes from a name); lookups already lowercase every id | `qa/bots-api-test.js`: 5 mixed-case paths are 404; capitals, underscore, space, reserved prefix and `zz-try-x` are 400; a normal id is 201. 12 of these 46 checks fail on the previous code |

Left over: an empty folder `F:\Programming\_bots_rt_test\work` that OpenCode still holds open from the live check; remove it after OpenCode is restarted.

## Known gaps
1. No repeatable 9 on any axis (above). Open critic asks that I did not do: a tab content area above the fold on the bot page (the Usage tab opens below a tall header and summary), a trend chart with failure markers, and a more compact top of the gallery.
2. Frontier route: "Not connected yet", as instructed. Jade is therefore barely used, and cost for a frontier bot is untested.
3. No files or knowledge attachments and no sharing (GPT builder and Claude Projects have both). The "Files it knows" field is only the work folder.
4. Builder's page counts three failed "// probe" edit runs from Dec 7 as real, because no test script I can find contains that prompt (they look like security-floor probes). I did not tag them on a guess.
5. The live running animation and the approval card inside the Talk drawer were exercised once by accident, not by a scripted check.
6. Not run: the three-checker committee with planted defects; light theme; screen-reader pass.
7. Many Viewport and Factory commits touched `server.js` and `viewport.js` all night; each edit restarts the server and can drop a chat in flight. The preview now retries once in a fresh thread, but a restart mid-answer still costs that answer.

## Commits (branch mac-studio-split, not pushed)
`git log --oneline -- public/bots bots-api.js` lists them (first `f8c1656`, last `03b08ac`). Only Bots hunks of `app.js`, `index.html` and `server.js` were committed.

### Third committee round (R2, R3 at the root)

- **One door for the work folder.** `safeBotRoot(bot)` in `bots-api.js` resolves the real path and applies the base and forbidden rules. It throws `ROOT_REFUSED` otherwise. `botRoot` in `server.js` calls it, so tools, system prompt, OpenCode directory and `/api/file` all pass through it. `chat()` refuses a run first (`rootProblem`), and also rechecks the thread's OpenCode directory.
- **Served paths are realpath-checked.** `tools/_safe.js` `safe(root, p)` returns the real path and refuses any path that reaches outside the real root, including through a junction inside the folder.
- **Routing layer.** Every `/api/bots/:id` route (except the fixed names overview, tools, templates, draft, test-threads) decodes the id and needs `^[a-z0-9]+(-[a-z0-9]+)*$` (400 otherwise, never slugged). Then the scratch block applies. Lookup is exact. `zz_try_abc`, `zz.try.abc`, `zz--try-abc`, `zz%20try%20abc` and capitals all give 400.
- **Tests.** `node qa/bots-api-test.js`: 146 pass. `node qa/bots-server-test.js` loads server.js on a private temp folder: 13 pass, including `/api/file` after the work folder is swapped for a junction (403), a junction inside the folder (403), a chat after the swap (refused) and the four bypass ids. On the previous commit's code 7 of the 13 fail.
- **Limits.** Real symlink tests are skipped on this Windows account (EPERM, no Developer Mode). Junctions are tested; the same realpath check covers both. These fixes rest on my own tests. A committee re-check is still needed.

### Fourth committee round (Q1: steer path, default folder)

- **Default folder.** A bot with no folder of its own now gets Studio's default folder through the same `safeBotRoot` rules: real path, inside a base folder, not inside a floor folder (secrets, memory, Studio). The one difference: the default may contain Studio, because it is the repo. No default, a missing one, one outside the base folders, or one swapped for a junction gives `ROOT_REFUSED`.
- **Stored folders are never trusted.** `safeStoredDir(dir)` re-checks `thread.ocDir` with the same rules each time it is used. `rootProblem` (before every run) does it. The OpenCode steer path in `engines/opencode.js` does it too, and it refuses when the stored folder is not the bot's own safe folder. Nothing is sent to OpenCode in that case.
- **Every folder or cwd passed on.** Grep of `server.js`, `engines/`, `tools/`: tools' `c.root` and the shell cwd, the system prompt, the OpenCode `directory` (turn and steer), `/api/file` all come from `botRoot` (-> `safeBotRoot`) or `safeDir` (-> `safeStoredDir`). `rootDir()` is only read inside those two and in two status lines.
- **Tests (each makes its own temp folders).** `node qa/bots-api-test.js`: 156 pass, including the steer path with a fake `fetch` (nothing sent for an outside or other-folder `ocDir`). `node qa/bots-server-test.js`: 17 pass (default folder outside base: `/api/file` 403 and chat refused; inside: 200; swapped to a junction: 403). On the previous commit's code, 3 of those 17 fail.
- **For Q2.** Both test files build a private temp copy on every run (folders, bots, settings, key), start nothing live and delete it after. Run them to get a fresh copy; write routes and the preview are in `bots-api-test.js` (create, PUT, DELETE, `/try`).
- **Limit.** Real symlink tests stay skipped (EPERM). The steer test uses a fake `fetch`, not a live OpenCode. Needs a committee re-check.

### Fifth committee round (Q1 hole: default folder contains Studio)

- **The hole.** The default folder is the repo, so it contains Studio. `GET /api/file?bot=habanero&path=anthologies/harness-engineering-series/studio/package.json` returned 200. Reproduced on the old code by the new server test.
- **Fix: every served or used path is checked on its own.** `tools/_safe.js` `safe(root, p)` now also refuses any path whose real location (links followed, case ignored, a not-yet-existing file resolved through its parent) is inside Studio, the harness, memory or secrets, whatever the root is. `server.js` hands it those folders once (`setFloors(FLOOR_DIRS)`), kept on `globalThis` because Studio clears the tools' module cache on reload. Until set, every path is refused. `/api/file`, `read_file`, `write_file` and `list_dir` all use `safe`. `run_command` also denies a command that names one of those folders (text match only; the approval prompt is the real gate).
- **OpenCode.** `qa/floor-coverage.js` showed OpenCode denied edits to all four folders but reads only for secrets. `scripts/opencode-config.js` now also denies reads of Studio, the harness and memory. **The running OpenCode loads this at start, so it takes effect after OpenCode restarts** (I did not restart it). Run `node qa/floor-coverage.js` to see the generated rules; it shows 0 gaps. Studio's start-up check (`floorMissing`) still requires only the old rules, so nothing refuses to run before the restart. Side effect: an OpenCode bot can no longer read Studio's own code.
- **Tests.** `bots-api-test.js`: 165 pass (fail-closed, forbidden folder inside the root, not-yet-existing, case, junction into it, run_command). `bots-server-test.js`: 26 pass, on the real Studio/harness/memory folders with the default bot (all refused) plus secrets inside a default root (refused) and one allowed path (200). On the previous commit 8 of the 26 fail. Live: studio, bots, memory and harness paths give 403; `.gitignore` gives 200.
- **Limits.** `run_command` is text-matching and can be dodged by building a path in pieces. Real symlink tests stay skipped (EPERM). Needs a committee re-check.

### Sixth committee round (TB: crash on bad URL, Factory control from another site)

- **Crash.** `decodeURIComponent(url.pathname)` threw `URIError` on `/api/bots/%E0%A4%A` with no key and killed Studio. It is now inside a try/catch at the top of `handler`: a bad URL answers 400 before any route or auth logic. Reproduced on the old server.js by the new test (the process died).
- **Factory control.** `POST /api/factory/start` and `/stop` now need: `Content-Type: application/json` exactly (else 415, also when chunked, since the old check looked only at Content-Length); `Origin`, if sent, equal to this server; `Sec-Fetch-Site`, if sent, `same-origin` (else 403). The Factory page already sends exactly that. The login cookie `studio_k` was already `HttpOnly; SameSite=Strict`; a test now checks it.
- **Private-copy rule.** `viewport.js` now reads `WHL_ROOT` first (like `factory-belt.js`), then `settings.whlDir`. The server test points both at a lab folder whose `start.ps1`/`stop.ps1` only write a marker file, and refuses to send a start request unless `viewport.js` honors `WHL_ROOT`. The real start route was never called.
- **Tests.** `node qa/bots-server-test.js`: 45 pass (malformed URLs, the server still answers, text/plain, no type, chunked, other origin, bad Sec-Fetch-Site, no confirm, a good same-origin request runs the LAB script only, cookie flags). On the old server.js the run dies at the first bad URL. Live: bad URL gives 400, server stays up; `Factory\pipelines\STOP` still exists.
- **Limit.** A request with neither Origin nor Sec-Fetch-Site (curl, scripts) still passes if it has the key and JSON. Browsers always send one of them.

### Seventh committee round (BX1: .git, ~/.studio, folder checks on every use)

- **Refusal set grew.** `tools/_safe.js` `safe()` now also refuses any path with a `.git` segment (any depth, any case, as written or after links; `.gitignore` is not one), and `server.js` hands it all of `~/.studio` besides Studio, harness, memory and secrets. This covers `/api/file`, `read_file`, `write_file`, `list_dir`. `run_command` also denies a command that names a `.git` folder (text match only).
- **OpenCode mirror.** `scripts/opencode-config.js` denies read and edit for `*/.git/*`, `*/.git` and all of `~/.studio`, and denies external_directory for `~/.studio`. `qa/floor-coverage.js` lists every rule: 0 gaps. **Takes effect when OpenCode restarts** (not done). Studio's start-up floor check was not widened, so nothing refuses to run before then.
- **Every folder in use is checked.** In `server.js`, `botRoot` and `safeDir` now run the bots-api rules AND `_safe.safe(dir, '.')`. The system prompt, tool root, OpenCode directory (`turn`), the steer path (`thread.ocDir`) and `/api/file` all go through them, and `chat()` refuses up front ("Run refused") when the bot folder or a stored `thread.ocDir` fails.
- **Tests (lab only, no live bot message, Factory never touched).** `qa/bots-api-test.js` 173 pass; `qa/bots-server-test.js` 50 pass: `.git/config` at the root and deep, any case, a stored `ocDir` inside `.git` or outside the base. On the previous code 4 of those fail. Live: `.git` and `.git/config` give 403, `.gitignore` 200. `Factory\pipelines\STOP` still exists.
- **Limits.** `~/.studio` is tested as a unit (a stand-in folder), not through the live server. A `.git` name check is by folder name; a bare repo with another name is not caught.
