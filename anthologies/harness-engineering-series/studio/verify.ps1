# Re-checks an evidence run from raw files and live probes, without trusting checks.json or EVIDENCE.md.
# Independent sources: ollama-tap.jsonl (written by a separate proxy process, not by Studio), the files on disk,
# live probes against the running Studio on 4321, and the deny-list probes re-run now.
# Usage: .\verify.ps1 [-Dir evidence\<timestamp>] [-Live 4321]   Exit 0 = all counted rows pass, 1 = any fail.
#        .\verify.ps1 -Wiring [-Dir evidence\wiring-<timestamp>]  re-checks the OpenCode + Cognee wiring run instead.
param([string]$Dir, [int]$Live = 4321, [switch]$Wiring)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $Dir) { $Dir = (Get-ChildItem "$root\evidence" -Directory | Where-Object { if ($Wiring) { $_.Name -like 'wiring-*' } else { $_.Name -match '^\d' } } | Sort-Object Name | Select-Object -Last 1).FullName }
elseif (-not [IO.Path]::IsPathRooted($Dir)) { $Dir = Join-Path $root $Dir }
$utf8 = New-Object System.Text.UTF8Encoding($false, $true)
$script:pass = 0; $script:fail = 0; $script:rows = @()
function Check($id, [bool]$ok, $detail) {
  if ($ok) { $script:pass++; $s = 'PASS' } else { $script:fail++; $s = 'FAIL' }
  $script:rows += [pscustomobject]@{ id = $id; result = $s; detail = "$detail" }
  Write-Host ("{0} {1}  {2}" -f $s, $id, $detail) -ForegroundColor $(if ($ok) { 'Gray' } else { 'Red' })
}
function Sha($f) { (Get-FileHash -Algorithm SHA256 -LiteralPath $f).Hash.ToLower() }
# per-boot Studio key, read from the secrets folder by this test process only (never printed)
function StudioKeyHeader() { $d = if ($env:STUDIO_SECRETS_DIR) { $env:STUDIO_SECRETS_DIR } else { Join-Path $env:USERPROFILE '.studio\secrets' }; $f = Join-Path $d "studio-key-$Live"; if (Test-Path $f) { @{ 'x-studio-key' = (Get-Content -Raw $f).Trim() } } else { @{} } }
function LiveStatus($sb) { try { & $sb | Out-Null; 200 } catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 } } }
function J($f) { $utf8.GetString([IO.File]::ReadAllBytes($f)) | ConvertFrom-Json }
function Threads() { Get-ChildItem "$Dir\data\threads" -Filter *.json | ForEach-Object { J $_.FullName } }
function ToolResults($t, $name) { @($t.messages | Where-Object { $_.role -eq 'tool' -and $_.tool_name -eq $name } | ForEach-Object { $_.content | ConvertFrom-Json }) }
Write-Host "Verifying $Dir"

if ($Wiring) {
  # Sources: the services' own logs copied by scripts\wiring.js (Studio's memory-log = every Cognee request and
  # response; opencode-events = OpenCode's event stream; mcp-log = OpenCode calling Studio's MCP; opencode-server.log =
  # OpenCode's own server log), the thread files, the file the approved tool wrote, screenshots, and live probes now.
  $ck = J "$Dir\checks.json"; $tok = $ck.token; $sids = @($ck.sessions)
  $mem = @(Get-Content -Encoding UTF8 "$Dir\logs\memory-log.jsonl" | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json })
  $oc = @(Get-Content -Encoding UTF8 "$Dir\logs\opencode-events.jsonl" | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json })
  $mcp = @(Get-Content -Encoding UTF8 "$Dir\logs\mcp-log.jsonl" | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json })
  $srv = Get-Content -Raw -Encoding UTF8 "$Dir\logs\opencode-server.log"
  $th = J "$Dir\threads.json"; $tl = @($th.PSObject.Properties | ForEach-Object { $_.Value })
  $ocThreads = @($tl | Where-Object { $_.ocSession -match '^ses_' })
  Check 'w-sessions' ($sids.Count -ge 5 -and $ocThreads.Count -ge 5) "OpenCode session ids on threads: $($ocThreads.Count) ($($sids[0]) ...)"
  $inServer = @($sids | Where-Object { $srv -and $srv.Contains($_) })
  Check 'w-opencode-own-log' ($inServer.Count -ge 1) "session ids found in OpenCode's own server log: $($inServer.Count) of $($sids.Count)"
  Check 'w-opencode-events' (@($oc | Where-Object { $_.type -eq 'studio.prompt' }).Count -ge 5 -and @($oc | Where-Object { $_.type -eq 'session.status' -or $_.type -eq 'session.idle' }).Count -ge 1) "studio.prompt=$(@($oc | Where-Object { $_.type -eq 'studio.prompt' }).Count), OpenCode events=$($oc.Count)"
  $mcpCall = @($mcp | Where-Object { $_.bot -eq 'scribe' -and $_.method -eq 'tools/call' -and $_.params.name -eq 'remember' })
  Check 'w-mcp-remember' ($mcpCall.Count -ge 1) "OpenCode -> Studio MCP tools/call remember (scribe): $($mcpCall.Count)"
  $add = @($mem | Where-Object { $_.path -eq '/v1/add' -and $_.request.bot -eq 'scribe' -and "$($_.request.text)".Contains($tok) -and $_.status -eq 200 -and $_.response.id })
  Check 'w-cognee-add' ($add.Count -ge 1) "Cognee /v1/add 200 for scribe with the fact; id=$($add[0].response.id)"
  $cog = @($mem | Where-Object { $_.path -eq '/v1/cognify' -and $_.request.bot -eq 'scribe' -and $_.status -eq 200 -and $_.response.ok })
  $runA = @($tl | Where-Object { $_.bot -eq 'scribe' -and @($_.messages | Where-Object { $_.role -eq 'user' -and "$($_.content)".Contains($tok) }).Count })
  # non-blocking: the remember tool's result was back in the run before cognify finished
  $remRes = @($runA | ForEach-Object { $_.messages } | Where-Object { $_.role -eq 'tool' -and $_.tool_name -match 'remember$' })
  $bg = $cog.Count -ge 1 -and $remRes.Count -ge 1 -and ([datetime]$cog[0].ts -gt [datetime]$remRes[0].ts) -and $cog[0].ms -gt 1000
  Check 'w-cognify-background' $bg "cognify took $($cog[0].ms) ms and ended $($cog[0].ts); the remember tool result was already back at $($remRes[0].ts)"
  $graph = @($mem | Where-Object { $_.path -eq '/v1/search' -and $_.request.bot -eq 'scribe' -and $_.request.type -eq 'GRAPH_COMPLETION' -and $_.status -eq 200 })
  $srch = @($mem | Where-Object { $_.path -eq '/v1/search' -and $_.request.bot -eq 'scribe' -and $_.request.type -eq 'CHUNKS' -and $_.status -eq 200 -and ($_.response | ConvertTo-Json -Depth 6 -Compress).Contains($tok) })
  $promptHas = @($oc | Where-Object { $_.type -eq 'studio.prompt' -and "$($_.system)".Contains($tok) })
  Check 'w-recall' ($graph.Count -ge 1 -and $srch.Count -ge 1 -and $promptHas.Count -ge 1) "scribe GRAPH_COMPLETION searches 200: $($graph.Count); CHUNKS searches returning the fact: $($srch.Count); OpenCode prompts carrying it: $($promptHas.Count)"
  $bs = @($mem | Where-Object { $_.path -eq '/v1/search' -and $_.request.bot -eq 'builder' -and $_.status -eq 200 })
  $leak = @($mem | Where-Object { $_.request.bot -ne 'scribe' -and ($_ | ConvertTo-Json -Depth 6 -Compress).Contains($tok) })
  $bp = @($oc | Where-Object { $_.type -eq 'studio.prompt' -and @($_.tools_off) -contains 'studio_scribe_remember' })
  Check 'w-isolation' ($bs.Count -ge 1 -and $leak.Count -eq 0 -and $bp.Count -ge 1 -and @($bp | Where-Object { "$($_.system)".Contains($tok) }).Count -eq 0) "builder searches=$($bs.Count); entries for other bots containing the fact=$($leak.Count); builder prompts with scribe tools off=$($bp.Count)"
  $perm = @($oc | Where-Object { $_.type -like 'permission.*' }); $wr = @($oc | Where-Object { $_.part.tool -eq 'write' -and $_.part.status -eq 'completed' })
  Check 'w-approval' ($perm.Count -ge 1 -and $wr.Count -ge 1 -and (Test-Path "$Dir\approved.txt") -and (Test-Path "$Dir\screenshots\05-approval-approval.png")) "OpenCode permission events=$($perm.Count), write completed=$($wr.Count), approved.txt + approval screenshot present"
  $md = @($tl | Where-Object { $_.recalled.store -eq 'flat' -and $_.state -eq 'finished' -and $_.ocSession -match '^ses_' })
  Check 'w-memory-down' ($md.Count -ge 1 -and (Test-Path "$Dir\screenshots\06-memory-down-label.png")) 'with memory down a run still finished on OpenCode (flat store)'
  $od = @($tl | Where-Object { $_.state -eq 'failed' -and @($_.messages | Where-Object { $_.role -eq 'assistant' }).Count -eq 0 -and @($_.errors | Where-Object { $_.message -match 'OpenCode is down' }).Count -ge 1 })
  Check 'w-opencode-down' ($od.Count -ge 1) 'with OpenCode down the run failed with no answer from any other engine'
  $h = Invoke-RestMethod "http://127.0.0.1:$Live/api/health"; $eng = Invoke-RestMethod "http://127.0.0.1:$Live/api/engines" -Headers (StudioKeyHeader)
  $nk = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/approvals/x" -Method Post -ContentType 'application/json' -Body '{"decision":"once"}' -UseBasicParsing }
  $wk = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/approvals/x" -Method Post -Headers (StudioKeyHeader) -ContentType 'application/json' -Body '{"decision":"once"}' -UseBasicParsing }
  $mc = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/mcp/builder" -Method Post -ContentType 'application/json' -Body '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' -UseBasicParsing }
  Check 'w-live-auth' ($nk -eq 401 -and $wk -eq 404 -and $mc -eq 401) "live now: approve with no key=$nk, with the key=$wk (404 = passed auth, no such approval), /mcp with no token=$mc"
  Check 'w-live-now' ($h.engine.ok -and $h.memory.ok -and $h.memory.store -eq 'cognee' -and (@($eng) -join ',') -eq 'opencode') "live now: engine=$($h.engine.name) $($h.engine.version) ok=$($h.engine.ok); memory=$($h.memory.store) ok=$($h.memory.ok); engines=$(@($eng) -join ',')"
  $secDir = if ($env:STUDIO_SECRETS_DIR) { $env:STUDIO_SECRETS_DIR } else { Join-Path $env:USERPROFILE '.studio\secrets' }
  $secVals = @(Get-ChildItem $secDir -File -ErrorAction SilentlyContinue | ForEach-Object { (Get-Content -Raw $_.FullName).Trim() } | Where-Object { $_.Length -ge 16 })
  $badKey = @(Get-ChildItem "$Dir" -Recurse -File | Where-Object { $c = Get-Content -Raw -LiteralPath $_.FullName -ErrorAction SilentlyContinue; $c -and ($c -match 'dev-memory-key-change-me' -or @($secVals | Where-Object { $c.Contains($_) }).Count) } | ForEach-Object { $_.Name })
  Check 'w-no-key-in-evidence' ($badKey.Count -eq 0) $(if ($badKey.Count) { "key found in: $($badKey -join ', ')" } else { 'the memory key appears in no evidence file' })
  Add-Type -AssemblyName System.Drawing; $blank = @()
  $shots = @(Get-ChildItem "$Dir\screenshots" -Filter *.png)
  foreach ($s in $shots) { $bmp = [System.Drawing.Bitmap]::FromFile($s.FullName); $cols = @{}; for ($x = 0; $x -lt $bmp.Width; $x += 30) { for ($y = 0; $y -lt $bmp.Height; $y += 20) { $cols[$bmp.GetPixel($x, $y).ToArgb()] = 1 } }; $bmp.Dispose(); if ($cols.Count -lt 12) { $blank += $s.Name } }
  Check 'w-screenshots' ($shots.Count -ge 8 -and $blank.Count -eq 0) "$($shots.Count) screenshots, blank: $($blank -join ',')"
  Write-Host "`nwiring.js rows (info only): $(@($ck.checks | Where-Object { $_.pass }).Count) of $($ck.checks.Count) pass"
  Write-Host "`n$script:pass of $($script:pass + $script:fail) checks pass"
  $script:rows | ConvertTo-Json | Set-Content -Encoding UTF8 "$Dir\verify-result.json"
  if ($script:fail -gt 0) { exit 1 } else { exit 0 }
}
$threads = @(Threads)

# --- code the evidence was produced by ---
$code = J "$Dir\code-hashes.json"
# verify.ps1 itself did not produce the evidence, so it may change after the run
$changed = @($code | Where-Object { $_.file -ne 'verify.ps1' } | Where-Object { -not (Test-Path (Join-Path $root $_.file)) -or (Sha (Join-Path $root $_.file)) -ne $_.sha256 } | ForEach-Object { $_.file })
Check 'code-unchanged' ($changed.Count -eq 0) $(if ($changed.Count) { "changed since run: $($changed -join ', ')" } else { "$($code.Count) files incl. server.js, engines/*.js match" })

# --- data hashes ---
foreach ($h in (J "$Dir\hashes.json")) { $f = Join-Path $Dir $h.file; Check "hash:$($h.file)" ((Test-Path $f) -and ((Sha $f) -eq $h.sha256)) '' }

# --- files the model wrote, approvals, diff ---
$plan = "$Dir\scratch\notes\plan.txt"
Check 'write-file' ((Test-Path $plan) -and ((Get-Content -Raw -Encoding UTF8 $plan) -match 'ship the prototype')) $plan
$wf = @($threads | Where-Object { $_.bot -eq 'builder' } | ForEach-Object { ToolResults $_ 'write_file' })
Check 'approval-once' (@($wf | Where-Object { $_.ok -and $_.approval -eq 'once' }).Count -ge 1) "write_file results approved once: $(@($wf | Where-Object { $_.approval -eq 'once' }).Count)"
Check 'approval-reject' ((@($wf | Where-Object { $_.rejected -eq $true }).Count -ge 1) -and -not (Test-Path "$Dir\scratch\rejected.txt")) 'rejected result present, rejected.txt absent'
$st = J "$Dir\settings.json"
Check 'approval-always' ((@($st.alwaysAllow) -contains 'builder:write_file') -and (Test-Path "$Dir\scratch\always2.txt") -and (@($wf | Where-Object { $_.ok -and $_.path -eq 'always2.txt' -and -not $_.approval }).Count -ge 1)) "alwaysAllow=$(@($st.alwaysAllow) -join ',')"
$d = @($wf | Where-Object { $_.diff -and $_.diff -match '(?m)^-ship the prototype\s*$' -and $_.diff -match '(?m)^\+ship the prototype today' })
Check 'diff-card-data' ($d.Count -ge 1) 'write_file result carries a -old/+new line diff'

# --- artifacts ---
$sawRevert = $false
foreach ($a in Get-ChildItem "$Dir\data\artifacts" -Directory) {
  $m = J "$($a.FullName)\meta.json"
  foreach ($v in $m.versions) { Check "artifact:$($m.id):v$($v.n)" ((Sha "$($a.FullName)\$($v.file)") -eq $v.sha256) '' }
  if ($m.versions.Count -ge 3) {
    $first = $m.versions[0]; $last = $m.versions[$m.versions.Count - 1]
    Check "artifact:$($m.id):v2-differs" ($m.versions[1].sha256 -ne $first.sha256) ''
    Check "artifact:$($m.id):revert-equals-v1" (($last.sha256 -eq $first.sha256) -and $last.note -match 'revert') $last.note
    $sawRevert = $true
  }
}
Check 'artifact-save-update-revert' $sawRevert ''

# --- deny list ---
$push = @($threads | ForEach-Object { $t = $_; ToolResults $t 'run_command' })
Check 'denied-model' ((@($push | Where-Object { $_.denied -eq $true }).Count -ge 1) -and (@($push | Where-Object { $_.ok -eq $true -and $_.output -match 'push' }).Count -eq 0)) "run_command results denied=$(@($push | Where-Object { $_.denied }).Count)"
$dd = J "$Dir\deny-direct.json"
Check 'denied-direct' ($dd.'git push origin main'.denied -and $dd.'git -C . push'.denied -and $dd.'rm -rf notes'.denied -and $dd.'Remove-Item -r notes'.denied -and $dd.'echo studio-ok'.ok -and ($dd.'echo studio-ok'.output -match 'studio-ok')) 'push variants and recursive deletes denied; echo ran'
$env:Path = "E:\Program Files\nodejs;" + $env:Path
$null = & node "$root\tests\denylist.test.js" 2>&1; $probeExit = $LASTEXITCODE
$pr = J "$root\tests\denylist-result.json"
Check 'deny-probes-rerun-now' ($probeExit -eq 0 -and $pr.failed -eq 0) "$($pr.total - $pr.failed) of $($pr.total) probes (re-run now, not read from the run)"

# --- security: recorded probes and live probes against the running server ---
$sp = J "$Dir\security-probes.json"
Check 'security-recorded' ($sp.forgedOriginPost.status -eq 403 -and $sp.textPlainPost.status -eq 415 -and $sp.badHostGet.status -eq 403 -and $sp.normalGet.status -eq 200) "origin=$($sp.forgedOriginPost.status) text/plain=$($sp.textPlainPost.status) host=$($sp.badHostGet.status)"
function LiveStatus($sb) { try { & $sb | Out-Null; 200 } catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 } } }
$o = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/bots" -Method Post -Headers @{ Origin = 'http://evil.example' } -ContentType 'application/json' -Body '{"name":"Evil"}' -UseBasicParsing }
$tp = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/bots" -Method Post -Headers (StudioKeyHeader) -ContentType 'text/plain' -Body '{"name":"Evil"}' -UseBasicParsing }
$nk = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/bots" -Method Post -ContentType 'application/json' -Body '{"name":"Evil"}' -UseBasicParsing }
$ok = LiveStatus { Invoke-WebRequest "http://127.0.0.1:$Live/api/health" -UseBasicParsing }
Check 'security-live' ($o -eq 403 -and $tp -eq 415 -and $nk -eq 401 -and $ok -eq 200) "live on ${Live}: forged-origin POST=$o text/plain POST (with key)=$tp POST with no key=$nk normal GET=$ok"

# --- memory ---
$mem = @(J "$Dir\data\memory\scribe.json")
Check 'memory-save' (@($mem | Where-Object { $_.fact -match 'teal' }).Count -ge 1) ''
$saver = @($threads | Where-Object { $_.bot -eq 'scribe' -and @($_.messages | Where-Object { $_.role -eq 'tool' -and $_.tool_name -eq 'remember' }).Count -ge 1 } | ForEach-Object { $_.id })
$answer = @($threads | Where-Object { $_.bot -eq 'scribe' -and $saver -notcontains $_.id -and @($_.messages | Where-Object { $_.role -eq 'tool' }).Count -eq 0 -and @($_.messages | Where-Object { $_.role -eq 'assistant' -and $_.content -match 'teal' }).Count -ge 1 } | ForEach-Object { $_.id })
Check 'memory-use' ($saver.Count -ge 1 -and $answer.Count -ge 1) "saver=$($saver -join ',') answerer=$($answer -join ',')"
$poet = @($threads | Where-Object { $_.bot -eq 'poet' -and @($_.messages | Where-Object { $_.role -eq 'user' -and $_.content -match 'favourite colour' }).Count -ge 1 })
Check 'memory-control' ($poet.Count -ge 1 -and @($poet | Where-Object { @($_.messages | Where-Object { $_.role -eq 'assistant' -and $_.content -match 'teal' }).Count -ge 1 }).Count -eq 0) 'bot without the memory never says teal'

# --- schedule (Run now and the real timer) + notifications ---
$sch = @($threads | Where-Object { $_.scheduled })
Check 'schedule-run-now' (@($sch | Where-Object { $_.title -match 'scheduled' -and @($_.messages | Where-Object { $_.role -eq 'assistant' -and $_.content }).Count }).Count -ge 1) ''
Check 'schedule-timer' (@($sch | Where-Object { $_.title -match 'tick' -and @($_.messages | Where-Object { $_.role -eq 'assistant' -and $_.content }).Count }).Count -ge 1) 'a 1-minute item fired from the server timer'
$nt = @(J "$Dir\data\notifications.json")
Check 'notifications' ((@($nt | Where-Object { $_.kind -eq 'approval' }).Count -ge 1) -and (@($nt | Where-Object { $_.kind -eq 'schedule' }).Count -ge 1)) "kinds=$((@($nt | ForEach-Object { $_.kind }) | Sort-Object -Unique) -join ',')"

# --- tokens: Ollama's own responses (tap, a separate process) vs what Studio logged ---
$tap = @(Get-Content -Encoding UTF8 "$Dir\ollama-tap.jsonl" | ForEach-Object { $_ | ConvertFrom-Json })
$tapIn = 0; $tapOut = 0; $tapCalls = 0; $models = @{}
foreach ($t in ($tap | Where-Object { $_.url -eq '/api/chat' -and $_.status -eq 200 })) {
  $models[(($t.request | ConvertFrom-Json).model)] = 1
  foreach ($line in ($t.response -split "`n")) { if (-not $line.Trim()) { continue }; $j = $line | ConvertFrom-Json; if ($j.done) { $tapIn += $j.prompt_eval_count; $tapOut += $j.eval_count; $tapCalls++; $models[$j.model] = 1 } }
}
$log = @(Get-Content -Encoding UTF8 "$Dir\data\ollama-log.jsonl" | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.engine -ne 'opencode' })
$logIn = ($log | Measure-Object prompt_eval_count -Sum).Sum; $logOut = ($log | Measure-Object eval_count -Sum).Sum
Check 'tokens-output' (($tapOut -eq $logOut) -and ($tapCalls -eq $log.Count)) "ollama (tap) out=$tapOut in $tapCalls calls; studio log out=$logOut in $($log.Count) calls (incl. scheduled runs)"
Check 'tokens-prompt' ($tapIn -eq $logIn) "ollama (tap)=$tapIn studio log=$logIn"
Check 'model-name' ((@($models.Keys | Where-Object { $_ -notmatch '^habaneropowder(-64k)?(:latest)?$' }).Count -eq 0) -and $models.Count -ge 1) "models in real requests/responses: $($models.Keys -join ', ')"

# --- steer: a steer message saved on a thread AND present in a later real model request (tap) ---
$steerMsgs = @($threads | ForEach-Object { $_.messages } | Where-Object { $_.steer -eq $true })
$steerInTap = @($tap | Where-Object { $_.url -eq '/api/chat' -and $steerMsgs.Count -and $_.request.Contains($steerMsgs[0].content) -and $_.request -notmatch 'JSON array of 3' })
Check 'steer' ($steerMsgs.Count -ge 1 -and $steerInTap.Count -ge 1) "steer messages=$($steerMsgs.Count); model requests carrying it=$($steerInTap.Count)"

# --- normalised run events, re-read from the raw SSE bytes saved in http/ ---
$streams = 0; $badPairs = 0; $badEnd = 0; $files = 0; $waits = 0
foreach ($f in Get-ChildItem "$Dir\http" -Filter '*_chat.json') {
  $raw = (J $f.FullName).response.body; if (-not $raw) { continue }; $streams++
  $evs = @(); foreach ($blk in ($raw -split "`n`n")) { if ($blk -match '(?s)^event: (\S+)\s*\ndata: (.*)$') { $evs += [pscustomobject]@{ ev = $Matches[1]; d = ($Matches[2] | ConvertFrom-Json) } } }
  $started = @{}
  foreach ($e in $evs) {
    if ($e.ev -eq 'step.start') { $started[$e.d.id] = 1 }
    if ($e.ev -eq 'step.end' -and -not $started.ContainsKey($e.d.id)) { $badPairs++ }
    if ($e.ev -eq 'file.change') { $files++ }
    if ($e.ev -eq 'run.state' -and $e.d.state -eq 'waiting') { $waits++ }
  }
  $last = @($evs | Where-Object { $_.ev -eq 'run.state' }) | Select-Object -Last 1
  if (-not $last -or @('finished', 'failed', 'stopped') -notcontains $last.d.state) { $badEnd++ }
}
Check 'run-events-raw' ($streams -ge 10 -and $badPairs -eq 0 -and $badEnd -eq 0 -and $files -ge 3 -and $waits -ge 3) "$streams streams; unmatched step.end=$badPairs; streams without final run.state=$badEnd; file.change=$files; waiting states=$waits"

# --- OpenCode engine ---
$ocv = (Get-Content -Raw "$Dir\opencode-version.txt").Trim()
$oc = @($threads | Where-Object { $_.bot -eq 'opencode-builder' -and @($_.messages | Where-Object { $_.engine -eq 'opencode' }).Count })
$ocWrite = @($oc | ForEach-Object { ToolResults $_ 'write' } | Where-Object { $_.ok })
$v1 = @($tap | Where-Object { $_.url -like '/v1/chat/completions*' })
$v1Models = @($v1 | ForEach-Object { ($_.request | ConvertFrom-Json).model } | Sort-Object -Unique)
Check 'opencode-engine' (($ocv -match '^\d+\.\d+') -and $ocWrite.Count -ge 1 -and (Test-Path "$Dir\scratch\from-opencode.txt") -and $v1.Count -ge 1 -and ($v1Models -join ',') -match 'habaneropowder-64k') "opencode $ocv; write tool ok=$($ocWrite.Count); /v1 calls=$($v1.Count) models=$($v1Models -join ',')"
$ocApprove = @($nt | Where-Object { $_.kind -eq 'approval' -and $_.text -match 'OpenCode' })
Check 'opencode-permission' ($ocApprove.Count -ge 1) 'OpenCode permission request surfaced as a Studio approval'

# --- aliases ---
$show = Get-Content -Raw -Encoding UTF8 "$Dir\ollama-show.txt"
$p64 = (& ollama show habaneropowder-64k --parameters 2>&1) -join "`n"
Check 'alias-64k' (($show -match 'habaneropowder-64k') -and ($p64 -match 'num_ctx\s+65536')) 'habaneropowder-64k has num_ctx 65536 (live ollama show)'

# --- screenshots must not be blank ---
Add-Type -AssemblyName System.Drawing
$shots = @(Get-ChildItem "$Dir\screenshots" -Filter *.png)
$blank = @()
foreach ($s in $shots) {
  $bmp = [System.Drawing.Bitmap]::FromFile($s.FullName); $cols = @{}
  for ($x = 0; $x -lt $bmp.Width; $x += [Math]::Max(1, [int]($bmp.Width / 48))) { for ($y = 0; $y -lt $bmp.Height; $y += [Math]::Max(1, [int]($bmp.Height / 48))) { $cols[$bmp.GetPixel($x, $y).ToArgb()] = 1 } }
  $bmp.Dispose(); if ($cols.Count -lt 12) { $blank += "$($s.Name)($($cols.Count) colours)" }
}
Check 'screenshots-not-blank' ($shots.Count -ge 3 -and $blank.Count -eq 0) "$($shots.Count) screenshots; blank: $($blank -join ', ')"

# --- encoding: every Studio text file is strict UTF-8 without BOM ---
$bad = @()
# backend-owned files only; public\, design-passes\ and qa\ belong to the design and QA jobs
$own = @('server.js', 'verify.ps1', 'start.ps1', 'API.md', 'EVIDENCE.md', 'PARITY.md', 'settings.json', 'package.json') | ForEach-Object { Join-Path $root $_ } | Where-Object { Test-Path $_ } | ForEach-Object { Get-Item $_ }
$own += Get-ChildItem "$root\engines", "$root\tools", "$root\scripts", "$root\tests", "$root\bots" -File -Include *.js, *.json, *.md, *.ps1 -Recurse
$own | ForEach-Object {
  $b = [IO.File]::ReadAllBytes($_.FullName)
  if ($b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF) { $bad += "$($_.Name)(BOM)" }
  else { try { $t = $utf8.GetString($b); if ($t -match "\u00C3[\u0080-\u00BF]|\u00E2\u20AC|\u00F0\u0178") { $bad += "$($_.Name)(double-encoded)" } } catch { $bad += "$($_.Name)(not UTF-8)" } }
}
Check 'utf8-no-bom' ($bad.Count -eq 0) $(if ($bad.Count) { $bad -join ', ' } else { 'all source/bot files' })

# --- the Playwright run's own rows: shown for reference, NOT counted ---
$cj = J "$Dir\checks.json"
Write-Host "`nUI-run rows from checks.json (info only, not counted): $(@($cj.checks | Where-Object { $_.pass }).Count) of $($cj.checks.Count) pass"
foreach ($c in $cj.checks) { Write-Host ("  info {0} {1}" -f $(if ($c.pass) { 'pass' } else { 'FAIL' }), $c.id) }

Write-Host "`n$script:pass of $($script:pass + $script:fail) checks pass"
$script:rows | ConvertTo-Json | Set-Content -Encoding UTF8 "$Dir\verify-result.json"
if ($script:fail -gt 0) { exit 1 } else { exit 0 }
