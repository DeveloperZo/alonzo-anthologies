$e = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundB\C1'
$u = Get-Content 'F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl' | ForEach-Object { $_ | ConvertFrom-Json }
$now = [DateTimeOffset]::Now.ToUnixTimeSeconds()
$o = @("read at $(Get-Date -Format o)")
foreach ($m in 15, 30, 60, 80) {
  $s = $u | Where-Object { $_.t1 -ge $now - $m * 60 }
  $p = ($s | Measure-Object prompt -Sum).Sum; $c = ($s | Measure-Object completion -Sum).Sum
  $pass = @($s | Where-Object { $_.check }).Count
  $o += "last $m min: rows=$(@($s).Count) prompt=$p completion=$c total=$($p+$c) per_hour=$([math]::Round(($p+$c) * 60 / $m)) completion_per_hour=$([math]::Round($c * 60 / $m)) pass=$pass pct=$([math]::Round(100*$pass/[math]::Max(1,@($s).Count),1))"
}
$all = $u; $pass = @($all | Where-Object { $_.check }).Count
$o += "all rows: $(@($all).Count) pass $pass pct $([math]::Round(100*$pass/@($all).Count,1))"
$o += "by kind pass: " + (($all | Group-Object kind | ForEach-Object { "$($_.Name) $(@($_.Group | Where-Object {$_.check}).Count)/$($_.Count)" }) -join '; ')
$o += "pass pct excluding 'no diff hunk' no; fails by why: " + (($all | Where-Object { -not $_.check } | Group-Object kind | ForEach-Object { "$($_.Name) $($_.Count)" }) -join '; ')
$o | Set-Content "$e\K4B-rates.txt"
$o
