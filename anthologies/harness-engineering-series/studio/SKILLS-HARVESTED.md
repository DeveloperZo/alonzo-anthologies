# Skills harvested, and where each rule shows up in Studio

Read in full 2026-12-06. Public sources are paraphrased; content was rephrased for compliance with licensing restrictions.

## frontend-design-workflow (Kiro Crew, `~/.kiro/crew/skills/frontend-design-workflow/SKILL.md`)

| Rule | Where in Studio |
|---|---|
| Mockups before code, 2 to 3 truly different options | `design-passes/concepts/` A, B, C (different anatomy, not shades) |
| Recommend one, record the pick; the pick is the spec | DESIGN.md section 5, concepts README "Pick" |
| Use the project's tokens, never hardcode colours that break on theme switch | every colour in `public/style.css` is a token, both themes |
| Icons from a set, not emoji | inline SVG icon set in `app.js` (`ICON`); `emojiInChrome:false` in pass-1 probe |
| Evidence matches the change: screenshots for layout, recordings for motion | pass folders hold 24 stills; motion recording listed as gap 10 |
| Verify the rendered result, not the code | `design-passes/probe.js`, `ui-check.js`, `qa/smoke.js` each pass |

## living-ui + living-ui-blocks (Kiro Crew)

| Rule | Where |
|---|---|
| One lit element in the accent; the rest steps down | `--ac` only on current item, primary action, running state |
| Motion answers input or data, never nags | thinking dots and caret only while a run is live |
| Reduced motion: values jump, nothing animates | `@media (prefers-reduced-motion: reduce)` block |
| Words never ride on moving parts | step sentence and outcome are static text; only the dots move |
| Colour is never the only signal | every state pill carries a word (Finished, Waiting for you, Failed) |
| Visible focus ring from a theme variable | `:focus-visible { outline: 2px solid var(--ac) }` |
| Polite live region for state changes | `#stream aria-live=polite`, approvals `role=alert` |

## widgets (Kiro Crew)

| Rule | Where |
|---|---|
| Never set half a foreground/background pair | token table pairs each surface with its text (DESIGN.md 6) |
| Fall back instead of hardcoding | `var()` everywhere; only avatar hues are fixed pairs (bg + fg together) |
| Widget iframes are sandboxed | artifact frames keep `sandbox="allow-scripts"` |

## theme-pack-authoring (Kiro Crew palette)

| Rule | Where |
|---|---|
| Named roles: bg, card, text, muted, accent, ok, warn, danger, diff | Studio's `--bg/--s1/--s2/--s3/--tx/--tx2/--tx3/--ac/--ok/--warn/--bad/--add*/--del*` |
| Muted text must still clear AA on the card | `--tx2`, `--tx3` checked on every surface in `contrast.md` |
| Fonts by role: sans and mono, mono for code only | `--sans`, `--mono` |
| A/B the same screen in both themes | probe shoots every view dark and light, hashes must differ |

## web-verify (Kiro Crew)

| Rule | Where |
|---|---|
| Open it and look; a screenshot you did not read is not evidence | each pass reads its PNGs before GAPS.md is written |
| Say which backend made the frames | GAPS.md: scripted Playwright from `studio/.browsers` |
| Keep frames under 2000 px | 1440 x 900 and 390 x 844 only |
| Blank page: suspect the gate | probe waits for `networkidle` and checks `#runhead` text |

## dashboard sections 2 and 6 (Kiro Crew)

| Rule | Where |
|---|---|
| Pair type, at most two families, mono only for code and ids | DESIGN.md 6 Type |
| Hierarchy by size, weight, colour, not a third family | 12/13/14/16/20 scale, weights 400/500/600 |
| Keep every claim true; missing readings stay distinct from zero | "not available yet", "after first reply" instead of 0 |
| Plain words, no internal ids on screen | step sentences; raw ids only inside the disclosure |
| Fit from 320 px up; nothing clipped | 390 layout; `hScroll:false` |

## serennovas-design (the owner's own rules, `F:\Programming\Serennovas\skills\serennovas-design\SKILL.md`)

| Rule | Where |
|---|---|
| Colour only from tokens; tints via the token | `--acsub`, `--warnsub` etc. |
| Scale tokens for space, radius, motion | `--sp1..6`, `--r1..3`, `--t-fast/base` |
| Icon-only buttons need an `aria-label` | rail, menu, panel, close buttons |
| Semantic controls, not clickable divs | every clickable is `button` or `a` (old UI used `div.item`) |
| `aria-live=polite` on async status | stream, toast |
| Copy names the thing and never scolds | "not available yet", "Nothing is waiting for you." |

## Anthropic frontend-design ([anthropics/skills](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md))

| Rule | Where |
|---|---|
| Ground the look in the subject (here: an agent run) | the run is the centre; steps read like a log of actions |
| Avoid the generated-page tells: one-accent near-black, card kit, all-caps eyebrows everywhere, middle-dot meta strings | teal on blue-grey (not black + acid green); caps only on inspector section heads; meta in the header uses separate spans, not "A · B · C" strings. Gap: the list subtitles still use middle dots |
| Spend boldness in one place | the accent marks only the live or current thing |
| Line length under about 80 characters | prose `max-width: 76ch` |
| Empty and error states give direction | start state lists bots and recent runs; errors say what failed |
| Responsive, visible focus, reduced motion as a floor | layout table, focus ring, reduced-motion block |

## Vercel Web Interface Guidelines ([vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines))

| Rule | Where |
|---|---|
| Never `transition: all`; list properties | transitions name `background-color`, `border-color`, `transform` |
| `color-scheme` and `theme-color` match the theme | `<meta name=color-scheme>`, `theme-color` set from `--bg` |
| Native `select` gets explicit background and colour | `select { background: var(--s2); color: var(--tx) }` |
| Loading text ends with an ellipsis | "Thinking…", "Loading…", "Running…" |
| `tabular-nums` for numbers | strip, header, outcomes, badges |
| Flex children need `min-width: 0` to truncate | list rows, step sentence, header title |
| Destructive actions confirm | Delete bot, Delete timed run |
