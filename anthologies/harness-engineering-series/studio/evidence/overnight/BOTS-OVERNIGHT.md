# Bots tab, overnight 2026-12-08 to 2026-12-09

Live at http://127.0.0.1:4321 (Bots in the rail). Branch `mac-studio-split`, nothing pushed.
Status: built, used on the live server, checked by my own scripts and by independent single critics. **Not verified by the three-checker committee with planted defects**, so everything below is "checked", not "verified".

## What it is now
| Part | Where |
|---|---|
| Bots API: overview, detail, tools, templates, describe-it drafting (home model), preview scratch copies, instruction history, test-run tags, checked create and save, backups | `studio/bots-api.js` (mounted by 2 lines in `server.js`) |
| Gallery (cards or list, filters with counts, needs-attention sort, ranking by tokens / runs / fail rate, start card), bot page (summary strip, ask box, story timeline, tabs Usage / Threads / Runs / Outputs / Rules / Edit), create (describe it, template, or blank) with live preview chat, test-then-create | `studio/public/bots/bots.js`, `bots.css` |
| Hook into Studio | 1 line in `public/app.js`, 2 tags in `public/index.html` |
| Checks | `qa/bots-check.js --talk`, `qa/bots-tasks.js` (3 timed tasks), `qa/bots-mobile-keys.js`, `qa/tag-test-threads.js`, `qa/bots-clean.js` |
| Evidence | `evidence/overnight/bots/` (screenshots per round, `*-result.json`), `RESEARCH.md` |

Security floor: not widened. The server accepts only known tools, a work folder inside the Settings base folders and outside Studio, harness, memory and the secrets folder, and the home route only. The rules block says so on every card, the bot page and the Rules tab.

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
| Create a repo-summariser bot from a template and talk to it | 3 clicks, 30 to 40 s including a real answer on habaneropowder |
| Find which bot used the most tokens | 0 clicks (the status band shows it on arrival; falls back to 7 days when today is empty, and says so) |
| Change what a bot may do | 1 click on its ability button, saved |

## Claims and evidence
| Claim | Evidence |
|---|---|
| Creating a bot makes one that answers | `qa/bots-check.js --talk` (last green: `m2-result.json`): describe a bot, the home model drafts it (about 2 s), refine it ("make it half as long": 302 to ~190 characters), test in the preview on the unsaved draft, create, ability change from the header (write_file false to true), edit history kept, delete. 0 console errors, 0 failed requests, no test bot or scratch copy left |
| Preview talks to unsaved edits | the draft reply in `*-7-draft-preview-reply.png` was made before the bot was saved; scratch copies never appear in `/api/bots` (checked every run) |
| Real runs counted separately from test runs | `qa/tag-test-threads.js`: 101 of 111 threads tagged as test (bot is a test bot, or the first message is a prompt written in a test script); nothing deleted; the status band shows "N test runs hidden · show" |
| Phone width and keyboard | `qa/bots-mobile-keys.js` (last green: `m2m-result.json`): no sideways scroll at 390 px; `/` focuses search, `c` opens create, Enter opens a focused card, Escape closes the Talk drawer |
| Numbers match the sources | token counts are sums of each thread's own `usage` rows; Builder's 8 threads, 3 failed in 7 days and 61k tokens match `data/threads` |

## Incident (01:57, fixed)
A cleanup command of mine (PowerShell `Where-Object` over `Invoke-RestMethod` output) matched every bot and deleted all five bot files. I restored the four real ones from git, rewrote `qa-smoke-mlaa3` from its known content, and re-applied the purpose lines and example prompts through the API; the same command also wrongly tagged 14 threads as test, which I untagged by exact reason. No threads, memory or run history were lost (a bot delete removes only its file). Lost for good: the instruction-history snapshots made earlier tonight for those five bots. Guardrails since: `qa/bots-clean.js` is a dry run unless `--yes` and only matches `test-` / `zz-` ids plus ids I name (max 3); the Bots API copies a real bot's file to `data/backup/<time>/` and logs it before any save or delete; the five bot files are committed (`3a6a3b8`); a lesson was saved.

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
