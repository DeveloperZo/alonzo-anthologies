# The Factory: ForgeAgent

<!--
Purpose: How a story goes from Zo's Ready for Dev mark to code deployed on lemonpepper and observed working.
Status: draft
Owner: zo
Human id: factory-forgeagent
Moved: from williams-home-library/knowledge/factory.md on 2026-12-06. alonzo-anthologies is the project space; whl holds private infrastructure only.
Update trigger: when the Factory doc changes, or a rule, step, hook, threshold or open decision is settled
Last updated: 2026-12-06
-->

Source: the Claude Doc
[ForgeAgent: from story to observed deployed code](https://claude.ai/artifact/4jUAVHpc3CVWXRAWNy1Awb),
as of 2026-11-26. The doc wins where this copy differs. Nothing below is
built yet unless it says so.

## What it is

ForgeAgent is the one agent that runs the factory. It takes a story or
milestone Zo has marked Ready for Dev and carries it to code deployed on
lemonpepper and observed doing what the story asked. A story is done only
when its "Done when in use" checks pass on the running system, with
observability evidence.

- **Frontier model:** defines, scores, judges, verifies and observes.
- **Home model:** builds. It executes cards.
- **Plain code** (runner, hooks): ordering, gates, merges, deploys, records.
- Over a whole story, frontier tokens may not exceed home tokens.
- Zo steers through one place, the ledger. Otherwise approval comes from
  scores that clear a threshold.

## The packet: `stories/<id>/`

| File | Written by | Holds |
| --- | --- | --- |
| story.md | Zo | The story, "Done when in tests", "Done when in use", the Ready for Dev mark |
| requirements.md | Frontier | What must be true, line by line, traced to story.md |
| solution.md | Frontier | The approach and the options it rejected |
| technical.md | Frontier | Files, exact signatures and literal names, ordered card list, deploy and rollback commands |
| verification.md | Frontier | Tests and checks proving "Done when in tests", with commands |
| observability.md | Frontier | Checks and evidence proving "Done when in use" on lemonpepper, and the observation window |
| cards/ | Frontier, cut from technical.md | One card per build step |
| scores.md | ForgeAgent | Every score, its threshold, pass or fail |
| ledger.md | ForgeAgent | Information, insights and decisions for Zo, and Zo's signals back |
| runs.md, forge.log | Runner and hooks | Every card run and every tool call |

## The seven steps

| Step | Who | Produces | Moves on when |
| --- | --- | --- | --- |
| 1 Designate | Zo | story.md marked Ready for Dev | Every "Done when" line is checkable |
| 2 Define | Frontier | requirements, solution, then technical, verification, observability | Each scores at or above threshold, or Zo approves in the ledger |
| 3 Build | Home model via the runner | One commit per card on `feat/<story>` | Card passes tests, lint and scope, and the frontier judge scores it at or above threshold |
| 4 Verify | Frontier | Results of verification.md | Every check passes on the whole story branch |
| 5 Accept | Zo, in the ledger | Decisions and signals in ledger.md | No open decision waits for Zo |
| 6 Deploy | Frontier, then the deploy tool | Service running on lemonpepper | observability.md validates against the build, deploy succeeds, start checks pass |
| 7 Observe | Frontier | Results of observability.md | Every check passes now and at the end of the window; otherwise roll back |

**Scoring at every gate:** the frontier model scores against a fixed
rubric. At or above threshold it moves on and the score goes in scores.md.
Below, ForgeAgent writes notes into the artifact and either remediates
(revise and rescore, up to a limit) or puts it in the ledger for Zo.

**Done when** has two parts. *In tests:* behaviour a test can check in a
branch or worktree. *In use:* what must be true on the running system and
the evidence, such as a service response, a file a job leaves, or a
Langfuse trace with no errors. A line that cannot be written as a check
means the story is not ready.

**Cards** carry `id`, `base`, a two-sentence `goal`, `write`, `new_files`,
`read`, `interface` and `accept` (the card's tests plus lint). The runner
refuses a card that writes a test file, and any test that already passes
on main.

**Build loop per card:** worktree `factory/<card id>` at base; up to 3
attempts, each from a clean reset to base. Attempt 1 on `local-fast`;
attempts 2 and 3 change route or reasoning level and get the key errors of
all earlier attempts. Each attempt goes through scope check, tests and
lint, then the frontier judge. A pass merges onto `feat/<story>` and the
frontier model updates verification.md and observability.md for anything
the build changed. Every attempt is recorded in runs.md (result, route,
reasoning level, tokens, score, run folder link).

**Deploy:** observability.md is updated for what was built and validated
(its checks must fail on the currently deployed version where they
should). The deploy tool records the rollback point, deploys the merged
commit with technical.md's command, and runs the start checks in
`server/start.ps1`. A failed start check rolls back at once.

**Observe:** run observability.md right after deploy and again at the end
of the window from a scheduled task, reading checks, service logs and
Langfuse. Both pass: done in the ledger with evidence. Anything fails:
roll back, write why in the ledger, draft a new story from the failure.

## Layers

Trust comes from the bottom up: sandbox and hooks are enforced by code;
rules and prompt only ask.

| Layer | In ForgeAgent | Enforced by |
| --- | --- | --- |
| Agent rules | The rules below | Advisory |
| Hooks | Before each call, block: a story not Ready for Dev; home-model writes to approved tests; pushes to main except a merge that passed its gates; relay routes not on Zo's list; a frontier call that would take frontier tokens above home tokens; reads of `.env` or key files; deploy of a commit not on main. After each call: append to forge.log | Code, outside the model's reach |
| Tools: function | `runner.py run-next`; git on `feat/<story>`; tests and lint; relay calls; deploy, rollback, observe | Hooks and sandbox |
| Tools: prompt | Versioned templates: requirements, solution, technical, verification, observability, cut cards, score, judge a card, write the ledger | Template changes go through the ledger |
| Tools: agent | Aider as the builder on the home model | Runner's scope check and gate |
| System prompt | This process and the packet table only | |
| Model | Frontier for define, score, judge, verify, observe; home for build | Route list and token hook |
| Filesystem | The packet and the card's worktree only | Sandbox |
| Code execution | Inside the worktree on lemonpepper; deploys only through the deploy tool | Sandbox and hooks |

Outside the boundary: Zo, Zo's separate auditor agent, secrets, every
other repo.

## Failure labels

The frontier model labels every failure; the runner records it; Zo sees
it in the ledger. Fix the step that caused it, not the output.

| Label | How it shows | Fix goes to |
| --- | --- | --- |
| Harness fault | Runner, hook or ForgeAgent erred: dropped edit, stray file, lost feedback | Fix the harness, rerun the card under a new id |
| Model limit | Card is right; home model fails 3 attempts on different routes | Split the card or change the route |
| Card fault | Ambiguous goal, missing literal, tests already green, too big for context | Recut from technical.md |
| Technical fault | Interfaces do not fit, cards conflict | Back to technical.md |
| Requirement fault | A requirement or solution choice is wrong | Back to requirements.md or solution.md |
| Story fault | A "Done when" line is wrong or missing | Back to story.md, in the ledger |
| Deploy fault | Deploy or start checks fail though verification passed | Fix deploy commands in technical.md |
| Use fault | Deployed, but an observability check fails | Roll back; new story; add a test to verification.md |

## Making results falsifiable

The headline number is **stories observed working in production**.
Beside it: attempts per card, scores and pass rates, harness faults, use
faults, rollbacks, frontier and home tokens, Zo's minutes in the ledger.
Each comes from packet files so the auditor can recompute it.

Every change to ForgeAgent (hook, template, rubric, threshold, route,
runner) carries a written prediction; reference stories are rerun and the
change stays only if the prediction holds.

| Change | Prediction | Wrong if |
| --- | --- | --- |
| Reset to base each attempt, feedback from all attempts | Harness labels stay at zero on hub card 1 | Any harness label in 2 reruns |
| Retries on a different route or reasoning level | Different diffs, more cards pass | Retries repeat attempt 1, or pass rate does not move |
| Threshold approval | Scorer passes what Zo would approve | In a sample of 20, Zo rejects more than the rate Zo sets |
| Frontier judge on cards | Matches Zo's calls | On 20 hand-labelled cards, disagrees more than Zo's rate |
| Token budget | Frontier at or below home per story | A story goes over, or the hook blocks a needed step |
| Observability written before deploy | Use faults caught by observe, not by Zo | Zo finds a break observability.md passed |

The runner records none of these today (the token ledger shows "no data
yet" because `runner.py` writes no `score`, `frontier_cost_usd` or
`local_tokens`).

## Rules

Basis: *agreed* (Zo decided), *evidence* (published studies), *measured*
(our runs), *assumed* (untested).

1. Only stories or milestones marked Ready for Dev enter. *Agreed.*
2. Done means observed working in production. *Agreed.*
3. Tests and observability checks are written before the build and frozen
   against the home model; the frontier model reviews them after build and
   before deploy, and every change it makes is scored and logged.
   *Agreed; measured:* 7 of 18 failed attempts on hub card 1 were errors
   in tests the model wrote itself.
4. Cards are small and spell names out literally. *Measured:* 10 of 18
   failed attempts used `url` where the card meant `health`.
5. A retry changes route or reasoning level. *Measured:* the home model
   repeated itself in 3 of 5 reruns.
6. The frontier model uses no more tokens than the home model on any
   story. *Agreed.*
7. Fix the step that failed, not the output. Add a step or hook only for a
   measured failure. *Agreed.*
8. A change to ForgeAgent needs a written prediction. *Agreed.*

## Where things live

| What | Where |
| --- | --- |
| Packet | `stories/<id>/` in this repo |
| Code | `feat/<story>`, merged to main after its gates |
| ForgeAgent hooks, templates, rubrics, thresholds, system prompt, route list | `forge/` in this repo |
| Runner and worker | `F:\Factory\bin` on lemonpepper, to be put under git |
| Raw run output | `F:\Factory\runs\<card id>`, linked from runs.md |
| Deployed services | lemonpepper: compose projects and host processes named in technical.md |
| Model calls and cost | Langfuse and the token ledger (`ledger/`) |

## Set-up order

1. **Runner fixes:** settle which version is live, reset to base and
   feedback from all attempts, send and log a reasoning level, put
   `F:\Factory\bin` under git. Needs Zo's go-ahead.
2. **Runner records:** score, tokens, route and failure-label fields; card
   order and merge onto `feat/<story>`; refuse tests that already pass on
   main and cards that write tests.
3. **ForgeAgent v0:** hooks first (token budget included), then templates,
   rubrics, system prompt, in `forge/`. Hooks are built and tested before
   ForgeAgent gets any tool.
4. **Deploy and observe tools:** rollback point, deploy, start checks,
   observability checks, a scheduled task for the window.
5. **First story:** Zo writes `stories/HUB-1/story.md` with "Done when in
   use" and marks it Ready for Dev.
6. **Run HUB-1 end to end,** recording each step's time, tokens and
   scores, and Zo's agreement with the scores.

## Open decisions for Zo

- Which frontier route to use.
- Starting thresholds and the remediation limit.
- Whether merge to main and deploy wait for a ledger signal, or go on
  passing scores alone.
- The default observation window.
