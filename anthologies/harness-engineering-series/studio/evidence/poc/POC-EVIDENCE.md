# Viewport POCs: evidence (round 5)

User decision: A (Factorio) and B (HUD) dropped. Three variations of the calm topology flow (C) replace them. All SIMULATED (poc/src/sim.js), same scenario buttons and speed control.

| Pick | Variation | Differs in one way |
|---|---|---|
| C1 Map | the original C, label overlap fixed | topology map |
| C2 Floor plan | machines as large rooms, callers inside, thin home/premium bar on top | machines first |
| C3 River | callers -> routes -> what got done, machines as small tags | flow first |

Served at / of live Studio (http://127.0.0.1:4321/), selector bar, choice kept in #poc=C1|C2|C3 and localStorage; chat UI at /studio. Needs the sign-in cookie.

Screenshots (live 4321, signed in, 1440x900, Busy scenario):
- evidence/poc/C1-busy.png
- evidence/poc/C2-busy.png
- evidence/poc/C3-busy.png

Checks run (poc/_s script, headless Edge): console errors none on all three; canvas frames differ 0.9 s apart on all three (animating); no login page.

Known limits
- No blind reviewer or committee (user asked for speed). Not independently verified.
- Only the Busy scenario was screenshotted; other scenarios were not visually checked on C2 and C3.
- C3: slot labels sit close to the "slots busy" line. C2: caller name sits under a ribbon for Studio.
- Ribbon routes for limesalt/cinnamonsugar callers in C2 are untested visually.
