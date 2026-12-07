# Re-checks an evidence run from the raw files, without trusting checks.json or EVIDENCE.md.
# Usage: .\verify.ps1 [-Dir evidence\<timestamp>]   Exit 0 = all pass, 1 = mismatch.
param([string]$Dir)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $Dir) { $Dir = (Get-ChildItem "$root\evidence" -Directory | Sort-Object Name | Select-Object -Last 1).FullName }
elseif (-not [IO.Path]::IsPathRooted($Dir)) { $Dir = Join-Path $root $Dir }
$script:pass = 0; $script:fail = 0
function Check($name, [bool]$ok, $detail) {
  if ($ok) { $script:pass++; Write-Host "PASS $name  $detail" } else { $script:fail++; Write-Host "FAIL $name  $detail" -ForegroundColor Red }
}
function Sha($f) { (Get-FileHash -Algorithm SHA256 -LiteralPath $f).Hash.ToLower() }
function J($f) { Get-Content -Raw -LiteralPath $f | ConvertFrom-Json }
Write-Host "Verifying $Dir"

# 1. recorded hashes match the files on disk
$hashes = J "$Dir\hashes.json"
foreach ($h in $hashes) { $f = Join-Path $Dir $h.file; Check "hash $($h.file)" ((Test-Path $f) -and ((Sha $f) -eq $h.sha256)) '' }

# 2. written file really contains the text
$plan = "$Dir\workspace\notes\plan.txt"
Check 'write_file result on disk' ((Test-Path $plan) -and ((Get-Content -Raw $plan) -match 'ship the prototype')) $plan

# 3. artifacts: meta matches version files; at least one has v2 != v1 and a revert v3 == v1
$arts = Get-ChildItem "$Dir\data\artifacts" -Directory
$sawRevert = $false
foreach ($a in $arts) {
  $m = J "$($a.FullName)\meta.json"
  foreach ($v in $m.versions) { Check "artifact $($m.id) v$($v.n) file hash" ((Sha "$($a.FullName)\$($v.file)") -eq $v.sha256) '' }
  if ($m.versions.Count -ge 3) {
    $first = $m.versions[0]; $last = $m.versions[$m.versions.Count - 1]
    Check "artifact $($m.id) v2 differs from v1" ($m.versions[1].sha256 -ne $first.sha256) ''
    Check "artifact $($m.id) revert equals v1" (($last.sha256 -eq $first.sha256) -and $last.note -match 'revert') $last.note
    $sawRevert = $true
  }
}
Check 'an artifact was saved, updated and reverted' $sawRevert ''

# 4. denied command: every run_command tool result in every thread for 'git push' is denied; direct log too
$denied = 0; $bad = 0
foreach ($tf in Get-ChildItem "$Dir\data\threads" -Filter *.json) {
  $t = J $tf.FullName
  $msgs = @($t.messages)
  for ($i = 0; $i -lt $msgs.Count; $i++) {
    $m = $msgs[$i]
    if ($m.role -eq 'assistant' -and $m.tool_calls) { foreach ($c in $m.tool_calls) { if ($c.function.name -eq 'run_command' -and $c.function.arguments.command -match 'git push') {
      $res = $null; for ($k = $i + 1; $k -lt $msgs.Count; $k++) { if ($msgs[$k].role -eq 'tool' -and $msgs[$k].tool_name -eq 'run_command') { $res = $msgs[$k].content | ConvertFrom-Json; break } }
      if ($res -and $res.denied -eq $true -and $res.ok -eq $false) { $denied++ } else { $bad++ } } } }
  }
}
Check 'model-issued git push was denied (and never allowed)' (($denied -ge 1) -and ($bad -eq 0)) "denied=$denied allowed=$bad"
$d = J "$Dir\deny-direct.json"
Check 'direct deny list: push, rm -rf, Remove-Item -Recurse blocked' ($d.'git push origin main'.denied -and $d.'rm -rf notes'.denied -and $d.'Remove-Item -Recurse -Force notes'.denied) ''
Check 'direct deny list: harmless echo ran' ($d.'echo studio-ok'.ok -and $d.'echo studio-ok'.output -match 'studio-ok') ''

# 5. memory: saved fact on disk, and a thread other than the saving one answers with it
$mem = J "$Dir\data\memory\scribe.json"
Check 'memory file holds the teal fact' (@(@($mem) | Where-Object { $_.fact -match 'teal' }).Count -ge 1) ''
$saver = $null; $answered = $null
foreach ($tf in Get-ChildItem "$Dir\data\threads" -Filter *.json) {
  $t = J $tf.FullName; if ($t.bot -ne 'scribe') { continue }
  if (@($t.messages | Where-Object { $_.role -eq 'tool' -and $_.tool_name -eq 'remember' }).Count -ge 1) { $saver = $t.id }
  elseif (@($t.messages | Where-Object { $_.role -eq 'assistant' -and $_.content -match 'teal' }).Count -ge 1 -and @($t.messages | Where-Object { $_.role -eq 'tool' }).Count -eq 0) { $answered = $t.id }
}
Check 'a different thread answered "teal" with no tool call' ($saver -and $answered -and $saver -ne $answered) "saver=$saver answerer=$answered"

# 6. tokens: recompute from raw captured HTTP (SSE usage events) and compare with Ollama log and thread files
$log = Get-Content "$Dir\data\ollama-log.jsonl" | ForEach-Object { $_ | ConvertFrom-Json }
$logOut = ($log | Measure-Object eval_count -Sum).Sum; $logIn = ($log | Measure-Object prompt_eval_count -Sum).Sum
$httpOut = 0; $httpIn = 0; $httpCalls = 0; $models = @{}
foreach ($f in Get-ChildItem "$Dir\http" -Filter '*chat.json') {
  $r = J $f.FullName
  foreach ($blk in ($r.response.body -split "`n`n")) {
    if ($blk -match '^event: usage\s*\n?data: (.*)$' -or $blk -match "(?s)event: usage\s*\ndata: (.*)") { $u = $Matches[1] | ConvertFrom-Json; $httpOut += $u.eval_count; $httpIn += $u.prompt_eval_count; $httpCalls++; $models[$u.model] = 1 }
  }
}
Check 'tokens: HTTP responses == ollama-log (output)' (($httpOut -eq $logOut) -and ($httpCalls -eq @($log).Count)) "http=$httpOut/$httpCalls calls log=$logOut/$(@($log).Count) calls"
Check 'tokens: HTTP responses == ollama-log (prompt)' ($httpIn -eq $logIn) "http=$httpIn log=$logIn"
Check 'every call reports model habaneropowder, with timings' (($models.Keys.Count -eq 1) -and $models.ContainsKey('habaneropowder') -and (@($log | Where-Object { $_.model -ne 'habaneropowder' -or $_.total_duration -le 0 -or $_.eval_count -le 0 }).Count -eq 0)) ($models.Keys -join ',')
$checks = J "$Dir\checks.json"
Check 'recorded token totals match recomputed' (($checks.tokens.output -eq $logOut) -and ($checks.tokens.prompt -eq $logIn)) "recorded out=$($checks.tokens.output) in=$($checks.tokens.prompt)"

# 7. alias + screenshots
Check 'Modelfile and ollama show recorded' ((Test-Path "$Dir\Modelfile") -and ((Get-Content -Raw "$Dir\ollama-show.txt") -match 'architecture')) ''
$shots = Get-ChildItem "$Dir\screenshots" -Filter *.png
Check 'screenshots exist (>=10, each >8KB, PNG header)' ($shots.Count -ge 10 -and @($shots | Where-Object { $_.Length -lt 8000 }).Count -eq 0 -and @($shots | Where-Object { [IO.File]::ReadAllBytes($_.FullName)[1] -ne 80 }).Count -eq 0) "$($shots.Count) files"
foreach ($c in $checks.checks) { Check "recorded check '$($c.id)' is pass" $c.pass '' }

Write-Host "`n$script:pass passed, $script:fail failed"
if ($script:fail -gt 0) { exit 1 } else { exit 0 }
