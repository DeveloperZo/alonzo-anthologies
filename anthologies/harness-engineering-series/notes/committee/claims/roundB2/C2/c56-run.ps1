# C5/C6/K6 checks. Keys read at run time, never printed or stored.
$E = $PSScriptRoot; $sec = "$env:USERPROFILE\.studio\secrets"
$sk = (Get-Content "$sec\studio-key-4321" -Raw).Trim(); $hik = (Get-Content "$sec\viewport-history-key" -Raw).Trim(); $hk = (Get-Content "$sec\habanero-api-key" -Raw).Trim()
$SH = @{'x-studio-key' = $sk}
function Get-Json($u, $h) { (Invoke-WebRequest $u -Headers $h -UseBasicParsing -TimeoutSec 40).Content }
$now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds(); $mid = [DateTimeOffset](Get-Date).Date; $m0 = $mid.ToUnixTimeSeconds()
"reading at $(Get-Date -Format o)"
# C6: flows for today vs raw recorder records
$fl = Get-Json "http://127.0.0.1:4321/api/viewport/flows?from=$m0&to=$now" $SH; $fl | Out-File "$E\flows-today.json"
$f = $fl | ConvertFrom-Json
$f.rows | Select-Object origin, route, kind, tokens_in, tokens_out, requests, items_done, items_per_million_tokens | Format-Table -AutoSize | Out-String
"to=$($f.to) recorder_from=$($f.recorder_from)"
$rq = (Get-Json 'http://100.99.221.23:4390/h/requests?day=2026-12-08' @{authorization = "Bearer $hik"}) | ConvertFrom-Json
$rq.requests | Where-Object { $_.t1 -ge $m0 -and $_.t1 -lt $f.to } | Group-Object caller | ForEach-Object { "raw caller=$($_.Name) n=$($_.Count) in=$(($_.Group | Measure-Object prompt -Sum).Sum) out=$(($_.Group | Measure-Object gen -Sum).Sum)" }
$raw = $rq.requests | Where-Object { $_.t1 -ge $m0 -and $_.t1 -lt $f.to }; "raw total n=$($raw.Count) in=$(($raw | Measure-Object prompt -Sum).Sum) out=$(($raw | Measure-Object gen -Sum).Sum)"
# items done raw
$u = Get-Content 'F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl' | ForEach-Object { try { $_ | ConvertFrom-Json } catch {} }
"factory usage today n=$(@($u | Where-Object { $_.t1 -ge $m0 }).Count) check true=$(@($u | Where-Object { $_.t1 -ge $m0 -and $_.check -eq $true }).Count) check false=$(@($u | Where-Object { $_.t1 -ge $m0 -and $_.check -ne $true }).Count)"
$runs = Get-Content 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\data\runs.jsonl' -ErrorAction SilentlyContinue; "studio runs.jsonl lines=$(@($runs).Count)"; $runs | Select-Object -Last 2
# C5 overlap window: from recorder coverage start to a fixed end; compare recorder vs factory usage vs meter recent
$cov = 1796782189.8; $end = $now - 5
$inW = $rq.requests | Where-Object { $_.t1 -ge $cov -and $_.t1 -lt $end }
"overlap recorder n=$($inW.Count) in=$(($inW | Measure-Object prompt -Sum).Sum) out=$(($inW | Measure-Object gen -Sum).Sum)"
"  by caller: " + (($inW | Group-Object caller | ForEach-Object { "$($_.Name) n=$($_.Count) out=$(($_.Group | Measure-Object gen -Sum).Sum)" }) -join '; ')
$fu = $u | Where-Object { $_.t1 -ge $cov -and $_.t1 -lt $end }; "overlap factory usage n=$(@($fu).Count) in=$(($fu | Measure-Object prompt -Sum).Sum) out=$(($fu | Measure-Object completion -Sum).Sum)"
$rf = $inW | Where-Object { $_.caller -eq 'factory' }; "overlap recorder factory n=$(@($rf).Count) in=$(($rf | Measure-Object prompt -Sum).Sum) out=$(($rf | Measure-Object gen -Sum).Sum)"
# /totals route for same window
$tt = Get-Json "http://127.0.0.1:4321/api/viewport/history/totals?day=2026-12-08&from=$cov&to=$end" $SH | ConvertFrom-Json
"totals route requests=$($tt.requests) prompt=$($tt.prompt) gen=$($tt.gen) server.gen(counter delta)=$($tt.server.gen) server.recorded=$($tt.server.recorded) backfilled=$($tt.backfilled)"
# K6: like-for-like at one moment
$m = Get-Json 'http://127.0.0.1:8099/api' @{} | ConvertFrom-Json
$vp = Get-Json 'http://127.0.0.1:4321/api/viewport' $SH | ConvertFrom-Json
$met = (Get-Json 'http://100.99.221.23:8080/metrics' @{authorization = "Bearer $hk"}) -split "`n"
"K6 moment $(Get-Date -Format o)"
"mac counters: " + (($met | Where-Object { $_ -match '^llamacpp:(prompt_tokens_total|tokens_predicted_total) ' }) -join ' | ')
"meter today: req=$($m.today.requests) prompt=$($m.today.prompt) compl=$($m.today.completion) since=$($m.counting_server_since)"
"meter named callers (factory+studio): " + ($m.by_caller_today.factory.prompt + $m.by_caller_today.factory.completion + $m.by_caller_today.studio.prompt + $m.by_caller_today.studio.completion)
"studio observed today: $($vp.totals.observed.today.prompt)+$($vp.totals.observed.today.gen) since $($vp.totals.observed.all.since); studio started $($vp.started)"
"studio server totals: $($vp.totals.server.prompt)+$($vp.totals.server.gen)"
