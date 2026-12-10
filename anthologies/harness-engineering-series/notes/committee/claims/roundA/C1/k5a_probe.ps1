$sec = "$env:USERPROFILE\.studio\secrets"
$SK = @{ 'x-studio-key' = (Get-Content "$sec\studio-key-4321" -Raw).Trim() }
$h = "$env:USERPROFILE\.studio\history"
"time $(Get-Date -Format o)"
$days = Invoke-RestMethod http://127.0.0.1:4321/api/viewport/history/days -Headers $SK
"days: " + ($days | ConvertTo-Json -Compress -Depth 4).Substring(0, 400)
$d0 = [datetime]'2026-12-08'
$lo = [DateTimeOffset]::new($d0, [TimeZoneInfo]::Local.GetUtcOffset($d0)).ToUnixTimeSeconds()
$hi = $lo + 86400
# fixed range ending 10 min ago so in-flight requests do not move the numbers
$to = [DateTimeOffset]::Now.ToUnixTimeSeconds() - 600
$tot = Invoke-RestMethod "http://127.0.0.1:4321/api/viewport/history/totals?day=2026-12-08&from=$lo&to=$to" -Headers $SK
"studio totals: " + ($tot | ConvertTo-Json -Compress -Depth 5)
$loc = Get-Content "$h\requests-2026-12-08.jsonl" | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.t1 -ge $lo -and $_.t1 -lt $to }
"local file records in range: n=$($loc.Count) prompt=$(($loc | Measure-Object prompt -Sum).Sum) gen=$(($loc | Measure-Object gen -Sum).Sum)"
$loc | Group-Object caller | ForEach-Object { "  $($_.Name): n=$($_.Count) prompt=$(($_.Group | Measure-Object prompt -Sum).Sum) gen=$(($_.Group | Measure-Object gen -Sum).Sum)" }
"local file dup ids: " + ($loc.Count - ($loc | Select-Object -ExpandProperty id -Unique).Count)
"local file first t1: $(($loc | Measure-Object t1 -Minimum).Minimum) day start $lo"
# control: a reversed range must be refused
try { Invoke-RestMethod "http://127.0.0.1:4321/api/viewport/history/totals?day=2026-12-08&from=$to&to=$lo" -Headers $SK } catch { "control reversed range -> HTTP " + $_.Exception.Response.StatusCode.value__ }
