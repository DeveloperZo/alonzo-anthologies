$e = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundB\C1'
$sk = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$day = '2026-12-08'
$d0 = [DateTimeOffset]::new(2026,12,8,0,0,0,[TimeSpan]::FromHours(-6)).ToUnixTimeSeconds()
$lo = $d0; $hi = $d0 + 86400
$loc = Get-Content "$env:USERPROFILE\.studio\history\requests-$day.jsonl" | ForEach-Object { $_ | ConvertFrom-Json }
$api = (Invoke-WebRequest "http://127.0.0.1:4321/api/viewport/history/totals?day=$day&from=$lo&to=$hi" -Headers @{'x-studio-key'=$sk} -UseBasicParsing).Content | ConvertFrom-Json
$s = $loc | Where-Object { $_.t1 -ge $lo -and $_.t1 -lt $hi }
$out = @("read at $(Get-Date -Format o)")
$out += "FULL DAY: API requests=$($api.requests) prompt=$($api.prompt) gen=$($api.gen) | local file rows=$(@($s).Count) prompt=$(($s | Measure-Object prompt -Sum).Sum) gen=$(($s | Measure-Object gen -Sum).Sum)"
$out += "API server counter delta: $($api.server | ConvertTo-Json -Compress); coverage from=$($api.coverage.from) to=$($api.coverage.to) gaps=$(@($api.coverage.gaps).Count)"
$out | Set-Content "$e\K5B-fullday.txt"
$out
