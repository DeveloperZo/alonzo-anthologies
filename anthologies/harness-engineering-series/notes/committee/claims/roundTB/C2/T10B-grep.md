# T10B: every work-folder use at 3dbbab5 (C2)

The source was extracted with `git show 3dbbab5:<path>` into the scratch folder C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2T10\studio. I grepped server.js, bots-api.js, engines\*.js, tools\*.js and scripts\* for ocDir, rootDir(, botRoot(, safeBotRoot, safeStoredDir, root, cwd and directory=.

Each use, and what checks it:

- server.js:39-40. `safeDir = BOTSAPI.safeStoredDir(d, rootDir())` and `botRoot = BOTSAPI.safeBotRoot(bot, rootDir())`. These are the only places rootDir() is passed in as a folder, and each passes it as the default for safeBotRoot or safeStoredDir.
- server.js:172. The toolCtx root is botRoot(bot). It feeds read_file, list_dir and write_file (through tools\_safe.js) and run_command (cwd c.root, run_command.js:34). The MCP /mcp/<bot> tools/call path goes through runTool and then toolCtx. Tested: a refused bot gives isError:true.
- server.js:243. The system prompt shows botRoot(bot).
- server.js:295. The run_command deny check uses botRoot(bot).
- server.js:397. chat() calls rootProblem(bot, thread, rootDir()), which runs safeBotRoot and also safeStoredDir(thread.ocDir). runScheduled (line 450) goes through chat().
- server.js:596. /api/file uses botRoot(bot), then _safe.safe() with realpath.
- engines\opencode.js:15-16. The steer path does `cur = host.botRoot(bot); dir = thread.ocDir ? host.safeDir(thread.ocDir) : cur;` and refuses when dir !== cur.
- engines\opencode.js:24, 34, 36, 104, 108, 124. The turn path builds `dir = host.botRoot(bot)` once and uses it for session, event, permission reply and abort (`q`). ocDir is set to that real path.
- engines\direct.js has no root reference of its own. Its tools go through toolCtx.
- scripts\opencode-config.js and opencode-serve.ps1 set only the OpenCode floor permissions and the repo working directory. No bot folder is involved.
- rootDir() is used without a check in exactly two places, both display only. server.js:530 has `/api/health ... root: rootDir()`. That route is exempt from the key (server.js:499), so it shows the absolute default path without sign-in. Live GET at 2026-12-09T04:25:01-06:00 returned root=F:\Programming\alonzo-anthologies. server.js:745 is the startup console line.

Design note. safeBotRoot calls checkRoot with asDefault = true for the default folder. This lets the default CONTAIN Studio, the harness, memory or secrets (bots-api.js line 125). A bot's own folder is refused for that. Live, the default is the repo F:\Programming\alonzo-anthologies. It sits inside the base F:\Programming and contains Studio. So a bot with no folder of its own gets a wider folder than any bot is allowed to save. The claim's words "passes the safeBotRoot rules" still hold, because those rules are what is applied.

safeStoredDir turns on the same relaxation only when path.resolve(ocDir) equals path.resolve(defaultRoot). That is a string comparison, not a real-path one. I found no way to reach it from outside: a thread's ocDir is not settable through any route (PUT /api/threads/:id sets only model).
