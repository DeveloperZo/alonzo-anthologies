"time $(Get-Date -Format o)"
$t = Get-ScheduledTask StudioServer
"trigger types: " + (($t.Triggers | ForEach-Object { $_.CimClass.CimClassName + " enabled=" + $_.Enabled }) -join '; ')
"task state: $($t.State)"
$sec = "$env:USERPROFILE\.studio\secrets"
$k = (Get-Content "$sec\studio-key-4321" -Raw).Trim()
'key file is 48 hex: ' + ($k -match '^[0-9a-f]{48}$')
$r = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:4321/login?k=$k"); $r.AllowAutoRedirect = $false
$resp = $r.GetResponse()
$sc = $resp.Headers['Set-Cookie'] -replace 'studio_k=[0-9a-f]+', 'studio_k=<redacted>'
"login status $([int]$resp.StatusCode) set-cookie: $sc"
$resp.Close()
"control bad key:"
try { $r2 = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:4321/login?k=deadbeef"); $r2.AllowAutoRedirect = $false; $r2.GetResponse() | Out-Null } catch { "HTTP " + [int]$_.Exception.Response.StatusCode }
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ForEach-Object { "node pid $($_.ProcessId) start $($_.CreationDate.ToString('o')) cmd: $($_.CommandLine)" }
"server.js mtime: " + (Get-Item F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\server.js).LastWriteTime.ToString('o')
