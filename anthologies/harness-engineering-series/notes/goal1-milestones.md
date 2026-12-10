# Goal 1: bring the user's ideas to life. State and candidate milestones

Read only. Read 2026-12-06. Repos: `F:\Programming\alonzo-anthologies` (AA) and `F:\Programming\williams-home-library` (WHL). Nothing was changed or run except one HTTP GET on the site.

## 1. Inventory

States: idea / scaffold / partial / working / deployed. "Claimed" means the repo says it, and I did not run it.

| # | Project | Repo and path | State | Last activity | Evidence |
|---|---|---|---|---|---|
| 1 | Website (Quartz site) | AA `anthologies/website-series/site` | deployed | 2026-11-23 (series); main last 2026-11-29 | `https://alonzo-anthologies.pages.dev` returned 200 today. `wrangler.toml`, `build.sh`. `_KNOWLEDGE/Context/deployment.md` |
| 2 | Resume SPA + applications | AA `resume-series/resumeContent` | deployed (served at /resume; gave 308 redirect) | 2026-11-29 | Built into the site by `build.sh`. Application files are gitignored (private). 3 files tracked |
| 3 | Gatekeeper's Protocol series | AA `gatekeeper-series` | idea / plan only | 2026-11-24 | README: "planning only. No code lives here yet." 3 projects planned (validation, knowledge, workbench) |
| 4 | Harness engineering (OpenCode + home llama-server) | AA `harness-engineering-series/harness` | partial: written, 31 tests claimed on Windows, never run on a Mac | 2026-12-06 | README "written and tested on Windows (31 tests). Never run on a Mac." Branch `mac-studio-split` only, not on main |
| 5 | Mac Studio model server + offload layer | WHL `mac-studio/` | partial: 38 offline tests claimed, never run on the Mac | 2026-12-06 | `mac-studio/README.md`, `OFFLOAD.md`. Hardware due Dec 22-31 (CONTEXT.md). Branch `mac-studio-split` only |
| 6 | Live pane for the home model | WHL `mac-studio/ui` | scaffold / partial: runs against stand-in server only | 2026-12-06 | `mac-studio/rehearsal/` (fake llama-server + runner) |
| 7 | Home relay (LiteLLM) + Ollama + Langfuse logging | WHL `server/`, `client/` | was working; DOWN today | 2026-11-27 | `board/status.json`: relay, Langfuse, Open WebUI, Docker all down since 2026-12-05T07:30Z. Ollama up |
| 8 | Hardening (keys, closed ports, backups) | WHL `server/hardening` | working (backup-db last result 1 = failing) | 2026-11-27 | README "Hardened 2026-11-22/23". `backup-db` alert in `status.json` |
| 9 | Live board (home status page) | WHL `board/` | working: collector up, board container down | 2026-12-06 (status.json fresh) | `status.json` written every few seconds. 19 alerts active |
| 10 | Factory (agent story runner) + stories + ledger | WHL `Factory/`, `stories/`, `ledger/` | partial: runs but failing | 2026-12-03 | `Factory/log.md` tail: `entitlements-relational-c9..c13` fail "Filename too long" (Windows path). `M-MONO-016-s1` verify=fail since 2026-11-27. Many `factory/*` branches |
| 11 | RENT-1: rent model time to 5 outsiders | WHL `stories/RENT-1` | idea (draft story, not Ready for Dev) | 2026-11-27 | `stories/RENT-1/*.md`: "Step: 1 Designate" |
| 12 | Gatekeeper agent (trust stack for hardening) | WHL `board/gatekeeper.*` | partial: port 8089 chat answers, port 8094 agent closed | 2026-11-27 | `status.json` inventory: gatekeeper-chat up, gatekeeper-agent down |
| 13 | AI governance / SDLC articles, explainers | AA `_KNOWLEDGE`, `ai-systems-explainer.html`, `what-can-i-do.html`, `career-as-system-v1.*` | partial: drafts, not published as series prose | 2026-11-23 | `sdlc-articles.md`. Branch `feat/sdlc-kitchen-plates` unmerged |
| 14 | Play-mode achievements (resume SPA) | AA branch `feat/play-mode-achievements` | unmerged branch | 2026-11-09 | `git branch -a` |
| 15 | Local-models skill / ask-local client | WHL `client/` | working, in use (claimed) | 2026-11-18 | `client/ROUTING.md`, `ask-local.ps1`; needs relay up (it is not) |

Activity: AA 115 commits and WHL 90 commits across all branches since 2026-11-06. Both `main` branches are stale: AA main 2026-11-29, WHL main 2026-11-27. The newest work (2026-12-06) is only on `mac-studio-split` in both repos.

## 2. "Finished and useful", in the repo's own words

- Site: published at pages.dev and serves the resume. Already met.
- Home model (WHL README): "a frontier tool is the harness and hands token-heavy work to the local models to cut frontier cost" (CONTEXT.md, 2026-11-18). Thin exit test: a chat answered from the desktop through the relay.
- Mac Studio (`mac-studio/README.md`): "frontier tokens per day" is the measure, plus subtasks the local model finished with checks passing. Goal there: frontier tokens "go to zero".
- Harness: OpenCode web UI on the Mac is "the home interface".
- Gatekeeper series: "Nothing passes from 'an agent said so' to 'verified' without evidence a person can read."
- RENT-1: five outside people see their charge.

## 3. What can be measured cheaply

- Count of projects by state (hand-kept table, this file).
- Days since last commit on main and on any branch: `git log --all -1 --format=%ct`.
- Unmerged work: `git branch --no-merged main` per repo (AA: several; WHL: about 40 `factory/*`).
- Deployed and reachable: HTTP status of the site and the home services.
- Tests passing per project (see section 4 for the commands).
- Home model share of tokens: `mac-studio/offload/offload_report.py --json` (once habanero runs).
- Failing services: `board/status.json` `alerts.active` count.

## 4. What is already in place

- Tests: harness 31 and offload 38 (claimed in READMEs). Commands from the READMEs: `python mac-studio/offload/tests/test_offload.py` style; check `mac-studio/offload/tests/` and `anthologies/harness-engineering-series/harness/tests/` for the exact runner. I did not run them.
- CI: WHL has `.github/workflows/board-structure.yml` only. AA has no `.github` folder. Cloudflare Pages builds AA on push to main.
- Verify script: `client/verify.ps1` (relay checks, needs relay up). `offload/selfcheck.py` (Mac facts).
- Logs: Langfuse (down now), `board/status.json` (live), `board/history` (98 days), `Factory/log.md`, offload usage log + `offload_report.py`, `Factory/ledger`.
- Boards: live board on 8088, `ledger/` on 8091 (closed), story ledgers in `stories/`.
- Gaps: no single list of projects with states. No tests in AA outside harness. Nothing counts days since progress.

## 5. Candidate milestones

Five. All are checkable by the assistant alone.

### M1. Everything shipped is on main
- How: for each repo, `git branch --no-merged main --format='%(refname:short)'`, then count branches with commits in the last 30 days (AA and WHL). Also `git log main -1 --format=%cs`.
- Target: 0 unmerged branches with work in the last 30 days. Main no older than 7 days.
- Now: both repos fail. `mac-studio-split` holds all of 2026-12-06 work; AA main last 2026-11-29, WHL main last 2026-11-27.
- Why: work that is not on main is not yet part of the user's real project. This is the cheapest "is it real" test.

### M2. Home stack is up and answers
- How: read `F:\Programming\williams-home-library\board\status.json`: count of `alerts.active` with level `bad` (target 0). Plus `client/verify.ps1` exit code 0 (yes/no).
- Target: 0 bad alerts, verify passes, for 7 days in a row (check `board/history`).
- Now: 5 bad alerts (relay, Langfuse, Open WebUI, Jellyfin, plus Docker down). 19 active in all. `verify.ps1` not run (relay down).
- Why: an idea "used" needs the thing running. Right now the proven thin version is down since 2026-12-05.

### M3. Habanero serves the home model, verified
- How: on the Mac, `python offload/selfcheck.py` exit 0, and `curl -H "Authorization: Bearer $KEY" http://habanero:8080/v1/models` returns 200 (yes/no). Today, check whether `mac-models` in `status.json` inventory is `up: true`.
- Target: yes, by the hardware date window (Dec 22-31), then selfcheck passes in the first week.
- Now: no. `mac-models` is "planned". Code written and never run on a Mac.
- Why: this is the main WIP. Everything else on the Mac (harness, offload, live pane) depends on it.

### M4. Share of work done on the home model
- How: `python mac-studio/offload/offload_report.py --days 7 --json` on the Mac: home share and tokens per finished subtask. Cheap fallback until then: Langfuse/`status.json` `spend.today.home_out` versus `paid_out`.
- Target: home share at or above 50% of output tokens over 7 days, then raise. (Number is a proposal: the repo's stated end goal is "frontier tokens to zero", no interim number given.)
- Now: 0 requests today, 0 home and 0 paid tokens recorded (relay and Langfuse down). Not readable.
- Why: this is the user's own stated measure. Overlaps with M2 and M3 as a dependency (needs both), so report it last.

### M5. Project count by state moves up
- How: keep the section 1 table, update each week. Count rows at working-or-deployed (number) and rows idea-only. A row moves only on evidence: URL 200, test command exit 0, or a run log.
- Target: the "working or deployed" count from 3 (rows 1, 2, 8 or 9, by a strict read) to 6, and no row stuck at "partial" for more than 30 days.
- Now: deployed 2 (site, resume). Working 3 (hardening, board collector, local-models client). Partial 7. Idea 2 (Gatekeeper's Protocol, RENT-1). Unmerged 1.
- Why: this one is the goal itself: ideas turn into things in use. It is the only one that spans every project.

### Overlaps and order
- M3 feeds M4. M2 feeds M4 until habanero runs.
- M1 and M5 overlap: merging a branch moves a row. Keep M1 as the hygiene check and M5 as the progress count.
- If only three: M5 (progress), M2 (is it running), M3 (the main WIP). Add M4 once habanero is up.

## 6. Notes and risks

- Test counts and "tested on Windows" are README claims, not run by me.
- The site resume path gave a 308 redirect on a plain GET; the site root gave 200. I did not follow the redirect.
- `status.json` was fresh at 2026-12-07T02:43Z but Docker and the relay have been down since 2026-12-05T07:30Z, so the board's request and spend numbers are empty, not zero use.
- `Factory` failures: Windows "Filename too long" in `knowledge/wiki/Roadmap/...` is a root cause worth a fix before any Factory count is used as a milestone (`git config core.longpaths true`).

## 7. GitHub read (added; `gh` signed in as DeveloperZo, read only)

| Item | williams-home-library (private) | alonzo-anthologies (public) |
|---|---|---|
| Last push | 2026-12-06T17:45Z | 2026-12-06T17:45Z |
| Issues (all states) | 0 | 0 |
| PRs | 18 total: 15 merged, 1 closed, 2 open | 4 total: 3 merged, 1 open |
| Open PRs | #18 "Review 12 code changes and teach three reusable web development skills" (last update 2026-12-01). #15 "Add the Gatekeeper agent: a trust stack" (last update 2026-11-27) | #4 "Create the harness engineering series" (2026-12-06) |
| Releases | none | none |
| CI runs | 1 workflow, "Board in step". Latest 8 runs all success (10s each), last 2026-11-28 | no workflows, no runs |
| GitHub deployments | none (`gh api .../deployments` empty) | none. Site deploys through Cloudflare Pages, not GitHub, so pages.dev HTTP 200 is the only check |

What this changes:
- No issue tracker is used. The "board" is the story ledgers and the live board, not GitHub. So "open issues per project" reads 0 and is not a useful number.
- Work is in PRs. Open PRs map to inventory rows: #4 is row 4 (harness), #15 is row 12 (Gatekeeper agent, open 9 days), #18 is a code-review/skills doc PR (not an inventory project). The 2026-12-06 `mac-studio-split` work is not yet a PR in WHL (no open PR for it).
- CI exists only for the WHL board (a structure check). It is green, but it checks board structure only, not the stack. AA has no CI, so "CI green" would be a yes for WHL and "none" for AA.
- Cheap added readings: open PR count and age (`gh pr list -R <repo> --state open --json number,updatedAt`), last CI run conclusion (`gh run list -R <repo> -L 1 --json conclusion`).

Effect on milestones:
- M1 now reads from GitHub too: target "0 open PRs older than 14 days". Now: WHL #15 (about 9 days) and #18 (about 5 days); AA #4 new. Also add "main equals the newest branch tip". Same command source, so no new milestone.
- M5 gets a second reading: deployed and reachable yes/no. Site 200 yes. No GitHub deploy record exists to cross-check.
- No release or issue milestone proposed, since the user does not use them.
