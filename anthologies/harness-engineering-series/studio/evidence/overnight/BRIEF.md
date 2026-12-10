# Overnight brief (shared by every helper tonight)

## The owner's words (verbatim)
"Give yourself a strong budget (30% of monthly budget) to work with to iterate and impress me on completing the dashboard refinements, everything from style to functionality. We should be centered around ensuring the viewport, factory and bots entries are industry leading. I'd like to wake up floored with being impressed with a good usable system."

## What exists (read before you change anything)
- Studio: `F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio`, live at http://127.0.0.1:4321 (scheduled task `StudioServer`, `node --watch server.js`). Branch `mac-studio-split`. Never push.
- Sign in for checks: cookie `studio_k` = contents of `%USERPROFILE%\.studio\secrets\studio-key-4321` (never print it). The cookie survives restarts.
- Viewport = `public/poc/layers.html` (Studio landing tab, Live by default with a Simulated toggle) fed by `/api/viewport/live` plus the history/replay APIs. Evidence: `evidence/live/LIVE-EVIDENCE.md`.
- Machines: limesalt (laptop), lemonpepper (this PC), cinnamonsugar (phone), habanero (Mac Studio, model habaneropowder, 4 slots, http://100.99.221.23:8080; meter proxy :8081; recorder :4390).
- Frontier: Claude (Claude Code transcripts), Kiro (credits, not tokens), Cursor and OpenAI (no data yet). Home: Factory and Studio.
- Style: speakeasy / lo-fi jazz. Dark walnut, brass labels, serif display type, amber = home, jade = frontier, calm motion that carries information.

## Hard rules
1. Real data only in Live. Never invent numbers. Unmeasured means "no data yet" with the reason. Simulated mode is always labelled SIMULATED.
2. Do NOT start Factory runs or any long-running job, and do NOT re-enable Factory auto-start. The owner must approve those.
3. Do NOT restart habanero's model server (8080). GETs only to OpenCode 4400 and Cognee 4477.
4. Minimal first, then earn complexity. Every element must answer a question a user would ask.
5. Verify like a user on LIVE 4321 in a signed-in browser (Playwright exists in `studio/qa`): screenshots, console errors = 0, numbers match the raw sources.
6. Shared files (`server.js`, `public/app.js`, `public/index.html`, `public/style.css`): take the lock before editing. Create `studio/.edit-lock` holding your session title and the time. If it exists and is less than 15 minutes old, wait and retry. Delete it right after your edit. Keep shared-file edits small; put your feature in its own files.
7. Commit small and often on `mac-studio-split`, only your own files. Others' uncommitted edits (`settings.json`, `scripts/opencode-config.js`, qa files) stay untouched.
8. Budget: tonight's total cap is 10,000 Kiro credits across all helpers. Be efficient. No idle polling loops. Prefer reading over spawning many helpers. One independent design critic per iteration is enough.
9. Stop by 06:30 local, with everything committed and live.

## Industry-leading bar
Compare against: Grafana, Datadog and Honeycomb (ops clarity), Langfuse, LangSmith and Helicone (LLM observability), Linear and Vercel (polish, speed, keyboard), GitHub Actions / Buildkite / CircleCI (pipelines and job runs), and OpenAI GPTs / Claude Projects / Poe / Character hubs (bots). Write down what each does best and match or beat it where it fits Studio.
Each iteration: build -> screenshot on live 4321 -> a fresh critic who did not build it scores against the references, with a list of concrete fixes -> fix. At least 3 iterations.

## Report
Write `evidence/overnight/<AREA>-OVERNIGHT.md`: what changed, before/after screenshots, the critic's scores per iteration, the claims list with evidence, and known gaps. Then work_report done.
