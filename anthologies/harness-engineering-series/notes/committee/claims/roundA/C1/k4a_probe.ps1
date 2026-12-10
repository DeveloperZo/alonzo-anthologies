$base = 'F:\Programming\williams-home-library\Factory\pipelines'
"time $(Get-Date -Format o)"
$t0 = [DateTimeOffset]::Parse('2026-12-08T19:25:07.9522544-06:00').ToUnixTimeMilliseconds() / 1000.0
$rows = Get-Content "$base\runs\usage.jsonl" | ForEach-Object { $_ | ConvertFrom-Json }
$w = $rows | Where-Object { $_.t1 -gt $t0 }
$endT = ($w | Measure-Object t1 -Maximum).Maximum
$hrs = ($endT - $t0) / 3600
$p = ($w | Measure-Object prompt -Sum).Sum; $c = ($w | Measure-Object completion -Sum).Sum
"window 19:25:08 -> last row, hours=$([math]::Round($hrs,3)) jobs=$($w.Count) prompt=$p completion=$c total/h=$([math]::Round(($p+$c)/$hrs)) completion/h=$([math]::Round($c/$hrs))"
$ok = ($w | Where-Object { $_.check -eq $true }).Count
"checks passed $ok of $($w.Count) = $([math]::Round(100*$ok/$w.Count,2))%"
"whole usage.jsonl: $((($rows | Where-Object { $_.check -eq $true }).Count)) of $($rows.Count)"
$a = Get-Content "$base\runs\run1\usage.jsonl" | ForEach-Object { $_ | ConvertFrom-Json }
"run1 (earlier tuning run): $((($a | Where-Object { $_.check -eq $true }).Count)) of $($a.Count) passed"
# hourly buckets
$w | Group-Object { [math]::Floor(($_.t1 - $t0) / 1200) } | Sort-Object { [int]$_.Name } | ForEach-Object { "  20-min bucket $($_.Name): jobs=$($_.Count) tokens=$((($_.Group | Measure-Object prompt -Sum).Sum) + (($_.Group | Measure-Object completion -Sum).Sum))" }
"queue dirs:"
Get-ChildItem "$base\queue" -Directory | ForEach-Object { "  $($_.Name): $((Get-ChildItem $_.FullName -File).Count)" }
