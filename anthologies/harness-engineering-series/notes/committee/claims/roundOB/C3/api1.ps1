$o = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundOB\C3'
$k = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$h = @{ 'x-studio-key' = $k }
$day = Get-Date -Format yyyy-MM-dd
"time $(Get-Date -Format o)"
try { $r = Invoke-WebRequest "http://127.0.0.1:4321/api/viewport/live" -Headers $h -UseBasicParsing; "V11 status $($r.StatusCode) len $($r.Content.Length)"; $r.Content | Out-File "$o\V11-live.json" -Encoding utf8 } catch { "V11 err $($_.Exception.Message)" }
try { $x = Invoke-WebRequest "http://127.0.0.1:4321/api/viewport/live" -UseBasicParsing -MaximumRedirection 0; "nokey status $($x.StatusCode)" } catch { "nokey (control) status: $($_.Exception.Response.StatusCode.value__)" }
$j = $r.Content | ConvertFrom-Json
"keys: " + ($j.PSObject.Properties.Name -join ',')
$j.results | ConvertTo-Json -Depth 6 | Out-File "$o\V12-results.json" -Encoding utf8
Get-Content "$o\V12-results.json" -TotalCount 70
$f = "$env:USERPROFILE\.kiro\crew\usage\tokens\$day.jsonl"
"dayfile lines: " + (Get-Content $f).Count
Get-Content $f -TotalCount 2
