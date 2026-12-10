# GET only (code: factoryControl is called only inside the POST branch, server.js:684-685). Before and after: process count and STOP file.
$k = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
function Procs { (Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'supervisor\.ps1' -and $_.CommandLine -notmatch 'Get-CimInstance' -and $_.Name -match 'powershell|python|py' }).Count }
"time " + (Get-Date -f o)
"before supervisor-like procs=" + (Procs) + " STOP=" + (Test-Path F:\Programming\williams-home-library\Factory\pipelines\STOP)
try { $r = Invoke-WebRequest "http://127.0.0.1:4321/api/factory/start" -Headers @{'x-studio-key'=$k} -UseBasicParsing -TimeoutSec 15; "GET start -> $($r.StatusCode) len=$($r.Content.Length) ct=$($r.Headers['Content-Type'])"; $r.Content.Substring(0,[Math]::Min(150,$r.Content.Length)) }
catch { "GET start -> " + [int]$_.Exception.Response.StatusCode }
Start-Sleep 6
"after supervisor-like procs=" + (Procs) + " STOP=" + (Test-Path F:\Programming\williams-home-library\Factory\pipelines\STOP)
