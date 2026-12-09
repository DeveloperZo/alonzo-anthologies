# Bots tab, overnight 2026-12-08

Status: built and live on http://127.0.0.1:4321 (Bots in the rail). Not yet passed by the three-checker committee, so everything below is "checked by my own scripts and by single critics", not "verified".

## What changed
| Part | Where |
|---|---|
| Bots API: overview, detail (threads, runs, outputs, 14-day usage), tools, checked create and save | `studio/bots-api.js`, mounted by 2 lines in `server.js` |
| Gallery, per-bot page, editor with live preview chat, quick Talk drawer, keyboard (`/` search, `c` new bot, Enter, Escape) | `studio/public/bots/bots.js`, `bots.css` |
| Hook into Studio | 1 line in `public/app.js` (`PAGES.bots` hands over to `BotsView`), 2 tags in `index.html` |
| Checks | `qa/bots-check.js` (gallery, detail, editor, create; `--talk` makes a test bot, talks to it, deletes it), `qa/bots-mobile-keys.js` (390 px width, keyboard) |
| Research | `evidence/overnight/bots/RESEARCH.md` |

Before: a bare list on the left, a raw form (engine dropdown, code tool names), a cramped side card, teal palette. After: screenshots `evidence/overnight/bots/it1-*.png` (first build) to `it11-*.png` (last), phone `mk11-*.png`.

Security floor: not widened. The server accepts only known tools, a work folder inside Settings base folders and outside Studio, harness, memory and the secrets folder, and only the home route. New bots are pinned to the home provider (no Ollama, no memory service). Saved bots keep their own provider. The editor shows "House rules, always on" with the live floor status from `/api/health`.

## Critic scores (fresh critic each round, 0 to 10, from screenshots only)
| Round | Gallery | Bot page | Editor+preview | Create | Visual-first | Speakeasy | Plain words | Mobile |
|---|---|---|---|---|---|---|---|---|
| 1 | 7 | 6 | 5 | 5 | n/a | 7 | 5 | n/a |
| 2 | 6.5 | 6 | 5.5 | 5.5 | 6 | 7 | 7 | 5 |
| 3 | 7 | 6 | 5 | 6 | 5 | 6 | 6 | 5 (overall vs GPT builder / Claude Projects: 5) |

Honest read: after three rounds the critics still score the whole at about 5 to 7. After rounds 1 and 2 I applied their top fixes (preview header and starter prompts, capabilities first, plain names, state pills, lit route flow, fixed-slot capability strip, square-root chart, sage for "finished", ghost new-bot card). After round 3 I applied only a few (sticky Save bar, unsaved dot on the Edit tab, amber for "asks first", run titles cut with CSS, duration bars) and have not had a fourth critic look. The owner's target ("on par with GPT builder and Claude Projects") is not met yet.

## Claims and evidence
| Claim | Evidence |
|---|---|
| Creating a bot makes one that answers | `qa/bots-check.js it10 --talk` and `it11 --talk`: created from the UI, sent "Say hello in four words." in the preview, reply "Hello there, how are you" on habaneropowder, then deleted. After delete: 0 cards, and `/api/bots` has no test bot. Result: `bots/it11-result.json` |
| 0 console errors and 0 failed requests on live 4321 | same result files (`console: []`, `failed: []`) |
| No sideways scroll at 390 px; keyboard works | `bots/mk11-result.json`: `/` focuses search, `c` opens create with Name focused, Enter opens a focused card, Escape closes the drawer |
| Numbers match sources | Token counts come from each thread's own `usage` rows (`data/threads/*.json`). Example: Builder 18k today equals the sum of its 7 calls today. Not independently re-added tonight beyond that one check |
| Cost | $0.00 for home bots by design ("home model: no metered cost"). Frontier has no price source, so it says "no data" |

## Known gaps
1. Editor and preview: the preview answers with the saved bot, not the unsaved draft (a notice says so). The Edit tab is inside the bot page, so the form is long. Critics scored this lowest (5).
2. No "describe your bot and I draft it" step (the GPT builder's main move). Templates are four chips, not cards.
3. The route flow is the same picture on every card; it lights only while a run is live (nothing was running during checks, so the live animation was never seen in a screenshot).
4. Frontier route: "Not connected yet", as instructed. Jade is therefore barely used.
5. Phone: gallery and page fit, but the detail header is tall and the edit view has no preview sheet.
6. Existing bots keep old instructions that name internal tools (for example `run_command`) in their text. Only the labels are plain.
7. The Usage tab leaves half its width empty; no cost-versus-frontier counterfactual.
8. Not checked: hover states in a browser, the Threads and Outputs tabs by a critic, a live `running` card, light theme.
9. Not run: the three-checker committee with planted defects (needed before calling this verified).
10. A bad commit of mine briefly held the Factory thread's hunks; rebuilt so commits hold only Bots hunks. Others' uncommitted `qa/*` files were not committed.

## Commits (branch mac-studio-split, not pushed)
`f8c1656`, then the follow-ups listed by `git log --oneline -- public/bots bots-api.js`.
