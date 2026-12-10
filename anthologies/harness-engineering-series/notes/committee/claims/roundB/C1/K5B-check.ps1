$e = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundB\C1'
$sk = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$hk = (Get-Content "$env:USERPROFILE\.studio\secrets\viewport-history-key" -Raw).Trim()
$day = '2026-12-08'
$d0 = [DateTimeOffset]::new(2026,12,8,0,0,0,[TimeSpan]::FromHours(-6)).ToUnixTimeSeconds()
$wins = @(@(($d0+19*3600),($d0+20*3600)), @(($d0+18*3600+1200),($d0+20*3600+1200)), @($d0,($d0+20*3600+1200)))
$loc = Get-Content "$env:USERPROFILE\.studio\history\requests-$day.jsonl" | ForEach-Object { $_ | ConvertFrom-Json }
$out = @()
$out += "read at $(Get-Date -Format o)"
$macr = $null
try {
  $mac = (Invoke-WebRequest "http://100.99.221.23:4390/h/requests?day=$day" -Headers @{authorization="Bearer $hk"} -UseBasicParsing -TimeoutSec 20).Content | ConvertFrom-Json
  $macr = $mac.requests
  $out += "mac recorder rows $($macr.Count)"
} catch { $out += "mac recorder ERR $($_.Exception.Message)" }
foreach ($w in $wins) {
  $lo = $w[0]; $hi = $w[1]
  $api = (Invoke-WebRequest "http://127.0.0.1:4321/api/viewport/history/totals?day=$day&from=$lo&to=$hi" -Headers @{'x-studio-key'=$sk} -UseBasicParsing).Content | ConvertFrom-Json
  $s = $loc | Where-Object { $_.t1 -ge $lo -and $_.t1 -lt $hi }
  $out += "win $lo-$hi : API requests=$($api.requests) prompt=$($api.prompt) gen=$($api.gen) | local file rows=$(@($s).Count) prompt=$(($s | Measure-Object prompt -Sum).Sum) gen=$(($s | Measure-Object gen -Sum).Sum)"
  if ($macr) { $s2 = $macr | Where-Object { $_.t1 -ge $lo -and $_.t1 -lt $hi }; $out += "     mac recorder rows=$(@($s2).Count) prompt=$(($s2 | Measure-Object prompt -Sum).Sum) gen=$(($s2 | Measure-Object gen -Sum).Sum)" }
  $out += "     API byCaller: $($api.byCaller | ConvertTo-Json -Compress)  coverage.gaps=$(@($api.coverage.gaps).Count) backfilled=$($api.backfilled)"
}
$out += "local last t1: $(($loc | Measure-Object t1 -Maximum).Maximum) rows $(@($loc).Count)"
$out | Set-Content "$e\K5B-compare.txt"
$out
