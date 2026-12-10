# R4: Modern front end for Studio

Date 2026-12-07. Author: Gatekeeper worker (round 5, item it_ac1c564a). Scope: stack, design system, standards, migration. No model-quality claims. Nothing in `studio\` was changed. Scratch work (axe/perf script, a throw-away bundle test) lives outside the repo.

Tags: **[F]** fact (cited or measured here), **[R]** my recommendation, **[?]** not verified.
Package versions and dates are from the npm registry, queried 2026-12-07 with `npm view`.

---

## 0. Verdict in six lines

1. **Pick: React 19 + TypeScript + Vite + Tailwind 4 + shadcn/ui (Base UI primitives) + Vercel AI Elements components copied in as source + Streamdown for streaming markdown. Not the AI SDK `useChat`, not assistant-ui.** Studio keeps its own store and its own SSE client, because its model (main chat, bot threads, chips, approvals) is not a plain chat.
2. The code is not what makes Studio look amateur. Measured: it loads in 40 ms, 140 KB, and passes axe with 0 violations. What is missing is the **conversation parts** (message actions, pinned composer, thread list ops, tool-call rendering, empty/error states) and a **design system** (tokens, one type scale, one density). A framework gives primitives for those; it does not give taste. Section 3 is the real work.
3. The one **back-end change the front end depends on**: today "closing the connection stops the run" (`API.md`). A modern UI must reattach to a live run after reload. That is a server slice (S0) that comes before any UI rewrite.
4. Security gap measured today: Studio sends **no CSP and no security headers** (only `content-type` and `date`). Host/Origin checks already exist (good). Model output can contain markdown images, so remote images must be blocked by CSP (`img-src 'self' data: blob:`), or a prompt injection can leak data through an image URL.
5. Migration is **strangler, not rewrite**: Vite builds into `studio\public\`; the new app serves at `/` once it passes the slice gate; old `app.js` stays at `/legacy` until slice S5, then is deleted. Each slice ships behind its own Playwright gate.
6. **Prototype evidence (section 2.2b):** with a 500-message thread and an 18 KB streamed reply, React + Streamdown streamed with 0 long tasks even at 4x CPU throttle and typing p95 of 43 ms. assistant-ui (my untuned wiring) hit 58 s of long tasks and typing p95 107 ms at 4x. B's weak point is mounting 500 rich messages (456 ms at 1x, 2.4 s at 4x); mounting only the newest 60 gives 140 ms and 624 ms. So: **window the initial render, keep `content-visibility:auto`, skip full virtualisation in v1.**
7. Budgets that make "industry leading" checkable: initial JS ≤ 300 KB gzip (measured React+Streamdown baseline: 243 KB), LCP ≤ 800 ms on loopback, INP ≤ 100 ms (200 ms is the public pass line), 0 axe violations on WCAG 2.2 AA tags in every view and state, 1,000-message thread scroll with no frame over 50 ms.

---

## 1. What exists today (measured and read)

| Fact | Value | How |
|---|---|---|
| Front-end code | `app.js` 68,917 B / 668 lines (long lines), `style.css` 28,211 B, `md.js` 2,369 B, `runmodel.js` 7,232 B, `index.html` 4,393 B. No build step, no framework, no types. Unit tests only for `runmodel`, `ideLink`, denylist. | file listing of `studio\public`, `studio\tests` |
| Load on loopback, 1440x900 | DCL 15 ms, FCP 40 ms, LCP 180 ms, CLS 0.022, 22 requests, 140 KB transferred, JS heap 10 MB | Playwright script, `performance` entries, 2026-12-07 [F] |
| Accessibility scan | axe-core, tags wcag2a, wcag2aa, wcag21aa, wcag22aa: **0 violations** on the landing view | same script [F]. Automated scans find roughly a third of issues; this proves nothing about the thread view, dialogs, or keyboard use. |
| Security headers | none (no CSP, nosniff, referrer, frame) | response headers of `GET /` [F]. Artifact pages already send `content-security-policy: sandbox allow-scripts` (`server.js`) [F]. |
| Server-side guards already there | Host must be loopback name (blocks DNS rebinding); Origin must match on writes; LAN needs password | `API.md` [F] |
| Run lifetime | "Closing the connection stops the run" | `API.md`, and `POSTMORTEM-studio.md` section 1 (reload kills the run) [F] |
| Engine | OpenCode 1.19.6, `@opencode-ai/sdk` 1.19.6, both MIT (2026-11-17). OpenCode's own web/desktop UI is SolidJS (`packages/app`). | npm; [DeepWiki on OpenCode app package](https://deepwiki.com/sst/opencode/6.3-vs-code-extension) and [CONTRIBUTING mirror](https://github.com/2426366814/opencode/blob/dev/CONTRIBUTING.md) (secondary sources) |

So the performance baseline is excellent and **must not regress by more than a stated budget**. The user's "intern" verdict is about product completeness and polish, which matches the post-mortem (zero per-message actions, no rename or delete, floating composer, stale "not available" pills).

---

## 2. Stack decision record (SDR-1)

**Status:** proposed. **Decision owner:** the user. **Date:** 2026-12-07.

### 2.1 Context

- One maintainer. Node backend with a custom SSE protocol (`run.state`, tool events, approvals, `steer`). Used on a desktop, loopback, no SEO, no SSR need.
- Needs (from the brief, comps and `PLAN-studio-v3.md`): main chat, Threads panel (grouped, searchable, artifact strip), thread view with folded tool calls, approvals, composer with `@bot` and `/` commands, command palette, drafts, edit/resend, regenerate, copy, dark and light, Playwright-testable, long threads.
- Hard rule from the user: no second chat app, build only what the harness lacks. OpenCode already has a Solid web UI, but it has no main-chat-plus-bot-threads model, so it cannot be Studio's UI without a fork (section 2.4).

### 2.2 Options

Versions and dates from npm, 2026-12-07. Scores are mine **[R]**: 0 to 3 per criterion (3 best), judged for **this** project, not in general.

| Criterion (weight) | A. Vanilla + Web Components (Lit 3.3.3, 2026-05-14) | B. **React 19.3.1 + Vite + shadcn/Base UI + AI Elements** | C. Svelte 5.60.2 / SvelteKit 3.5.0 | D. SolidJS 2.0.5 (2026-12-06) | E. assistant-ui 0.15.38 (React) | F. Vercel AI SDK UI (`ai` 7.1.1, `@ai-sdk/react` 4.0.196) | G. Fork Open WebUI (Svelte) | H. Fork LibreChat (React) |
|---|---|---|---|---|---|---|---|---|
| Streaming + markdown quality (x3) | 1 (hand-built; today's `md.js` is 2.4 KB) | **3** (Streamdown 2.8.1) | 1 (ports exist, e.g. community only) | 1 | 3 | 2 (transport, not rendering) | 3 | 3 |
| Chat parts ready-made (x3) | 0 | **3** (AI Elements: Conversation, Message, PromptInput, Reasoning, Tool, CodeBlock, Sources, Actions) | 0 | 0 | 3 (branching, edit, regenerate, attachments built in) | 1 (hooks only) | 3 | 3 |
| Accessible primitives (x2) | 1 | **3** (Base UI and Radix are built for it; shadcn copies them) | 2 | 2 | 2 (Radix based) | 1 | 2 | 2 |
| Command palette, keyboard (x2) | 0 | **3** (shadcn Command is cmdk 1.1.1; Base UI Combobox) | 1 | 1 | 2 | 0 | 2 | 2 |
| Virtualised long threads (x1) | 1 | 3 (TanStack Virtual 3.14.32, virtua 0.56.0, react-virtuoso 4.18.24) | 2 | 2 | 2 | 0 | 1 | 2 |
| Theming (x1) | 2 | 3 (CSS variables, Tailwind 4.3.5) | 3 | 3 | 3 | 1 | 2 | 2 |
| Bundle and speed (x2) | **3** | 2 (measured 243 KB gzip with Streamdown) | **3** | **3** | 2 | 2 | 1 | 1 |
| Playwright testability (x1) | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2 |
| One-person maintenance (x3) | 1 (everything is yours) | **3** (largest ecosystem; components are source you own) | 2 | 1 (smallest ecosystem; 2.0 just released) | 2 (library you depend on, 0.x) | 2 (0.x to 7.x churn) | 0 (upstream churn, large codebase) | 0 |
| Licence (x2) | 3 | 3 (MIT, Apache-2.0) | 3 | 3 | 3 (MIT) | 3 (Apache-2.0) | **1** (custom: BSD-3 plus branding clause, [Open WebUI licence docs](https://github.com/open-webui/docs/blob/main/docs/license.mdx)) | 3 (MIT, [?] not re-read) |
| **Weighted total (max 60)** | 24 | **54** | 33 | 27 | 49 | 30 | 41 | 41 |

How to read it: B wins on parts already built and maintenance, not on speed. E is close and is the credible alternative.

### 2.2b Prototype measurements (throw-away, deleted after)

Built 2026-12-07 in `$KIROCREW_SCRATCH`, Vite 6.4.6 production build (npm resolved 6.4.6 under `@vitejs/plugin-react` 4.7.0, not 8.4.1), served from loopback, Playwright with Studio's bundled Chromium 1255 (headless, 1440x900, GPU as available), Windows desktop (lemonpepper), Node 20.18. **Each page holds the same 500-message thread** (250 user, 250 assistant; each assistant message has a list, a 14-line JS code block, a table, inline code: 20,265 DOM nodes for B). Then one **18 KB streamed reply** (12 sections, 12 code blocks, tables not included) is appended at 12 characters per 16 ms and the page keeps typing into a composer while it streams. Medians of 3 runs per cell, a fresh browser context each run.

Variants: **A** = vanilla + `marked` 18.4.0 + `innerHTML` (the "keep vanilla" option, reference floor; no syntax highlighting, not Studio's own `md.js`); **B** = React 19.3.1 + Streamdown 2.8.1 (Shiki highlighting, lazy); **E** = React + assistant-ui 0.15.38 (`useExternalStoreRuntime`, `ThreadPrimitive.Messages`) + `@assistant-ui/react-markdown` 0.14.26 with remark-gfm (no highlighter, so E does less work than B per code block). "+cv" = `content-visibility:auto` on each message. "tail60" = B but only the newest 60 messages mounted at first.

Metric definitions: first paint = FCP (= LCP here); "mounted" = two animation frames after the app mounted all messages; scroll = 120 mouse-wheel events of 400 px at 16 ms spacing, per-frame times from `requestAnimationFrame` (60 Hz frame = 16.7 ms, a dropped frame is > 33 ms, "jank" > 50 ms); typing latency = keydown to the second following animation frame, so **the floor is about 31 to 33 ms** (two frames), read it as "floor plus delay"; stream p95/max = frame time while the reply streams; long-task total = `longtask` entries during the stream. CPU throttling uses Chromium's `Emulation.setCPUThrottlingRate` (4x approximates a mid-range laptop; **not a real device, [?]**).

**Unthrottled (lemonpepper desktop)**

| Variant | First paint | Scroll p95 (jank >50 ms) | Typing p95, idle / while streaming | Stream frame p95 / max | JS heap start to end | Transfer |
|---|---|---|---|---|---|---|
| A vanilla + marked | 88 to 104 ms | 17.9 (0) | 31.5 / 33.0 | 18.0 / 20.5 | 4 to 4 MB | 61 KB |
| A + cv | 52 to 56 ms | 17.9 (0) | 30.8 / 32.6 | 17.9 / 19.0 | 4 to 4 MB | 61 KB |
| **B React + Streamdown** | 456 to 468 ms | 18.0 (0) | 31.2 / 32.9 | 18.2 / 20.5 | 29 to 42 MB | 780 KB |
| B + cv | 420 ms (1 run) | 17.9 (0) | 31.5 / 32.6 | 17.8 / 19.3 | 26 to 33 MB | 780 KB |
| **B tail60 + cv** | **140 ms** | 17.7 (0) | 31.2 / 32.6 | 17.9 / 19.6 | n/a | 780 KB |
| **E assistant-ui** | 340 ms (1 run) | 17.8 (0) | 30.7 / 35.7 | 20.2 / 27.1 | 42 to **108 MB** | 739 KB |
| E + cv | 300 ms (1 run) | 17.8 (0) | 31.4 / 33.1 | 20.9 / 27.4 | 42 to 114 MB | 739 KB |

**4x CPU throttle**

| Variant | First paint | Scroll p95 / max (jank >50 ms) | Typing p95, idle / while streaming | Stream frame p95 / max | Stream long tasks | Stream took (fed in ~15 s) |
|---|---|---|---|---|---|---|
| A vanilla + marked | 452 ms | 18.5 / 19.3 (0) | 30.4 / 33.9 | 28.1 / 38.6 | 0 | 17.7 s |
| A + cv | 248 ms | 18.4 / 19.4 (0) | 30.7 / 31.9 | 22.2 / 32.7 | 0 | 16.2 s |
| **B React + Streamdown** | **2,436 ms** | 36.8 to 39.5 / 57.7 to 62.5 (2 to 4 janky frames) | 30.6 to 32.3 / 40.9 to 43.1 | 26.3 / 38 to 40 | 0 | 18.5 s |
| B + cv | 2,228 ms | 18.8 / 20.8 (0) | 31.6 / 31.7 | 19.9 / 32.5 | 0 | 15.7 s |
| **B tail60 + cv** | **624 ms** | 18.4 / n/a (0) | 29.5 / 31.9 | 18.3 / 21.9 | 0 | n/a |
| **E assistant-ui** | 1,680 ms | 19.4 / 24.3 (0) | **62.4** (max 94) / **107** (max 136) | **74.2** / 130.6 | **57.9 s total, 565 frames >50 ms** | **66.9 s** (4.5x the feed time) |
| E + cv | 1,544 ms | 19.0 / 21.0 (0) | 62.9 / 90.3 | 71.6 / 180.8 | 60.0 s total | 64.5 s |

**What the numbers say** (fact first, then my reading):
1. **B streams smoothly even at 4x throttle**: 0 long tasks, stream frame p95 ≤ 26 ms, typing p95 ≈ 43 ms while streaming (about 10 ms over the 32 ms floor). Streamdown's block memoisation does what it says. Within the INP budget (≤ 100 ms) by a wide margin.
2. **E, as I wired it, fails under load**: at 4x the stream saturates the main thread (58 s of long tasks, reply finishes 4.5x late, typing p95 107 ms, so it breaches the 100 ms budget). Unthrottled it is fine in frame time but the heap grows 42 to 108 MB per reply. **Caveat, [?] on the cause:** `useExternalStoreRuntime` was given all 501 messages and `convertMessage` runs on each chunk, and react-markdown re-parses the whole message. A tuned setup (memoised converter, Streamdown or memoised blocks as the renderer) may remove most of this; I did not tune it. Consistent with the decision: **own the store, render with Streamdown**, adopt assistant-ui only if tuned numbers match B's.
3. **Mounting 500 rich messages is B's weak point**: 456 ms unthrottled (budget P8 is 500 ms: passes narrowly), 2.4 s at 4x (fails). `content-visibility:auto` does not fix mount cost (2,228 ms) but removes the scroll jank at 4x (janky frames 2 to 4 to 0; scroll p95 38 to 19 ms). **Mounting only the newest 60 messages first fixes first paint: 140 ms (1x), 624 ms (4x)**, with 2,445 nodes instead of 20,265. So the **thread view must window its initial render** (newest 60, older ones added on scroll-up or by a "Load earlier" button), and keep `content-visibility:auto`. That replaces full virtualisation for v1.
4. **A (vanilla + marked) is 5 to 9 times faster to first paint** (52 to 104 ms unthrottled, 61 KB) and equal or better everywhere else. It re-parses the whole message per chunk and still shows 0 long tasks, because `marked` is fast and there is no highlighter. It is a floor, not a contender for the product: it has no syntax highlighting here, no safe-markdown guarantees, and no component kit. The result does show that the front-end speed risk in B is **mount cost and bundle size, not scroll, input or streaming**.
5. Scroll and idle typing are at the 60 Hz floor for every variant at 1x; they only separate under CPU throttle.

**What was not measured:** real low-end hardware; Firefox and Safari; a real GPU-less machine; IME typing; a screen reader; Streamdown with Mermaid; a long reply with 100+ code blocks (Shiki cost grows with languages); the DOM cost of tool-call rows, approval cards and the Threads panel. The prototype used a React tree without those, so real first paint will be higher; keep P3 and P8 as CI gates on the real app.

**Bundle (production build, gzip):** B = shared React chunk 119.9 KB + app chunk 105.8 KB = about **226 KB** (Shiki grammars and Mermaid load lazily; browser-reported transfer including lazy chunks was 780 KB uncompressed on loopback). E = 119.9 + 106.3 = about **226 KB** (no highlighter). A = 17.4 KB `marked` + 0.4 KB app. The earlier throw-away (React + Streamdown + Zustand + TanStack Virtual) was 243 KB gzip in one chunk. Studio today ships about 140 KB total uncompressed.

The prototype folder and its local server were deleted after the runs; only the numbers above remain.

### 2.3 Why B over E (assistant-ui), the nearest rival

- assistant-ui offers two runtimes: LocalRuntime owns messages and gives branching, edit and regenerate; ExternalStoreRuntime lets your store own the messages and turns features on per callback ([assistant-ui runtime docs](https://www.assistant-ui.com/docs/runtimes/concepts/architecture)). Studio's messages live on the server with `run` ids, tool messages and chips, so only the external-store path fits.
- That path means adapting every Studio message to its message type and tracking its 0.x API (0.15.38, 2026-11-22) for a feature set that Studio would partly override (chips, bot threads, approvals).
- AI Elements gives the same visible parts as **source files in your repo** (installed by CLI, Apache-2.0, built on shadcn/ui; [AI Elements](https://elements.ai-sdk.dev/), [Vercel changelog](https://vercel.com/changelog/introducing-ai-elements)). You own and edit them. No upgrade treadmill for a library you cannot change.
- Fallback if edit/branch/regenerate proves hard to build in S3: adopt assistant-ui's `ExternalStoreRuntime` for the thread view only. Decision point at the end of S3. This is a cheap reversal because the store and SSE client are ours either way.

### 2.4 Why not the others

- **A. Keep vanilla + Web Components.** Fastest and lightest, and the current 40 ms load is proof. It loses on the thing the user judged: you would hand-write the accessible dialog, menu, combobox, toast, popover, tooltip, command palette, virtual list, streaming-safe markdown and code block. Each is a known source of a11y bugs. The post-mortem shows the cost of hand-rolling: no copy button, no rename, 668 dense lines in one file. Keep this option only if the user prizes zero build step over everything else.
- **C. Svelte/SvelteKit.** Good language, small output. Open WebUI uses it, but I found no maintained Svelte equivalent of AI Elements or Streamdown (a Vue 3 port of Streamdown exists, not Svelte [?]). SvelteKit adds server routing Studio does not need (Studio has its own Node server); plain Svelte 5 + Vite would do. Net: you would rebuild the chat parts.
- **D. SolidJS.** It is OpenCode's own UI language, so there is an argument for sharing knowledge and, one day, components. Solid 2.0.5 is dated 2026-12-06, one day old [F]; ecosystem for accessible kits is thin (Kobalte, Corvu) and for AI chat there is nothing of AI Elements' size [?]. Revisit only if the user later wants to fork OpenCode's `packages/app`.
- **F. Vercel AI SDK UI (`useChat`).** It expects its own message and stream protocol (UI message streams). Studio has its own SSE events and thread storage. Using `useChat` means writing a protocol adapter on the server that duplicates `runmodel.js`. Take the components, not the hook.
- **G/H. Fork Open WebUI or LibreChat.** Both are full apps with accounts, RAG, admin and plugin systems the user does not want ("no app ecosystem"), and both are chat-first, not main-chat-plus-bot-threads. Open WebUI's licence changed in April 2025 to BSD-3 plus a branding clause (relevant above 50 users; Studio is single-user, so it would be allowed, but it adds a legal footnote) ([Open WebUI licence](https://github.com/open-webui/docs/blob/main/docs/license.mdx), [Meetrix summary](https://meetrix.io/blogs/openwebui-vs-librechat/)). Rebasing a fork on their churn is a standing cost for one person. Use them as **design references**, not as a base.
- **Fork OpenCode's Solid web UI.** Fastest to "a chat that works with the engine", but the product model differs (no main chat, no bot threads panel, no Cognee), and you inherit its release cadence. The earlier lesson in memory ("use OpenCode's own web UI and build only what it lacks") is honoured by this record: Studio **does not rebuild** the engine's session/tool/permission logic; it renders the engine's events. What it builds is exactly what OpenCode's UI lacks: main chat, bot routing, Threads panel, Cognee, artifact strip, IDE deep links.

### 2.5 The stack, pinned (as of 2026-12-07 [F: npm])

| Layer | Choice | Version (date) | Why |
|---|---|---|---|
| Language | TypeScript strict | current | Types on the SSE event union catch the "stale not-available pill" class of bug |
| Build | Vite | 8.4.1 (2026-12-02) | Fast dev, static output into `public\` |
| UI | React | 19.3.1 (2026-10-14) | Ecosystem |
| Styling | Tailwind CSS 4 + CSS variables for tokens | 4.3.5 (2026-11-06) | Tokens in one file, no runtime CSS, CSP-friendly |
| Components | shadcn/ui on **Base UI** | Base UI 1.9.0 (2026-10-09) | shadcn's newer default is Base UI per [dev.to report](https://dev.to/preetsuthar17/shadcnui-switched-to-base-ui-here-is-what-actually-changes-in-your-code-18li) (secondary); Radix still current (`@radix-ui/react-dialog` 1.3.3, 2026-12-06). Pick one at scaffold time, do not mix. |
| Chat parts | AI Elements, copied as source | CLI 1.9.1 (2026-10-14) | Conversation, Message, PromptInput, Reasoning, Tool, CodeBlock, Actions |
| Markdown | Streamdown (with `remend` for half-finished markdown) | 2.8.1 (2026-11-24) | Built for streaming; memoises finished blocks ([Streamdown](https://github.com/vercel/streamdown), [Vercel changelog](https://vercel.com/changelog/introducing-streamdown)) |
| Highlighting | Shiki (via Streamdown, lazy per language) | 4.6.1 | |
| Command palette | cmdk (shadcn `Command`) | 1.1.1 (2025-03-14) [last release 9 months old: check it still builds with React 19.3] | |
| Server state | TanStack Query | 5.108.6 | Thread list, bots, settings |
| Client state | Zustand | 5.1.0 | Live-run store, drafts, UI state |
| Virtual list | TanStack Virtual (only if content-visibility fails the budget) | 3.14.32 | See shortcut note below |
| Icons | lucide-react | 1.88.0 (ISC) | |
| Unit/component test | Vitest | 5.1.2 | |
| E2E, a11y, visual | Playwright 1.65.2 (already in `studio\package.json`) + `@axe-core/playwright` 4.14.1 (MPL-2.0, dev only) | | |
| Engine client | `@opencode-ai/sdk` 1.19.6 (MIT) only on the **server**; browser talks to Studio's API only | | keeps the browser off OpenCode's port |

Dependency count is a risk, so: no state library beyond two, no animation library (CSS only), no CSS-in-JS. `motion` 15.0.1 is skipped on purpose.

`shortcut: no virtual list; mount the newest 60 messages, add older ones on scroll-up, plus CSS content-visibility:auto per message; upgrade to TanStack Virtual when the 1,000-message gate (P8) fails.` Measured in 2.2b: windowing cut first paint from 456 ms to 140 ms (1x) and 2.4 s to 624 ms (4x); `content-visibility` removed scroll jank at 4x. Virtualising a chat is hard because streaming changes the last item's height and find-in-page breaks.

### 2.6 Consequences and risks

- **Build step arrives.** Cost: a `package.json` script and a `dist` into `public\`. Mitigation: the server serves static files as today; `verify.ps1` gains `npm run build` and the gates.
- **Dependency churn** (React kits move fast; Base UI 1.x vs Radix split). Mitigation: components are copied source, lockfile committed, renovate-style monthly bump with the gates as the safety net.
- **Bundle size.** Measured baseline: React 19 + Streamdown + Zustand + TanStack Virtual = 793.8 KB raw, **243 KB gzip** (single chunk, Vite 6.4.6 as resolved in my scratch; Mermaid and Shiki languages split off lazily). Studio today ships 140 KB total, so this is 1.7x heavier in transfer. On loopback that is a few ms. Budget in section 5.
- **AI Elements assumes Next.js-style paths in docs**, but it is plain React components; I did not install them. **[?]** that they work unchanged under Vite: low risk, verify in S1 (gate: a Playwright render of Message + CodeBlock + Tool).
- **Radix maintenance doubt**: one 2026 comparison says Radix slowed after its acquisition ([dualite.dev](https://dualite.dev/blogs/best-ui-component-libraries), secondary and opinion), while the registry shows Radix packages updated on 2026-12-06 [F]. Base UI is the hedge.

### 2.7 Reversal cost

Low until S3. The backend API does not change (beyond S0). The store and SSE client are framework-agnostic TypeScript. Components are source in the repo. Moving to Svelte or Solid later means rewriting `components\` only.

---

## 3. Design system

What professional agent apps share (from the four comps in `notes\comps\`, which I opened, and the post-mortem). Each rule below is **[R]** unless it cites.

### 3.1 Comp reading, in one table

| Comp | Take | Leave |
|---|---|---|
| 1 Kiro Crew chat | Full-width conversation, one pinned composer with `+`, mic, one send; a quiet footer under each reply (model, cost, time, date, quote, copy, more); real tables; file paths shown as chips | Nothing structural |
| 2 Studio today | Streaming, Stop, markdown | Floating composer, "Resume a recent run" card grid, status header that contradicts the last message |
| 3 New session | Empty state with one decision card, composer chips for repo/model/mode on the composer itself, no side panels when empty | Hard-coded machine/repo picker is IDE-adjacent, keep only repo and bot |
| 4 Claude main chat + Threads | Message bubble for the user only, assistant text on the plain background, a small inline "task chip" (icon, title, state), a right **Threads** panel with tabs, search, an artifact thumbnail strip, group headers with counts, one-line status per row, unread dot, age at the right | A tab labelled Context (v3 plan already defers it) |

### 3.2 Principles

1. **Conversation first.** In any view the order of importance is: message list, composer, then everything else. Side panels are closed by default below 1280 px.
2. **Quiet chrome.** Actions appear on hover or focus of a message and are always reachable by keyboard. State is a small dot or word, not a banner.
3. **State is truth.** Every status shown is derived from one store field; a header cannot say "Finished" while the last message has no reply (post-mortem comp 2). Enforced by a unit test over the run-state reducer.
4. **No dead controls.** A control that cannot work is absent, not disabled-with-pill. (Post-mortem P8.)
5. **Never lose work.** Draft, half reply, scroll position and open thread survive reload.

### 3.3 Tokens

All in one `tokens.css`, exposed as CSS variables, consumed by Tailwind. Values are starting points to tune against the comps by eye, then frozen.

| Token set | Spec |
|---|---|
| **Type family** | UI: system UI stack (`ui-sans-serif, system-ui, "Segoe UI Variable", ...`) so Windows renders crisply and there is no font download. Mono: `ui-monospace, "Cascadia Code", Consolas`. No custom web font in v1 (saves ~100 KB, avoids a layout-shift source). |
| **Type scale** (px / line-height) | 12/16 caption, 13/20 meta and code, 14/20 UI labels, **15/24 message body**, 17/26 section title, 20/28 page title, 24/32 empty-state heading. Weights 400, 500, 600 only. |
| **Measure** | Message column max width 720 px (about 70 characters at 15 px). Code and tables may overflow-scroll up to the pane width. |
| **Spacing** | 4 px grid: 4, 8, 12, 16, 24, 32, 48. Between turns 24; between blocks in one reply 12; inside chips 8 x 4. |
| **Density** | One density in v1 (comfortable). Row heights: thread row 56 (two lines), palette row 36, menu row 32, toolbar button 32. Pointer targets ≥ 32 px (above the 24 px WCAG minimum); on coarse pointers ≥ 44 px. |
| **Radius** | 6 (inputs, chips), 10 (cards, composer), 16 (user message bubble), full for dots. |
| **Elevation** | Dark: borders and slight surface lightness, no big shadows. Light: one soft shadow for popovers only. |
| **Colour** | Neutral scale of 11 steps per theme + one accent + semantic (success, warning, danger, info). Contrast gates: text ≥ 4.5:1, large text and UI borders/icons ≥ 3:1, in both themes, checked by script. Accent is not user-pickable (the post-mortem marked accent/font pickers as gold-plating). |
| **Themes** | `prefers-color-scheme` default, manual override stored in settings. `color-scheme` meta already set today (keep). Same tokens, two value sets. |
| **Motion** | 120 ms hover/focus, 180 ms panel slide and menu, 240 ms toast; easing `cubic-bezier(.2,0,0,1)`. No motion on streaming text. Honour `prefers-reduced-motion` (replace slides with fades under 80 ms, stop spinners animating to opacity pulse). |
| **Iconography** | One set (lucide), 16 px in rows, 20 px in toolbar, 1.5 px stroke. Every icon-only button has an accessible name and a tooltip. |
| **Z layers** | base 0, sticky 10, panel 20, popover 30, dialog 40, toast 50. |

### 3.4 Message layout

- **User message:** right-aligned bubble, max 80% of column, surface-2 fill, 16 px radius. Hover row: copy, edit. Edit turns the bubble into the composer inline; sending discards later messages (decided in v3 plan).
- **Assistant message:** no bubble, plain text on the page background, left aligned in the 720 px column. Streaming shows a stable caret at the end of the last block; completed blocks never re-render (Streamdown memoises them).
- **Message footer (always rendered, low contrast, brightens on hover/focus):** copy, regenerate (last reply only), thumbs are **not** built (no use), bot name, model, time to first token, total time, tokens, timestamp. Matches comp 1's footer. Tokens/time come from the existing `usage` fields.
- **Turn grouping:** consecutive assistant blocks (text, tool calls, text) form one turn with one footer.
- **Timestamps:** day separators ("Today", "Yesterday", date) as in comp 4, per-message time on hover.
- **Scroll anchoring:** the user's new message anchors near the top and the reply grows beneath it (this is also AI Elements' documented behaviour, see [shadcn chat docs](https://ui.shadcn.com/docs/ai-elements/base/chat)); auto-follow stops the moment the user scrolls up and a "Jump to latest" pill appears with an unread count.
- **Code blocks:** header row with language label, Copy, Wrap toggle; line numbers off by default; 13/20 mono; horizontal scroll with a visible scrollbar and keyboard focus (`tabindex=0`, labelled); copy gives plain text; the Copy button shows a 1.5 s "Copied" state announced politely. File paths in prose become chips that open in the IDE through the existing `ideLink.js` logic (ported).
- **Tables:** real `<table>`, sticky header inside scroll container, zebra off, copy-as-markdown action.
- **Links:** external links open in a new tab with `rel="noopener noreferrer"`; non-http(s) schemes stripped; show the real URL on hover/focus.
- **Images in model output:** **not loaded** from remote hosts (CSP and renderer both); show a placeholder chip "Image blocked: host" with a one-click "open" link. Rationale: markdown image URLs are a known exfiltration path for prompt injection **[R]**; the CSP below enforces it even if the renderer misses one.

### 3.5 Tool-call rendering (the part that makes an agent app look professional)

One collapsible row per tool call, in the turn, in order:

- **Collapsed (default):** status glyph (spinner / check / cross / lock for waiting-approval), verb + object in plain words ("Read `parser.js`", "Ran `npm test`", "Edited `a.js`"), elapsed time, chevron. Row height 32 px. Consecutive read-only calls group into "Read 5 files" and expand into the list.
- **Expanded:** input (formatted key/values, long values truncated with "show all") and output (monospace, 12 lines then "show 214 more"), duration, raw JSON toggle (this satisfies the post-mortem's "show request" need at the tool level).
- **Edit/write calls:** show the filename, `+N -M`, and an **Open in IDE** button. No diff viewer (IHE rule).
- **Command calls:** command line in a code block, exit code chip, output tail.
- **Approval card (inline, same position as the call):** what, where (path or command), why it needs approval, buttons **Allow once**, **Always allow for this bot**, **Reject**; keyboard: focus lands on the card when it appears and a polite announcement is made; Enter allows once only when the card is focused, never globally. State persists after resolution as a one-line receipt.
- **Reasoning/thinking:** collapsed "Thought for 12 s" row, expands to text; never shown by default.
- **Plan/todo block:** only when the engine sends a todo list; checkboxes read-only.
- **Errors:** red-bordered row with the engine's message and a Retry action; never a bare "failed".

### 3.6 States

| State | Spec |
|---|---|
| Empty (main chat) | One heading, one sentence of what to type, composer focused, 3 suggestion buttons that are **fixed text** (not model-written), `@bot` hint. No cards, no stats. |
| Empty (Threads panel) | "No threads yet. Ask the main chat to hand something off." |
| Loading (initial) | Skeleton rows matching final heights (zero layout shift: CLS ≤ 0.02 gate). No full-page spinner. |
| Loading (reply pending) | A "Working…" row under the user's message after ≤ 100 ms, replaced by streamed text; elapsed counter after 5 s. |
| Streaming | Caret, Stop button replaces Send (Esc also stops). Composer stays typeable; Enter queues or steers per the v3 plan. |
| Interrupted by reload/crash | Reattach to the live run (S0). If the run is gone, a visible "Reply interrupted. Retry" row, never a silent end. |
| Offline/engine down | Banner under the header (not a modal): "OpenCode is not reachable at 127.0.0.1:4400. Retry" with last-checked time, composer disabled with a reason line. |
| Error (request) | Inline in the turn, with Retry. Toasts only for confirmations (copied, renamed). |
| Destructive | Delete thread asks for confirmation in a dialog with the thread title in it, or deletes immediately with an Undo toast for 8 s (recommended: Undo toast; one step, no friction). |
| Permission pending | Row turns amber in the Threads panel, count badge on the panel button, title changes to "(1) Studio" so a background tab shows it. |

---

## 4. Component inventory with specs

"Gate" = the test that proves the spec (details in section 7). All text is in the string catalogue from the start (section 5.5).

| # | Component | Spec (behaviour, sizes, a11y) | Gate |
|---|---|---|---|
| 1 | **AppShell** | CSS grid: main column (flex) + Threads panel 340 px. Below 1280 px panel is a drawer (focus-trapped dialog); below 760 px single column. Landmarks: `header`, `main`, `aside` with labels; skip link to composer. | E2E at 1440/1024/390; axe |
| 2 | **TopBar** | Breadcrumb ("Main chat" or "Main chat / thread title"), model chip, theme toggle, overflow menu. Height 48. | axe, keyboard |
| 3 | **MessageList** | `role="log"`-style container, `aria-label="Conversation"`, not announcing every token. A separate polite live region announces "Reply finished" and approval requests. `aria-busy` while streaming. Scroll anchoring and Jump-to-latest as above. `content-visibility:auto` per turn. | scroll perf gate, SR script |
| 4 | **UserMessage** | Bubble, hover actions copy/edit, edit mode inline, Esc cancels, Ctrl+Enter sends. | E2E edit/resend |
| 5 | **AssistantTurn** | Streamdown body, tool rows, footer. Footer actions: copy, regenerate, "show request" (opens a dialog with the exact messages sent to the engine; addresses post-mortem item 10). | E2E, unit |
| 6 | **Markdown** | Streamdown config: sanitised, URL prefix allow-list (`https:`, `http:`, `mailto:`, relative), images blocked unless same-origin, tables, math off, Mermaid on demand only (Mermaid 11 is already in `package.json`; lazy chunk). | XSS corpus test |
| 7 | **CodeBlock** | As 3.4. Shiki languages loaded lazily; fallback plain `<pre>` instantly, highlight swaps in without layout shift. | unit, CLS |
| 8 | **ToolCallRow** | As 3.5; states pending, running, done, failed, waiting-approval. | state-matrix test over all states |
| 9 | **ApprovalCard** | As 3.5. | E2E with stub engine |
| 10 | **TaskChip** | Inline in the main chat: bot avatar (initial), title, state word, Open. Updates in place (one chip per task). Whole chip is a button; state changes announced politely. | E2E (v3 criteria) |
| 11 | **ReportCard** | "Builder reported": first 280 characters, changed-file count, Open. | E2E |
| 12 | **Composer** | Auto-growing textarea (1 to 8 lines then scroll), Enter send, Shift+Enter newline, IME-safe (no send during composition), pinned to bottom with `padding-bottom: env(safe-area-inset-bottom)`, draft saved to `localStorage` per thread every 300 ms debounce, ArrowUp on empty recalls last message, `@` opens bot/file menu, `/` opens command menu, paste of long text offers "attach as file" **[?] decide later**, character counter only near limit, context meter (used/limit tokens) with a click to compact (if engine supports). Send ↔ Stop swap keeps focus. | E2E; draft survives reload |
| 13 | **MentionMenu / SlashMenu** | Combobox pattern (`role=combobox` + `listbox`), arrow keys, Enter selects, Esc closes, filter as you type, max 8 rows, shows bot description. | axe + keyboard test |
| 14 | **ThreadsPanel** | Tabs (Threads only in v1), search field (Ctrl+K focuses palette instead, see 16), artifact strip (horizontal scroll, 96x64 thumbnails, `aria-label` per item), groups **Waiting on you / Running / Idle** with counts, collapsible. | E2E |
| 15 | **ThreadRow** | 56 px, two lines: title (rename inline with F2 or double-click), one-line status; right: age, unread dot. Context menu (right-click and `…` button, same items): Rename, Archive, Delete (undo toast), Copy link, Export. Status glyph has text alternative. Arrow keys move, Enter opens. | E2E rename/delete |
| 16 | **CommandPalette** | Ctrl/Cmd+K. Sections: Threads (search by title and body via `/api/search`), Bots, Actions (New main chat, Toggle theme, Open settings, Stop run, Open in IDE), Recent. Fuzzy filter, 36 px rows, shows shortcut hints. Opens in ≤ 50 ms. | E2E; perf gate |
| 17 | **ShortcutsDialog** | `?` shows all shortcuts. Every shortcut also exists as a menu item (WCAG 2.1.4: single-character shortcuts only active when not typing, and remappable or off). | axe |
| 18 | **ArtifactStrip / ArtifactViewer** | Thumbnails from artifact pages; viewer is a sandboxed `iframe` (server already sends `sandbox allow-scripts` CSP) in a dialog, `title` set, Esc closes. | security test |
| 19 | **Dialog / Drawer / Popover / Menu / Tooltip / Toast / Tabs / Select / Switch / Checkbox / Button / Input / Badge / Skeleton / ScrollArea** | shadcn on Base UI. Focus trap and return, Esc, labelled. Tooltips appear on focus too and dismiss on Esc (WCAG 1.4.13). Toasts: polite live region, 5 s, pausable, never the only place an error appears. | axe over a kitchen-sink page |
| 20 | **EmptyState** | As 3.6. | snapshot |
| 21 | **ErrorBoundary + ConnectionBanner** | Banner as above. A render crash shows "Something broke. Reload" with the error id and logs it to the server. | fault-injection test |
| 22 | **SettingsPage** | Model, IDE, theme, think, context size. No accent/font pickers (decided gold). Form labels, inline validation. | axe |
| 23 | **BotsPage** | List + editor for instructions/tools/model. Reached from a menu, not the rail. | E2E CRUD |
| 24 | **StatusDot / StateBadge** | Colour + shape + text, never colour alone (WCAG 1.4.1). | axe, unit |
| 25 | **IdeLink** | Port of `ideLink.js` (keeps its tests): `vscode://` and `kiro://` forms, shows "Open in <IDE>". | existing unit tests moved |
| 26 | **RunStore (not visual)** | Zustand store + reducer over the SSE union type; `reattach(runId, lastEventId)`; single source for every state shown. | reducer unit tests incl. property test: header state equals last message state |
| 27 | **SSEClient (not visual)** | `fetch`-stream reader with `Last-Event-ID`, exponential backoff 0.5 s to 8 s with jitter, heartbeat timeout 15 s, rAF batching (≤ 1 markdown update per frame). | stub server drop test |

---

## 5. Standards checklist (with numbers)

Mark each row pass/fail in CI where "CI" is shown. Targets are mine **[R]** unless a source is cited. Local app on loopback, desktop Chromium primary (Edge/Chrome), Firefox and Safari smoke only.

### 5.1 Accessibility: WCAG 2.2 AA

W3C Recommendation since 2023-10-05; adds nine criteria to 2.1 and removes 4.1.1 Parsing ([W3C: what's new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), plus secondary summaries).

| # | Check | Number / rule | How |
|---|---|---|---|
| A1 | axe-core, tags wcag2a, wcag2aa, wcag21aa, wcag22aa | 0 violations in every view and every state of the state matrix | CI, `@axe-core/playwright` |
| A2 | Contrast | text 4.5:1, large text 3:1, UI components and focus rings 3:1, both themes | CI script over tokens + axe |
| A3 | Target size (2.5.8) | ≥ 24x24 CSS px minimum; our own floor 32 px (44 on coarse pointer) | CI: bounding-box check on all `button, a, [role=button]` |
| A4 | Focus not obscured (2.4.11) | sticky composer and top bar never cover the focused element: `scroll-padding-bottom` = composer height | E2E: Tab through 40 stops, assert each is within the visible area |
| A5 | Focus visible | 2 px ring, 3:1 against both neighbours, on every interactive element | visual + axe |
| A6 | Dragging (2.5.7) | any drag action (reorder, resize panel) has a click/keyboard alternative; v1 has no drag-only action | review |
| A7 | Redundant entry (3.3.7) | drafts and form values retained after reload or error | E2E |
| A8 | Accessible authentication (3.3.8) | LAN password field allows paste and password managers (`autocomplete=current-password`), no puzzle | E2E |
| A9 | Consistent help (3.2.6) | "Help / shortcuts" in the same place on every view | review |
| A10 | Reflow (1.4.10) | no horizontal scroll at 320 CSS px wide (= 400% zoom on 1280) except code/table regions | E2E at 320 |
| A11 | Text spacing (1.4.12) | no clipping with line-height 1.5, paragraph 2x, letter 0.12em, word 0.16em | E2E style injection |
| A12 | Keyboard | every function reachable; no trap; tab order = visual order; Esc closes overlays; documented shortcuts, none single-key while a text field is focused (2.1.4) | E2E |
| A13 | Screen reader | NVDA + Edge on Windows: new reply announced once on completion, not per token; approval announced; thread list readable; palette announces result count. Manual pass each milestone **[?]: needs a human or recorded run; cannot be fully automated** | manual checklist, 20 steps |
| A14 | Reduced motion | `prefers-reduced-motion` removes slides and pulses | E2E emulate |
| A15 | Zoom/forced colours | usable at 200% and in Windows High Contrast (`forced-colors`) | E2E emulate |
| A16 | Language and names | `lang` set; every icon button named; landmarks unique labels | axe |
| A17 | Status not by colour alone | dot + word/shape (1.4.1) | axe + review |

### 5.2 Performance budgets

Public pass lines: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile ([web.dev Core Web Vitals](https://web.dev/articles/vitals), summarised by secondary sources). Studio is on loopback, so our budgets are tighter. Baseline measured today: FCP 40 ms, LCP 180 ms, CLS 0.022, 140 KB.

| # | Metric | Budget | How |
|---|---|---|---|
| P1 | Initial JS, gzip | ≤ 300 KB (baseline of the stack: 243 KB). Lazy: Shiki languages, Mermaid, Settings/Bots pages, palette data | CI: build size check |
| P2 | Total transfer, cold, empty chat | ≤ 450 KB | Playwright |
| P3 | FCP / LCP, cold, loopback | ≤ 300 ms / ≤ 800 ms | Playwright `PerformanceObserver` |
| P4 | CLS | ≤ 0.05 (public line 0.1) | same |
| P5 | Input latency (typing in composer), thread of 500 messages | p95 ≤ 50 ms key-to-paint; INP ≤ 100 ms | Playwright trace, CDP |
| P6 | Streaming render | ≤ 1 markdown update per animation frame; no long task over 50 ms while streaming 20 tokens/s into a 2,000-word reply | `longtask` observer |
| P7 | Event to paint | SSE token arrival to pixels ≤ 100 ms p95 | in-page marks |
| P8 | Long thread | open a 1,000-message thread (200 with tool calls): first paint ≤ 500 ms at 1x and ≤ 1,000 ms at 4x CPU throttle; scroll end to end with no frame > 50 ms at 4x; JS heap ≤ 150 MB. Prototype reference (500 msgs, 60 mounted): 140 ms / 624 ms, 0 janky frames, 2,445 nodes | seeded fixture + trace |
| P9 | Thread switch | ≤ 150 ms with cached data, ≤ 400 ms cold | E2E timer |
| P10 | Palette open and filter | open ≤ 50 ms; filter 1,000 threads ≤ 30 ms per keystroke | unit/E2E |
| P11 | Reattach after reload | live run resumes showing prior text ≤ 1 s | E2E with stub |
| P12 | Memory over time | 8 hours idle with SSE open: heap growth ≤ 20 MB | soak script, nightly |

### 5.3 Responsiveness

Three layouts: ≥ 1280 two columns; 760 to 1279 one column + Threads drawer; < 760 single column with bottom nav (phone use over LAN is possible; keep it working, not polished). Gates: E2E screenshots at 1440x900, 1024x768, 768x1024, 390x844; no horizontal scroll; composer within 24 px of the viewport bottom (v3 criterion 2). Support `dvh` units so mobile browser bars do not hide the composer.

### 5.4 Security headers and CSP for a local app

Today: none (measured). Recommended on every response from Studio, tested by a header check script:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline';
  img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), clipboard-read=()
```

Notes **[R]**:
- No inline scripts: Vite output has none, so `script-src 'self'` holds. `style-src-attr 'unsafe-inline'` is there because Base UI/Floating UI set inline `style` attributes for positioning; it is the narrowest relaxation (attributes only, not `<style>` blocks). **[?]** confirm in S1 with the CSP on; if it breaks nothing, drop it.
- `img-src` without `https:` is the exfiltration block described in 3.4.
- Artifact pages keep their own stricter CSP (`sandbox allow-scripts`, already in `server.js`); the viewer iframe adds `sandbox` and never `allow-same-origin`.
- Keep the existing Host and Origin checks (DNS-rebinding defence). Add `Sec-Fetch-Site` check on writes (`same-origin` or `none`) as a second layer. Bind to 127.0.0.1 only unless LAN mode.
- In LAN mode add HTTPS or accept that Basic auth is clear text on the LAN; say so in settings. `Strict-Transport-Security` only when served over HTTPS.
- Markdown renderer: sanitise (no raw HTML), allow-list URL schemes, strip `javascript:` and `data:` links, never `dangerouslySetInnerHTML` outside the sanitiser. A test corpus of 30 XSS payloads must render inert (CI).
- Copy-to-clipboard uses the user gesture API only.

### 5.5 Internationalisation basics

Not translating in v1, but so a later language costs days, not weeks:
- All UI strings in one catalogue accessed by `t('key')`; no sentence assembled from fragments; plurals through ICU-style or `Intl.PluralRules`. (`i18next` 27.2.11 is available; a 30-line own `t()` is enough for one language. Decision: own `t()` + `Intl`, upgrade when a second language is real.)
- Dates, times, numbers via `Intl.DateTimeFormat` / `NumberFormat`; relative times via `Intl.RelativeTimeFormat`.
- Logical CSS properties (`margin-inline-start`, not `margin-left`) so RTL works; `dir="auto"` on message text so mixed-direction content renders correctly.
- `lang` attribute on `<html>`; CJK-safe line-breaking (no forced `word-break`); IME composition respected by Enter-to-send (check `isComposing`).
- Gate: lint rule bans literal user-visible strings in JSX (`eslint-plugin-jsx-a11y` 6.10.2 for a11y lint; an i18n lint rule for strings **[?]** pick one at S1).

### 5.6 Quality process gates (what stops another "intern" release)

1. Every user-visible feature has a Playwright test written from the user's task list (`POSTMORTEM` table rows become tests: new chat, 5 turns, copy, rename, delete, reload mid-run, regenerate, edit/resend, draft survives).
2. A **stub engine** (deterministic, scriptable: slow, drop, tool call, approval, error) so tests never depend on model output. v3 plan already specifies this.
3. State-matrix page: every component in every state rendered side by side; axe and screenshot per state.
4. Visual regression: screenshot diffs with tolerance 0.1% at the three widths, both themes; reviewed by the user once to set baselines.
5. No "done" without the 20-minute-session script passing (the post-mortem scenario, scripted).

---

## 6. How the leaders score (what could and could not be measured)

Script: Playwright (Chromium 1255 bundled with Studio) at 1440x900, cold context, one load + 2.5 s idle, `performance` entries, axe-core with the WCAG 2.2 tags, response headers. 2026-12-07. Public, logged-out pages only.

| Page | FCP / LCP (ms) | Transfer | Requests | axe violations | CSP / other headers |
|---|---|---|---|---|---|
| **Studio (today, loopback)** | 40 / 180 | 140 KB | 22 | **0** | none |
| opencode.ai (marketing) | 264 / 264 | 426 KB | 75 | 1 (color-contrast, 2 nodes) | CSP, HSTS, nosniff, referrer, permissions, frame |
| elements.ai-sdk.dev (AI Elements docs) | 712 / 712 | 1,861 KB | 81 | 6 (button-name x17 nodes, label, link-name, aria-valid-attr-value, aria-allowed-attr, scrollable-region-focusable x4) | HSTS only |
| assistant-ui.com | 680 / 680 | 1,973 KB | 142 | 1 (color-contrast, 18 nodes) | CSP, HSTS, nosniff |
| openwebui.com | 1,156 / 1,156 | 1,384 KB | 106 | 3 (color-contrast x48, meta-viewport, svg-img-alt) | none |
| librechat.ai | 1,228 / 1,228 | 1,156 KB | 114 | 0 | none |
| claude.ai/login | 295 / 295 | 407 KB | 5 | 1 (meta-refresh) | CSP and the full header set |
| chatgpt.com | 3,118 / n/a | 401 KB | 3 | 1 (meta-refresh) | full set, no CSP on this response |

**Reading this honestly:**
- **chatgpt.com and claude.ai returned a challenge/redirect page** (3 and 5 requests, a `meta-refresh`), not the product. Those two rows measure the gatekeeper, **not their apps**. The logged-in chat apps of Claude, ChatGPT, Cursor, Kiro cannot be measured without credentials. **I could not verify how the frontier apps score.** The only valid use of those rows is their headers: both send HSTS, nosniff, referrer policy and permissions policy, claude.ai also a CSP.
- The rows for the kit sites are **marketing/docs sites**, not the libraries' components. axe findings on `elements.ai-sdk.dev` (17 unnamed buttons) say nothing about AI Elements' own components; I did not render them. **[?]** component-level accessibility of AI Elements and assistant-ui is unverified. Gate S1 exists to verify it before committing.
- The useful finding: even the tool vendors' own sites carry axe failures, so "0 violations" in CI is a bar most of the field does not clear, and Studio can clear it. Studio's current 0 is on one view only.
- Studio's header gap is real against the two sites that do set them (opencode.ai and assistant-ui.com send a CSP).

---

## 7. Migration plan in slices

Principles: strangler pattern; each slice ends in a **gate** that a stranger can run; the old UI stays until the new one passes the post-mortem scenario; one slice in flight at a time. Estimates are for one person with an agent, in focused sessions **[R]**, not promises.

| Slice | What | Done when (gate) | Rough size |
|---|---|---|---|
| **S0 Server prerequisites** | (a) Detach runs from the HTTP connection: the run continues if the browser leaves; events buffered with ids; `GET /api/threads/<id>/events?after=<id>` replays and follows (SSE, `Last-Event-ID`). (b) Add `PATCH /api/threads/<id>` for title, archive. (c) Security headers from 5.4 (CSP in report-only first). (d) Heartbeat comment every 10 s. (e) Stub engine if not yet present. | Reload mid-run: run completes and the UI reattaches (post-mortem "Reload during a reply" row passes via API test); header test script green; the old UI still works under the new headers (fix its inline code or serve the old one with a relaxed CSP at `/legacy`) | 1 to 2 days |
| **S1 Scaffold and design system** | Vite + TS + Tailwind + shadcn(Base UI) + AI Elements into `studio\web\`; `tokens.css`; kitchen-sink/state-matrix page; Vitest + Playwright + axe + bundle-size check wired into `verify.ps1`; CSP on. | Kitchen-sink page: axe 0 violations, both themes, contrast script passes, bundle ≤ 300 KB gz, AI Elements Message/CodeBlock/Tool render under CSP **(this resolves the [?] items above)** | 2 days |
| **S2 Shell and read-only thread** | AppShell, Threads panel (read), ThreadRow, MessageList (newest-60 window + `content-visibility`), AssistantTurn, Markdown, CodeBlock, ToolCallRow rendering of **existing** threads from `/api/threads`. RunStore reducer + unit tests. | Existing threads render with correct tool rows and copy buttons; state-matrix green; 1,000-message fixture meets P8 at 4x CPU throttle (prototype reference: 624 ms first paint with 60 mounted) | 3 days |
| **S3 Live chat** | SSEClient, Composer (drafts, Enter/Shift+Enter, IME), streaming, Stop/Esc, reattach, scroll anchoring, message actions (copy, edit/resend, regenerate), approvals, errors, offline banner. **Decision point: keep own thread view or adopt assistant-ui ExternalStoreRuntime** if edit/branch cost exceeds 2 days. | The scripted 20-minute scenario (new chat, 5 turns, copy, edit, regenerate, stop, reload mid-run, delete) passes on the stub **and** once live; P5 to P7 and P11 pass | 4 to 5 days |
| **S4 Main chat and routing UI** | Main chat view, TaskChip, ReportCard, Threads panel groups (Waiting/Running/Idle), unread dots, rename/archive/delete with undo, search, artifact strip, MentionMenu, SlashMenu, CommandPalette, shortcuts dialog. (Backend per `PLAN-studio-v3.md`.) | v3 criteria that touch UI pass in Playwright; A1 to A12 pass | 4 to 6 days |
| **S5 Cut over and polish** | Bots page, Settings page, empty/loading/error states, responsive pass, NVDA manual pass, visual baselines, i18n lint, soak test. Serve new app at `/`, delete `public\app.js`, `style.css`, `md.js`, `runmodel.js` (keep `ideLink` and `runmodel` tests ported). | Full checklist in section 5 green; user signs the visual baselines; old files deleted; `/legacy` removed | 3 to 4 days |

Order rationale: S0 first because the worst measured failure is server-side; S1 before any screen because it resolves the unverified claims (AI Elements under Vite and CSP, a11y of components) while reversal is still cheap.

Rollback per slice: new app is a separate build output; old UI untouched until S5; reverting is a route change.

Not in scope here (YAGNI): mobile app, offline mode, voice, plugin UI, themes beyond light/dark, a diff viewer, a file tree.

---

## 8. The line (PROVIDE / PROVIDE-LITE / FRONTIER-LOCKED)

| Capability | Verdict | Reason and evidence |
|---|---|---|
| Streaming chat with markdown, code, tables | **PROVIDE** | Streamdown + Shiki, open source, built for incomplete markdown ([Streamdown](https://github.com/vercel/streamdown)) |
| Tool-call, reasoning, approval rendering | **PROVIDE** | AI Elements components (Tool, Reasoning, Actions) plus Studio's own event union; OpenCode emits tool and permission events |
| Threads panel, groups, search, artifact strip | **PROVIDE** | Plain UI over `/api/threads` and `/api/search`; no model needed |
| Command palette, shortcuts, drafts, rename/archive/delete | **PROVIDE** | cmdk and local storage; the frontier apps do nothing that needs a closed service here |
| Reload-safe runs and reattach | **PROVIDE** | Needs the S0 server change (buffered events, `Last-Event-ID`); standard SSE |
| WCAG 2.2 AA and performance budgets | **PROVIDE** | Measurable in CI with axe and Playwright; Studio already scores 0 axe violations on one view |
| Long-thread virtualisation | **PROVIDE-LITE** | `content-visibility` first, TanStack Virtual if the P8 gate fails; chat virtualisation with streaming is the hard case, so only as needed |
| Native-feeling desktop shell (tray, global hotkey, OS notifications) | **PROVIDE-LITE** | Browser Notifications and the tab title badge now; wrap in a Tauri/Electron shell later if wanted. OpenCode's desktop app uses a wrapper ([secondary source](https://github.com/bgauryy/open-docs/blob/main/docs/opencode/18-desktop-application.md)) |
| Voice input/dictation | **PROVIDE-LITE** | Browser Web Speech API or local Whisper via the home server; not built in v1 (user's comp shows a mic but the QOL matrix marks voice as polish to skip) |
| Inline images/attachments in chat | **PROVIDE-LITE** | Technically open (local vision models via Ollama); left out by the v3 plan |
| Real-time cross-device sync, cloud accounts | **PROVIDE-LITE** | LAN mode with a password covers one user; hosted sync is a service we would run ourselves, not a lock |
| Anything that depends on the model being frontier-grade (agent routing accuracy, long autonomous runs) | **Not in this report's scope** | The user rules model quality out. No UI capability here is locked behind a frontier model or closed service. |

No FRONTIER-LOCKED item found in the front end. The front end is commodity open source; the gap to the leaders is polish and process, not access.

---

## 9. Skills we are missing

| Skill (proposed name) | Purpose | What it would check |
|---|---|---|
| `studio-ui-run` (UI test run) | Run the scripted user session against a live Studio and the stub, produce screenshots and a pass/fail table from the user's task list | New chat, 5 turns, copy, edit, regenerate, rename, delete, stop, reload mid-run, draft survival; each as a Playwright step with screenshot; fails on any console error |
| `a11y-gate` | One command that runs axe (WCAG 2.2 tags), target-size and focus-obscured scripts, contrast over tokens, reflow at 320, forced-colours and reduced-motion emulation over the state matrix | 0 violations, every target ≥ 24 px, focused element always visible, no horizontal scroll |
| `perf-gate` | Measure FCP/LCP/CLS, bundle size, long tasks while streaming, 1,000-message open/scroll, soak heap | Numbers in section 5.2, written to a JSON file and diffed against the last run |
| `csp-and-headers-check` | Fetch every route, assert the header set and CSP, run the XSS and markdown-image corpus through the renderer | Headers in 5.4 present; 30 payloads inert; no remote image request ever issued |
| `design-token-audit` | Verify code uses tokens only (no raw hex, px outside the scale), both themes, contrast pairs | Grep and compute: zero off-scale values |
| `state-matrix-review` | Render every component in every state and compare to baseline screenshots | Missing state, layout shift, clipped text |
| `postmortem-replay` | Turn each row of a post-mortem usage table into a permanent regression test | Row count equals test count; no row without a test |
| `committee-review` (programme-level) | Independent reviewers (a11y, security, product-owner walk-through, performance) each read the diff and run their gate; a change is accepted only when all pass | Each reviewer's evidence file exists and is green |

---

## 10. Not verified, and risks

- **AI Elements and assistant-ui components were not installed or rendered** in this pass; their accessibility and compatibility with Vite + CSP are assumptions until S1. The prototype (section 2.2b) did run in Chromium, but with plain React components, not AI Elements or shadcn, on Vite 6.4.6 (not 8.4.1), Node 20.18, one machine, CPU throttling standing in for slower hardware. Its E variant is untuned, so it understates assistant-ui. Prototype folder deleted after the runs; the code is not kept, only the numbers.
- Frontier app scores (Claude, ChatGPT, Cursor, Kiro logged-in UI) **not measured**: two challenge pages and no credentials.
- Open WebUI and LibreChat stack claims rest on secondary summaries and the Open WebUI licence doc; I did not read their source.
- Scores in 2.2 are my judgement and weights are mine; the user may weigh "no build step" higher, which would favour option A.
- Solid 2.0.5 and several kits are days or weeks old; I did not read release notes for breaking changes.
- WCAG 2.2 numbers (24 px, 2.4.11) are from the W3C page and secondary summaries; Core Web Vitals thresholds from web.dev via secondary summaries. Everything else in section 5 is a target I set.
- Screen-reader behaviour (log region, one announcement per reply) is a recommendation from the ARIA pattern, **not tested** here.
- Content from web searches was paraphrased for compliance with licensing restrictions.
- Scratch artefacts (not in the repo): `C:\Users\awill\.kiro\crew\scratch\35a090a0\r4\m.js` (measure script) and `...\bt\` (bundle test).
