# Starts Studio with its two services: the Cognee memory service (memory\start.ps1, 127.0.0.1:4477) and the
# OpenCode engine (scripts\opencode-serve.ps1, 127.0.0.1:4400). A service already listening is left as it is.
# Logs: studio\data\logs\. Studio itself runs in this window; Ctrl+C stops Studio only.
param([int]$Port = 4321, [int]$OpenCodePort = 4400, [switch]$NoBrowser)
$env:Path = "E:\Program Files\nodejs;" + $env:Path
Set-Location $PSScriptRoot
$logs = Join-Path $PSScriptRoot 'data\logs'; New-Item -ItemType Directory -Force $logs | Out-Null
$listening = { param($p) [bool](Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue) }
$mem = Join-Path (Split-Path $PSScriptRoot -Parent) 'memory\start.ps1'
$task = { param($n) [bool](Get-ScheduledTask -TaskName $n -ErrorAction SilentlyContinue) }
# A service started by a task is not a child of this window, so stopping StudioServer no longer kills it.
if (& $listening 4477) { Write-Host 'Memory (Cognee): already running on 4477' }
elseif (& $task 'CogneeMemory') { Start-ScheduledTask CogneeMemory; Write-Host 'Memory (Cognee): task CogneeMemory started' }
elseif (Test-Path $mem) { Start-Process -WindowStyle Hidden powershell -ArgumentList '-NoProfile', '-File', $mem -RedirectStandardOutput "$logs\memory.out" -RedirectStandardError "$logs\memory.err"; Write-Host 'Memory (Cognee): starting on 4477' }
else { Write-Host "Memory (Cognee): $mem not found; Studio will use its local memory list" -ForegroundColor Yellow }
if (& $listening $OpenCodePort) { Write-Host "OpenCode: already running on $OpenCodePort" }
elseif ((& $task 'OpenCodeServe') -and $OpenCodePort -eq 4400) { Start-ScheduledTask OpenCodeServe; Write-Host 'OpenCode: task OpenCodeServe started' }
else { Start-Process -WindowStyle Hidden powershell -ArgumentList '-NoProfile', '-File', (Join-Path $PSScriptRoot 'scripts\opencode-serve.ps1'), '-Port', $OpenCodePort -RedirectStandardOutput "$logs\opencode.out" -RedirectStandardError "$logs\opencode.err"; Write-Host "OpenCode: starting on $OpenCodePort" }
$env:STUDIO_PORT = $Port
# Studio writes a new login link at every start to %USERPROFILE%\.studio\secrets\studio-login-<port>.url (outside the
# repo; the key is never printed). Unless -NoBrowser, open it in the default browser once Studio is up.
$login = Join-Path $env:USERPROFILE ".studio\secrets\studio-login-$Port.url"
Write-Host "Studio: http://127.0.0.1:$Port  (login link: $login)"
if (-not $NoBrowser) { Start-Job -ArgumentList $login, (Get-Date) { param($f, $t0) for ($i = 0; $i -lt 60; $i++) { Start-Sleep 1; if ((Test-Path $f) -and (Get-Item $f).LastWriteTime -gt $t0) { Start-Process (Get-Content -Raw $f).Trim(); break } } } | Out-Null }
# Watch mode: Studio restarts itself when its code changes; the page reloads on a new build. Watch only code: server.js, viewport.js, engines\ and scripts\ (server.js requires scripts\opencode-config.js). Data, bots,
# threads, logs and history are never watched. Any change to a watched file restarts Studio, even a touch with the same content.
node --watch server.js
