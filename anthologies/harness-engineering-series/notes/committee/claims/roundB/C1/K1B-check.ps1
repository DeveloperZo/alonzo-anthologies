$e = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundB\C1'
$sk = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$o = @("read at $(Get-Date -Format o)")
$o += (Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'watch' } | ForEach-Object { "node pid $($_.ProcessId) started $($_.CreationDate.ToString('o')) cmd: $($_.CommandLine)" })
$t = Get-ScheduledTask StudioServer
$o += "task settings: RestartCount=$($t.Settings.RestartCount) RestartInterval=$($t.Settings.RestartInterval) ExecutionTimeLimit=$($t.Settings.ExecutionTimeLimit) trigger=$($t.Triggers[0].CimClass.CimClassName) user=$($t.Triggers[0].UserId)"
$o += "task info: $((Get-ScheduledTaskInfo StudioServer | Select-Object LastRunTime,LastTaskResult | ConvertTo-Json -Compress))"
$o += "key file mtime: $((Get-Item "$env:USERPROFILE\.studio\secrets\studio-key-4321").LastWriteTime.ToString('o')) len $((Get-Item "$env:USERPROFILE\.studio\secrets\studio-key-4321").Length)"
foreach ($c in @(@{n='cookie';h=@{Cookie="studio_k=$sk"}}, @{n='no-key(control, expect 401)';h=@{}}, @{n='wrong cookie(control, expect 401)';h=@{Cookie='studio_k=' + ('0' * 48)}})) {
  try { $r = Invoke-WebRequest http://127.0.0.1:4321/api/viewport -Headers $c.h -UseBasicParsing; $o += "$($c.n): HTTP $($r.StatusCode)" } catch { $o += "$($c.n): HTTP $([int]$_.Exception.Response.StatusCode)" }
}
try { Invoke-WebRequest "http://127.0.0.1:4321/login?k=$sk" -MaximumRedirection 0 -UseBasicParsing -ErrorAction Stop | Out-Null } catch { $h = $_.Exception.Response.Headers; $sc = ($h | Where-Object { $_.Key -eq 'Set-Cookie' }).Value; $o += "login Set-Cookie (key redacted): " + ($sc -replace [regex]::Escape($sk), '<KEY>') }
$o | Set-Content "$e\K1B-evidence.txt"
$o
