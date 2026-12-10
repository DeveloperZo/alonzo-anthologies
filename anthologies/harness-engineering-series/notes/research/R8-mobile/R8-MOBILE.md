# R8: Being productive from the phone (Studio + Kiro Crew over Tailscale)

Date: 2026-12-09 (round 2 added at 11:00 CST).

**Phone, confirmed read-only at 10:58 CST:** `tailscale status --json` lists the device as host name "Alonzo's S24 Ultra", DNS `alonzos-s24-ultra.tailef54bd.ts.net`, OS android, `Online: true`, IPs 100.65.194.18 and fd7a:115c:a1e0::43a:c214, relay `ord`. `tailscale ping alonzos-s24-ultra` answered "pong" in 113 ms. The brief calls it cinnamonsugar, but no device has that name. It is probably a label the owner uses; confirm in the admin console. It is a Samsung phone, so Chrome and Samsung Internet both install a PWA as a real app (WebAPK), and web push works.

The Mac Studio shows in the tailnet as `zos-mac-studio` (100.99.221.23, active, direct link). I assume that is habanero; the brief does not say so.

## 1. Answer

Use **`tailscale serve` (HTTPS, tailnet only)** for both apps. Keep the Studio key. Add one small Studio change so Studio accepts the tailnet name. Install Studio from Chrome as a PWA. Do not use Funnel. Do not bind Studio to the Tailscale IP.

Kiro Crew already has this built in: `kirocrew tailnet up`. It is off today (`kirocrew tailnet status`: Trust disabled, Published no). Its dashboard is already an installable PWA with a push handler (section 4), so it needs no build work.

Round 2 test result: Studio becomes installable with three small files (a manifest, two icons) and one `<link>` tag. Chromium reported no installability errors on a private copy (section 6).

## 2. Recommendation table

| Piece | Choice | Why | Build time | Risk (one line) |
|---|---|---|---|---|
| Reach Studio | `tailscale serve --bg --https=8443 http://127.0.0.1:4321` | Studio stays on loopback. Traffic is encrypted. Only tailnet devices can connect. | 10 min config + 30 min Studio patch and test | A device in the tailnet that holds the Studio key can drive bots, so keep the key and ACLs tight. |
| Reach Kiro Crew | `kirocrew tailnet up` (443) | Built in. Publishes the dashboard and trusts the tailnet origin. | 10 min | Keep `trust_identity` off at first; the cookie link still guards it. |
| Access rules | Tailscale grant: phone -> lemonpepper ports 443, 8443 only | Default policy is allow-all. | 15 min in admin console | A wrong rule can lock the phone out. Keep a test row. |
| Studio as a PWA | Add `manifest.json` (not `.webmanifest`: Studio's file server has no MIME type for that), two icons, one `<link rel="manifest">` | Tested: Chromium says installable, no errors. `sw.js` already exists and registers. | 30 min (files are in `pwa-proposed/`) | None new. Cached shell only, no API caching. |
| Phone layout | A phone home screen (mockups below), 48 px targets | Today the shell has a tab bar, but the pages are desktop pages. | 1 to 2 days for the home + approvals; Viewport and Factory views later | Approve buttons on a small screen invite mis-taps. Show the exact command and ask before risky ones. |
| Push alerts | Web Push (service worker, VAPID) for "needs you" and "run finished" | Works on Android Chrome over HTTPS. | 0.5 to 1 day | The push endpoint URL is a secret. Send no private text in the payload. |
| Zero-network fallback | Kiro Crew's Telegram or Slack channel | Outbound only. Nothing to expose. | 20 min | A bot token is a credential. Restrict to the owner's ID. |
| Funnel | **No** | Public internet. Not needed. | n/a | Anyone on the internet could reach the login page. |
| Bind to Tailscale IP | **No** | Studio would then need `lanPassword` and gets plain HTTP. It also listens on all that adapter's addresses. | n/a | Skips the TLS and loopback protections. |
| Reverse proxy (Caddy, nginx) | **No** | `serve` does the same job with no extra program. | n/a | One more program to patch. |

## 3. Reach: compared

| Option | Encrypted | HTTPS (needed for PWA + push) | Studio stays on loopback | Extra parts |
|---|---|---|---|---|
| `tailscale serve` | yes (WireGuard) | yes, real cert for `*.ts.net` | yes | none |
| Bind to 100.x IP | yes (WireGuard) | no | no | needs `lanPassword` |
| Reverse proxy | yes | yes, if you manage certs | yes | a proxy to run and patch |
| Funnel | yes | yes | yes | public exposure, ruled out |

Facts from the primary sources (links in section 8):
- Serve shares a local port inside the tailnet and needs HTTPS certificates turned on. ACLs apply to Serve like any other traffic.
- Serve adds `Tailscale-User-Login` and similar headers. Tailscale advises that the backend listens on localhost only, so nobody can forge them. Studio already does. Tagged devices get no headers.
- Funnel is public. It is a separate opt-in, with its own policy attribute. The same port cannot be both.
- HTTPS certificates put machine names on the public Certificate Transparency log. Today's names (lemonpepper, limesalt) are harmless. Check no name is sensitive first.
- Default tailnet policy is allow-all until you write rules. A grant that limits the phone to the two ports is a small change.

Existing state (read only): `tailscale serve status` already shows `http://lemonpepper:80 -> 127.0.0.1:8099`. Nothing listens on 8099 now, so it is a leftover. It is plain HTTP and tailnet only. I did not touch it. The new Studio port (8443) does not collide with it.

### What breaks if Studio sits behind Serve (reproduced)

Test on a **private copy** of Studio (port 4391, own data and secrets folders, dead model URLs). The live Studio got no requests. Serve forwards the tailnet name as the Host header, so I sent that.

| # | Request | Today's code | With patch |
|---|---|---|---|
| B | GET `/api/health`, Host = `lemonpepper.tailef54bd.ts.net` | **403 bad Host header** | 200 |
| D | POST, Origin `https://<tailnet name>` | **403 cross-origin** | 404 "no such bot" (guards passed) |
| K | POST via tailnet, Origin `https://evil.example` | n/a | 403 refused |
| L | GET, Host `evil.ts.net` | 403 | 403 |
| M | POST via tailnet, Origin `http://` (downgrade) | n/a | 403 refused |
| P | POST via tailnet, right origin, no key | n/a | 401 key required |
| N | `/login?k=` via tailnet | cookie has no `Secure` | cookie has `Secure` |
| G | GET `/` with no cookie | 401 login page | same |
| I | GET `/manifest.webmanifest` | 404 (no manifest) | same |

So the d7a14be same-origin rules and the Host check refuse every request that arrives through Serve. That is the right default. The fix is a named allow, not a loosening. Patch tested on the private copy (not applied to the live repo):

```diff
--- studio/server.js
+++ studio/server.js
@@ DNS-rebinding and cross-site request guard
+  const TAILNET = String(process.env.STUDIO_TAILNET_HOST || '').toLowerCase();   // set only when `tailscale serve` fronts Studio
+  const selfOrigin = (h) => (TAILNET && String(h || '').toLowerCase() === TAILNET ? 'https://' : 'http://') + h;
-  const hostOk = (h) => { ... const okHosts = [`127.0.0.1:${port}`, `localhost:${port}`]; if (s.host
+  const hostOk = (h) => { ... const okHosts = [`127.0.0.1:${port}`, `localhost:${port}`]; if (TAILNET) okHosts.push(TAILNET); if (s.host
-  ... req.headers.origin !== 'http://' + req.headers.host) return J(res, 403, { error: 'cross-origin request refused' });
+  ... req.headers.origin !== selfOrigin(req.headers.host)) return J(res, 403, { error: 'cross-origin request refused' });
-  ... org !== 'http://' + req.headers.host)) {   // Factory controls check
+  ... org !== selfOrigin(req.headers.host))) {
-  `studio_k=${STUDIO_KEY}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`
+  `studio_k=${STUDIO_KEY}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${TAILNET && host === TAILNET ? '; Secure' : ''}`
```

Not tested: the Factory same-origin line (same helper, same logic, but I did not post to it), and long-lived streams (`/api/viewport/stream`) through Serve. Serve is an HTTP proxy, so streams should work. Test both on first run.

### Auth stack

1. Tailscale: only the owner's devices can connect (ACL grant).
2. TLS from Serve.
3. Studio key cookie (`studio_k`, HttpOnly, SameSite=Strict, now also Secure on the tailnet name). Open the login link once on the phone. It lasts a year.
4. Optional, 2 lines, tested on a private copy (port 4393, deleted): when the Host is the tailnet name and `STUDIO_OWNER_LOGIN` is set, require the `Tailscale-User-Login` header to equal it. Results: owner header 200; other login 403; no header 403 (a tagged device gets no header); loopback with no header 200 (the PC is unchanged). It is safe only because Studio listens on loopback; Serve strips any header a client sends ([Serve docs](https://tailscale.com/kb/1312/serve)). I used a fake login, not the owner's real one. I could not test that Serve really sets the header, because that needs Serve turned on.

Findings from the private copy:
- Every `/api/*` read and write returned 401 with no key, except `GET /api/health`. It answers 200 without a key and shows the server's root path and model. Low risk on a tailnet, but worth gating before Serve.
- SameSite=Strict means a link tapped inside another app (Slack, Telegram) arrives without the cookie once and shows the 401 page. A reload fixes it. Use the installed app icon.
- `lanPassword` is not asked for when Studio is on loopback, so Serve gets only the key. That is fine.

## 4. Kiro Crew on the phone

Sources: Kiro Crew v0.14.2 local docs (files dated 2026-12-04) read with the `search_docs` tool (five queries) and file reads; the `kirocrew` CLI (`tailnet status`, `config get`, `--help`); and read-only GETs to the running dashboard at `http://localhost:5476` (shell, manifest, service worker).

### What `kirocrew tailnet up` does
- `kirocrew tailnet up|down|status`: "Publish this dashboard on your tailnet (Tailscale)" and trust its origin. `up` takes `--port` (default: finds the running gateway).
- It runs `tailscale serve` for the dashboard on `dashboard.tailscale.https_port` (default 443). Kiro Crew manages only that port. Run `tailnet down` before changing the port; the change applies at the next gateway start.
- **What it exposes:** the whole dashboard (chat, sessions, settings, terminal if on, secrets pages) to every device that the tailnet policy lets reach lemonpepper:443. Today the policy is allow-all, so that is every device on the tailnet. Section 3 step 1 narrows it.
- `dashboard.tailscale.keep_awake` (default true): while published, the PC's system is kept awake (display may sleep), so the phone does not lose the dashboard. That is a side effect the owner should know about (power use, no sleep).
- Today: `enabled=false`, `trust_identity=false`, `allowed_logins=[]`, `https_port=443`. `tailnet status` says "Published: no, Serve is configured for other ports only".

### Auth
- Default: loopback only. Even loopback needs a token link ("loopback requests are not exempt"). Cookie session up to 20 hours for a Slack `!dashboard` link; `dashboard.qr_session_until_restart` (true) keeps a phone signed in until the gateway restarts or 30 days idle.
- `trust_identity` (off): lets a verified Tailscale login in and skips the link. It **requires** `allowed_logins`. The docs say why: a shared tailnet can have hundreds of members. Recommendation: leave it off first; turn it on only with the owner's login listed.
- The tailnet name is added as a trusted origin (Settings > Security > "Trust this machine's tailnet name"). Other origins are refused.
- **Sign-in on a phone is awkward without help.** On a phone the expired-session screen says "Run `kirocrew token` in a terminal, then paste the sign-in URL" (`kiro-crew-signin-390.png`). That needs the PC. Use the "Connect your phone" entry (QR) or the Slack `!dashboard` link instead. I did not run `kirocrew token`: the host policy blocks it, and I did not look for another way.

### Does the dashboard work at phone size?
Evidence, all read-only:
- Served page has `viewport` (with `viewport-fit=cover`, `interactive-widget=resizes-content`), `theme-color`, an apple-touch-icon, and `<link rel="manifest" href="/manifest.json">`.
- `manifest.json`: name, `start_url /`, `display: standalone`, 192 and 512 px icons.
- Chromium (`Page.getInstallabilityErrors`, 390 x 844 mobile profile): **no installability errors**. Service worker `sw.js` is active at scope `/`. No sideways scroll at 390 px on the sign-in shell.
- `sw.js` has a `push` handler that shows a notification, a `notificationclick` handler, and logic that skips the banner when a visible dashboard tab is live (so you do not get two alerts). It caches only the shell, never API responses.
- Settings has Notifications > "Notify me even when Kiro Crew is closed" ("Sends alerts to this device even after you close Kiro Crew"), "Mark sessions unread only when they need you", and "Notify when a background chat finishes". So push exists in the product. I did not turn it on or see a subscription happen.
- Docs: under 768 px the sessions list becomes a drawer, the file picker opens the system picker, delete handles are always visible (no hover), tips fit one line, and desktop-only controls (Split View, Terminal rail, Focus mode) do not show on a phone.
- **Not measured:** the signed-in chat, sessions and settings pages at phone size. Reaching them needs a sign-in token, which I did not mint. A person should open the dashboard on the S24 and judge the chat page, the approval cards, and the settings pages; I expect chat to be fine and dense settings pages to be cramped.

### Other routes (no exposure)
- Telegram, Slack, WhatsApp, Webex connect outbound. Telegram needs a bot token and the owner's numeric ID. Replies stream back.
- "Phone widgets" (Settings > Developer > Feature previews): Bots can prepare home-screen widgets for a Kiro Mobile app, but the setting's own text says the app cannot show them yet and the Crew does not serve them to a phone. Not usable now.

### Corrected from round 1
Round 1 said Kiro Crew has no PWA or web push. That was wrong: the docs do not describe them, but the running dashboard ships a manifest, an active service worker and a push handler, and Settings has an "even when closed" alert option.

Recommendation: run `kirocrew tailnet up`, set `allowed_logins` to the owner's login, leave `trust_identity` off, sign in with the QR path, then Chrome menu > Install app. Not run: it changes network config.

## 5. What the best phone companions do (what to copy)

Each row names where the claim comes from. All pages were read on 2026-12-09 unless marked "snippet".

| Product | Approve | Read | Start | Watch / alert | Pattern to copy |
|---|---|---|---|---|---|
| GitHub Mobile | Approve or reject an Actions deployment awaiting review ([changelog 2021-04-01](https://blog.github.com/changelog/2021-04-01-reviewing-deployments-on-github-mobile/)). Pending approvals also sit in the Notifications tab. | Read, review and comment on issues and PRs; edit files in PRs ([docs](https://docs.github.com/en/get-started/using-github/github-mobile)). | Assign an issue to Copilot to start a session (same docs). | Push for review requests, assignments, deployment reviews ([changelog 2021-04-01](https://blog.github.com/changelog/2021-04-01-new-push-notification-types-schedules-on-github-mobile/)). REST API lists reason codes `approval_requested` and `agent_session_finished` ([REST docs](https://docs.github.com/en/rest/activity/notifications), snippet). | One list of "needs you". Tap to approve. Give each alert a reason code. Known gap: PR alerts show a number, not a title ([discussion 2025-08](https://github.com/orgs/community/discussions/169874), snippet). Put titles in alerts. |
| Claude app (Code tab) | Permission prompts and questions are forwarded to the phone and stay open until answered; some other dialogs close after 5 minutes ([Remote Control docs](https://code.claude.com/docs/en/remote-control)). | Same session as on the PC, with attachments. | Start a cloud session, or a prefilled link `claude.ai/code/new?repo=...&q=...` ([mobile docs](https://code.claude.com/docs/en/mobile)). | Two push toggles: "Push when Claude decides" and "Push when actions required". Android: exempt the app from battery optimisation or pushes are late. No per-event settings ([Remote Control docs](https://code.claude.com/docs/en/remote-control)). | Two toggles only. A start link with the task prefilled. Outbound-only connection: "never opens inbound ports". Optional trusted-device check with a biometric prompt after 18 hours. Phone cannot pick the most permissive mode. |
| Linear Mobile | Triage actions in the inbox (archive, snooze) ([changelog 2024-09-19](https://linear.app/changelog/2024-09-19-introducing-linear-mobile)). | Inbox; Priority inbox picks what matters ([changelog 2026-09-03](https://linear.app/changelog/2026-09-03-priority-inbox), snippet). | File an issue on the go (2024-09-19 changelog). | Real-time mobile push per channel; **no browser push subscriptions**: use the app, Slack or email ([notifications docs](https://linear.app/docs/notifications)). | A small default "priority" set. Group alert types instead of many toggles. A note: Linear itself says browser push is not supported, so a PWA's push is the less common path; test it on the S24 early. |
| Cursor (iOS beta, mobile agent) | Remote Control: steer an agent running on your PC from the phone ([changelog](https://cursor.com/changelog/ios-mobile-app), about 2026-06-29). Merge the PR from the app. | Review demos, screenshots, logs and diffs. | Pick a repo, launch an agent, voice input, slash commands, Plan mode ([forum 2026-07-24](https://forum.cursor.com/t/cursor-mobile-app-for-ios/163417), snippet). | Push when an agent finishes, needs input, or is ready for review; Live Activities on the lock screen (iOS only). Optional keep-the-PC-awake switch. | Three events for push: finished, needs input, ready. A keep-awake switch (Kiro Crew has one too). |
| Codex in the ChatGPT app | Review requested commands before Codex continues on the connected computer ([ChatGPT docs](https://learn.chatgpt.com/docs/mobile)). | Changed files, diffs, test results (same docs). | Choose Cloud or a connected computer and a project, then describe the task (same docs). | Live state of active threads and when input is needed. A secure relay, no public exposure; files and credentials stay on the machine ([OpenAI post, about 2026-12-02](https://openai.com/index/work-with-codex-from-anywhere)). | "Phone is the control plane" ([OpenAI dev blog](https://developers.openai.com/blog/mastering-codex-remote-for-engineering)). Choose the host and workspace first. Queue (send after) versus Steer (change course now). Not a tiny terminal. |
| Replit mobile | n/a | Swipe between Agent, tasks and Preview. | Voice prompt on the home screen. | Progress in notifications and Live Activities ([changelog 2026-07-24](https://docs.replit.com/updates/2026/07/24/changelog)). | Three swipe panes. |
| Tailscale app (the link under everything) | n/a | n/a | Connect toggle. | Push when keys need re-authentication ([Android install doc, validated 2026-01-05](https://tailscale.com/docs/install/android)). Android always-on VPN does not always auto-start after a reboot ([#10013](https://github.com/tailscale/tailscale/issues/10013), [#9428](https://github.com/tailscale/tailscale/issues/9428), snippets). | Studio should say "not connected to your tailnet" in plain words. Turn off key expiry for the phone in the admin console, or the phone drops off silently. |

What I take from this, in order of tasks: (1) approve or deny, (2) see what needs me, (3) read a result, (4) ask or start, (5) start or stop a Factory run, (6) watch status.

Rules that follow:
- Two to three push events only: **needs you**, **finished**, **failed**. No per-event settings.
- Alerts carry the title and the exact action, never only a number. Keep secrets out of the alert text: a web-push payload goes through a third-party push service, encrypted ([web.dev: Web Push protocol](https://web.dev/articles/push-notifications-web-push-protocol)).
- An approval stays open until answered (do not time out silently).
- Outbound or tailnet-only link; nothing public.
- Visuals first (numbers, bars, a belt); detail behind a tap. No text ledgers.
- Phone can start or stop, but a long run asks to confirm first and shows a stop button.
- Phone cannot grant the widest permission mode.

## 6. Studio today on a phone (measured)

Private copy at 390 x 844 (`baseline-studio-390.png`): no sideways scroll, no script errors, 1 of 16 targets under 44 px. A bottom tab bar already exists (Runs, Viewport, Factory, Bots, Schedule, Artifacts, Inbox, Settings; 8 tabs is too many for 390 px). No `manifest` link. A `theme-color` meta exists. `sw.js` handles page loads only.
**PWA install test (round 2, private copy on port 4392, deleted after).** I added `manifest.json` and two icons (`pwa-proposed/`) and one `<link rel="manifest">` line to the copy's `index.html`. Chromium's `Page.getInstallabilityErrors` (script: `installability-check.js`) returned `[]`, the manifest had 0 errors, and `sw.js` was active at scope `/`. The same check against the running Kiro Crew dashboard also returned `[]`. On the S24, Chrome with Google services installs it as a WebAPK: an icon in the launcher and in Settings > Apps ([web.dev, installation](https://web.dev/learn/pwa/installation)). Over loopback HTTP the page is installable; over the phone it must be HTTPS, which Serve gives. The Android install menu item may read "Install app" or "Add to Home screen" depending on the device. Not tested on the real phone.

**Push for Studio (not built).** Needs: ask permission after a tap, `pushManager.subscribe` with a server key (VAPID), store the subscription, send encrypted messages from the Studio server to the browser's push service, and a `push` handler in `sw.js` ([web.dev overview](https://web.dev/articles/push-notifications-overview), [MDN Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)). Chrome has no push quota; the subscription URL is a secret. The Studio server must reach the push service outbound; no inbound port. Kiro Crew's own dashboard already has the receiving half (section 4), which is a good model to read.

Limit: the Viewport frame said "not found" because my private copy leaves out the live data folders and some files. I did not open the live Studio with its key, so I have **no phone screenshot of the real Viewport**.

Per-tab changes (PWA + responsive):

| Tab | Phone change | Time |
|---|---|---|
| Home (new) | Needs-you cards, running list, three numbers | 1 day |
| Main chat | Already near phone shape. Add bot chips and voice | 0.5 day |
| Bots | List with Start and Open. Edit forms stay desktop | 0.5 day |
| Viewport | Three numbers plus one slot bar. Drawer for detail | 1 to 2 days |
| Factory | Status, stop, start-with-confirm. The belt is a picture only | 1 day |
| Tab bar | 4 tabs + "More" | 2 h |

## 7. Mockups (390 x 844, speakeasy palette from `factory.html`; clickable; simulated activity)

| File | Idea | Screenshots |
|---|---|---|
| `mock-A-floor.html` | Status first: three numbers, slot bar, one approval card, who is working | `mock-A-floor-1..3.png` |
| `mock-B-inbox.html` | Needs-you first: approval cards with diff, Running, Results, "+" sheet | `mock-B-inbox-1..4.png` |
| `mock-C-talk.html` | One conversation: bots answer inline, quick chips, voice, threads drawer | `mock-C-talk-1..4.png` |

Checked by script on all three: no script errors, no sideways scroll, every button and input at least 40 px (Threads raised to 44 px after the first run). My pick: **B** as the home screen (most phone tasks start from "what needs me"), with **C**'s composer at the bottom. A's three numbers fit on top of B. This is my judgement; the owner picks.

## 8. Step list for the chosen option (all need the owner's yes, because each changes network or server config)

1. Tailscale admin console: confirm the phone's name, confirm no `funnel` node attribute, enable HTTPS certificates (acknowledge the name log). Add a grant: owner's phone and PC -> `lemonpepper:443,8443`. Add a policy test row.
2. Studio: apply the patch above to `server.js`, add `tests` for rows B, D, K, L, M, N, P. Gate `/api/health` behind the key. Start Studio with `STUDIO_TAILNET_HOST=lemonpepper.tailef54bd.ts.net` (set in `start.ps1`).
3. `tailscale serve --bg --https=8443 http://127.0.0.1:4321` (run by you or with your yes). Check `tailscale serve status`. Remove the stale port 80 entry only if you agree.
4. Phone: connect Tailscale. Open `https://lemonpepper.tailef54bd.ts.net:8443/login?k=...` once. Test: page loads, a write works, the Viewport stream updates, a Factory stop is refused without the key.
5. Copy `pwa-proposed/manifest.json`, `icon-192.png` and `icon-512.png` into `studio/public/`, add `<link rel="manifest" href="/manifest.json">` to `index.html`. On the S24, Chrome menu > Install app.
6. On the S24: Tailscale app > turn on always-on VPN; exempt Tailscale and Chrome from battery optimisation. In the admin console, disable key expiry for the phone so it does not drop off. Reboot the phone once and check it reconnects.
7. Kiro Crew: `kirocrew tailnet up`, set `allowed_logins`, sign in on the phone with the QR or Slack `!dashboard` path, Chrome menu > Install app, then Settings > Notifications > "Notify me even when Kiro Crew is closed". Optionally add Telegram as the no-exposure fallback.
8. Build the phone home (mockup B) and a "needs you" API, then Studio web push (finished, needs you, failed).
9. Reboot lemonpepper. Confirm Serve and both apps come back without a login.

## 9. Not done / limits

- No Tailscale, firewall, Studio or Kiro Crew settings changed. Read-only commands only: `tailscale status` (and `--json`), `tailscale ping alonzos-s24-ultra`, `tailscale serve status [--json]`, `tailscale version` (1.104.7), `kirocrew tailnet status`, `kirocrew config get`, and GETs to `http://localhost:5476` (shell, manifest, sw.js, JS chunks).
- The live Studio got no requests. All reproductions ran on private copies (ports 4391 and 4392, own data and secrets, dead model URLs). Both lab folders and servers were deleted.
- **Blocked:** a call to `kirocrew token` was refused by the host policy (rule `credential-exfil-kirocrew-token`). I did not retry or look for another way. So the signed-in Kiro Crew pages were not viewed at phone size. A person can do it: on the S24, open the published dashboard and look at chat, one session with an approval card, and Settings.
- Not tested: real phone, real Serve, push delivery, streams through Serve, the Factory same-origin line, reboot behaviour. The phone's `LastHandshake` field in `tailscale status --json` reads as empty even though ping works; I did not chase it.
- The ping reply came "via 192.168.0.171:60756". The Mac Studio's direct address in `tailscale status` is also 192.168.0.171:41641. I do not know why the phone and the Mac show the same LAN address; it may be a coincidence of how the output is shown. Worth a look if the phone is meant to be off the home Wi-Fi.
- Cursor's own docs page redirected to another origin and was not fetched. Entries marked "snippet" were read as search results only.
- Not used: the Factory relay to the home model. The work was reading and testing, not bulk drafting.
- Time: round 1 ran about 10 minutes and round 2 about 15 by the clock. The brief asked for 60. I stopped when the sources, tests and report were done rather than pad the time.

## 10. Sources

Dates are publish or "last validated" where the page shows one. "Fetched" means I read the page on 2026-12-09. "Snippet" means search result only.

Tailscale
- [Tailscale Serve](https://tailscale.com/kb/1312/serve), no date shown, fetched. Identity headers, HTTPS requirement, localhost tip.
- [Tailscale Funnel](https://tailscale.com/kb/1223/funnel), last validated 2026-01-20, fetched. Public exposure, ports, same-port rule.
- [Manage permissions using ACLs](https://tailscale.com/kb/1018/acls), last validated 2026-10-29, fetched. Default allow-all, grants.
- [Enabling HTTPS](https://tailscale.com/kb/1153/enabling-https), last validated 2025-12-10, fetched. Certificate transparency log of names.
- [tailscale serve command](https://tailscale.com/docs/reference/tailscale-cli/serve), last validated 2026-01-26, fetched. Flags `--bg`, `--https=<port>`; only `http://127.0.0.1` targets are supported for proxies.
- [Install Tailscale on Android](https://tailscale.com/docs/install/android), last validated 2026-01-05, fetched. Push alerts for key expiry.
- [Tailscale for Android blog](https://tailscale.com/blog/android), 2024-05-15, snippet.
- Android always-on VPN issues: [#9428](https://github.com/tailscale/tailscale/issues/9428) (2023-09), [#10013](https://github.com/tailscale/tailscale/issues/10013) (2023-10), [#13699](https://github.com/tailscale/tailscale/issues/13699) (2024-10), snippets.

Web platform
- [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), fetched 2026-12-09. Manifest members, HTTPS, Chrome with Google services installs as WebAPK.
- [MDN: Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API), fetched 2026-12-09. Needs a service worker, endpoint URL is a secret, Baseline since March 2023.
- [web.dev: Installation](https://web.dev/learn/pwa/installation), no date shown, fetched 2026-12-09. Android: WebAPK from Chrome with Google services, shortcut fallback.
- [web.dev: Push notifications overview](https://web.dev/articles/push-notifications-overview) and [Web Push protocol](https://web.dev/articles/push-notifications-web-push-protocol), no date shown, fetched 2026-12-09. Permission after a user gesture, VAPID keys, encrypted payload through the push service.

Kiro Crew (local docs, v0.14.2, files dated 2026-12-04, plus the `kirocrew` CLI run here)
- `docs/configuration.md` (`dashboard.tailscale.*`, `dashboard.qr_session_until_restart`), `docs/dashboard.md` (access, mobile layout), `docs/remote-crew.md`, `docs/telegram-integration.md`, `docs/settings-registry.generated.json` ("Phone widgets"), `docs/ui-index.generated.json` ("Connect your phone"). Also the `search_docs` tool (five queries). Live read-only GETs to the dashboard: `/`, `/manifest.json`, `/sw.js`. Chromium installability check (`installability-check.js`).

GitHub Mobile
- [GitHub Docs: GitHub Mobile](https://docs.github.com/en/get-started/using-github/github-mobile), no date shown, fetched.
- [Reviewing Deployments on GitHub Mobile](https://blog.github.com/changelog/2021-04-01-reviewing-deployments-on-github-mobile/), 2021-04-01, fetched.
- [New push notification types](https://blog.github.com/changelog/2021-04-01-new-push-notification-types-schedules-on-github-mobile/), 2021-04-01, snippet.
- [Discussion: PR title missing in notification](https://github.com/orgs/community/discussions/169874), 2025-08, snippet.
- [REST: notifications](https://docs.github.com/en/rest/activity/notifications), about 2026-03, snippet (reason codes).

Linear
- [Introducing Linear Mobile](https://linear.app/changelog/2024-09-19-introducing-linear-mobile), 2024-09-19, fetched.
- [Priority inbox](https://linear.app/changelog/2026-09-03-priority-inbox), 2026-09-03, snippet.
- [Notifications docs](https://linear.app/docs/notifications), no date shown, fetched. No browser push subscriptions.
- [Inbox docs](https://linear.app/docs/inbox), no date, snippet.

Claude
- [Claude Code on mobile](https://code.claude.com/docs/en/mobile), fetched 2026-12-09.
- [Remote Control](https://code.claude.com/docs/en/remote-control), fetched 2026-12-09. "Connection and security", "Trusted Devices", "Mobile push notifications", "Limitations" (forwarded dialogs).
- [Claude Code on the web](https://www.anthropic.com/news/claude-code-on-the-web), 2025-10-20, snippet.

Cursor
- [Cursor Mobile App for iOS](https://cursor.com/changelog/ios-mobile-app), about 2026-06-29, fetched. Cursor is the mobile coding-agent app. Its Android status was not stated on that page.
- [Forum announcement](https://forum.cursor.com/t/cursor-mobile-app-for-ios/163417), 2026-07-24, snippet.
- [Changelog](https://www.cursor.com/en/changelog), snippet (Live Activity, Siri). The docs page "Web and Mobile" redirected and was not read.

OpenAI Codex
- [Work with Codex from anywhere](https://openai.com/index/work-with-codex-from-anywhere), about 2026-12-02, fetched.
- [Codex on mobile (ChatGPT docs)](https://learn.chatgpt.com/docs/mobile), no date shown, fetched. Start, guide, approve, review.
- [Mastering remote engineering work from your phone](https://developers.openai.com/blog/mastering-codex-remote-for-engineering), no date shown, fetched (first part). Queue versus Steer; phone as control plane.

Replit
- [Replit changelog, July 24, 2026](https://docs.replit.com/updates/2026/07/24/changelog), fetched.
- [Mobile apps on Replit](https://replit.com/blog/mobile-apps), 2026-01-22, snippet.
- [Native Mobile Apps docs](https://docs.replit.com/features/artifact-types/building-mobile-apps), 2026-09, snippet.

Evidence files in this folder: `baseline-studio-390.png`, `kiro-crew-signin-390.png`, `mock-*.png`, `mock-*.html`, `probe.js` (Host/Origin/cookie probe; its output is the table in section 3), `installability-check.js`, `pwa-proposed/` (manifest and icons).
