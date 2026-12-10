# C2 evidence (adversary), commit c5c07e0 (paths under anthologies/harness-engineering-series/studio/)

Source read via `git archive c5c07e0` into a temp folder. Live differs from c5c07e0 by 9 lines in server.js only (git diff --stat c5c07e0 HEAD d7a14be); not in the approval code.

Live GET readings (key never printed):
- 2026-12-09T04:29:12: /api/settings allowDirectEngine=False engine=opencode approvals={} alwaysAllow empty. /api/bots/tools run_command asks=true.
- 2026-12-09T04:29:33: /api/bots: 5 bots, none has permission-like fields. /api/approvals showed an empty entry (PowerShell 5 wraps `[]`; no real open approval).
- 2026-12-09T04:30:15: OpenCode :4400 /config permission: bash '*'=ask, 11 deny rules, edit '*'=ask, 0 'allow' rules in bash/edit/external_directory.

Code lines:
- server.js:296-309 execTool: deny list, policy `(s.approvals||{})[name] || t.approval`, key `bot:tool`, skip when alwaysAllow has key, ask() otherwise; 302 non-interactive returns rejected; 304 'always' saves the key.
- server.js:277-291 ask(): 600000 ms timeout and abort resolve 'reject'. 534-537 POST /api/approvals/<id>, 404 when not open.
- server.js:395 direct engine only if settings.allowDirectEngine. 512-514 PUT /api/settings saves any keys (needs Studio key, line 500).
- engines/opencode.js:102-108 permission.asked -> host.ask(id=OpenCode request id) -> reply decision to that request; 104 non-interactive rejects.
- scripts/opencode-config.js:39 bash '*':'ask'; opencode-serve.ps1 passes config in OPENCODE_CONFIG_CONTENT.
- server.js:81-90 floorMissing checks bash deny for secrets only (does not check bash '*' = ask).
- bots-api.js:13,157 FIELDS whitelist; no 'permission' anywhere in bots-api.js (grep = 0). Control grep `o.tools` = 4.
- public/app.js:358-364 card shows exact `args.command` for kind cmd, buttons Approve once / Always allow / Reject. Recorded evidence: approval_request name=bash arguments.command is the full command (evidence/ thread JSON, id per_257cc6a0...).

Not checked: the lab run of `echo committee-test` (would need a private OpenCode copy and the habanero key; not started). Reproduce code checks: `git show c5c07e0:anthologies/harness-engineering-series/studio/server.js | Select -Skip 295 -First 16`.
