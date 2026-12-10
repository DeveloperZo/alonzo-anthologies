$o = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundOB\C3'
$k = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$h = @{ 'x-studio-key' = $k }
$day = Get-Date -Format yyyy-MM-dd
"time $(Get-Date -Format o)"
$f = "$env:USERPROFILE\.kiro\crew\usage\tokens\$day.jsonl"
"dayfile lines: " + @(Get-Content $f | Where-Object { $_.Trim() }).Count
$cr = 0; Get-Content $f | Where-Object { $_.Trim() } | ForEach-Object { $cr += ($_ | ConvertFrom-Json).credits }; "dayfile credits $cr"
foreach ($r in 'kiro', 'claude', 'home', '') {
  $u = "http://127.0.0.1:4321/api/viewport/history/list?day=$day&route=$r"
  $j = Invoke-RestMethod $u -Headers $h
  "route=$r props: " + ($j.PSObject.Properties.Name -join ',')
  $j.PSObject.Properties | Where-Object { $_.Name -ne 'rows' -and $_.Name -ne 'requests' -and $_.Name -ne 'list' } | ForEach-Object { "  $($_.Name) = $(($_.Value | ConvertTo-Json -Compress -Depth 3))" } | Select-Object -First 12
  if ($r -eq 'kiro') { $j | ConvertTo-Json -Depth 5 | Out-File "$o\V6-list-kiro.json" -Encoding utf8 }
}
$d = Invoke-RestMethod "http://127.0.0.1:4321/api/viewport/history/day?day=$day" -Headers $h
"history/day props: " + ($d.PSObject.Properties.Name -join ',')
"history/day requests count: " + @($d.requests).Count
"time $(Get-Date -Format o)"
$at = [int][double]((Get-Date -UFormat %s)) - 86400
$l = Invoke-RestMethod "http://127.0.0.1:4321/api/viewport/live?at=$at" -Headers $h
"live?at keys: " + ($l.PSObject.Properties.Name -join ',')
"coverage_at: " + ($l.coverage_at | ConvertTo-Json -Compress -Depth 4)
"results.cost: " + ($l.results.cost | ConvertTo-Json -Compress -Depth 2).Substring(0, 300)
$l | ConvertTo-Json -Depth 8 | Out-File "$o\V9-live-at-minus86400.json" -Encoding utf8
