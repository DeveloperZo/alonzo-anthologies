# C3 River: polish pass

Still SIMULATED. Live at http://127.0.0.1:4321/ (C3 is now the default when there is no #poc= hash; C1 and C2 stay in the selector).

## What changed
- Default: no hash and no valid saved choice opens C3 (poc/src/index.html).
- Slot labels no longer touch the "slots busy" line (text moved down 20 px).
- Premium burst shows within 1 s: the scenario starts one request per frontier caller at once, and frontier requests leave the caller in about 0.35 s instead of about 1.1 s (poc/src/sim.js). The 1 s screenshot shows both frontier ribbons, dots, and 'spent on' rows already filled.
- Frontier route is drawn like the home route: caller -> model card -> exit ribbon, with moving dots whenever a caller is active (at least 5 dots).
- 'spent on' names real work: 'Claude Code: refactor studio/server.js', 'Kiro: review pull request', etc., with token counts.

## Screenshots (live 4321, signed in, 1440x900)
- evidence/poc/C3-busy.png (after 12 s)
- evidence/poc/C3-quiet.png (after 14 s)
- evidence/poc/C3-premium.png (1 s after clicking Premium burst)
- evidence/poc/C3-premium-9s.png (9 s)
- evidence/poc/C3-laptop.png (12 s)
- evidence/poc/C3-cinnamon.png (12 s)

## Checks (poc/shoot-c3.js)
Callers' tokens equal the route totals in every scenario (read from the simulator):
| scenario | home callers sum / total | premium callers sum / total |
|---|---|---|
| busy | 296111 / 296111 | 0 / 0 |
| quiet | 304356 / 304356 | 0 / 0 |
| premium | 304565 / 304565 | 12550 / 12550 |
| laptop | 319955 / 319955 | 21751 / 21751 |
| cinnamon | 359113 / 359113 | 26403 / 26403 |

Console errors: none. Default selected: C3 with hash #poc=C3.

## Known limits
- Quiet keeps the 'slots busy, N waiting' headline for the first seconds because the queue from Busy is still draining. It reads Quiet only after the queue empties.
- In the cinnamonsugar scenario the limesalt and cinnamonsugar ribbons cross the frontier ribbons. Readable, but busy.
- Looked at by the builder only. No independent reviewer, no committee.
- Numbers are simulated; nothing here reads real traffic.
