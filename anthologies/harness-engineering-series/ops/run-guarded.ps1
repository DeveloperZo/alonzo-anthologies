# Generic task wrapper: no-double-start guard on a port, rotated logs, runs a script and blocks until it exits.
# Task Scheduler restarts it on exit (non-zero). Logs: ops\logs\<Name>.out / .err / .log
param([Parameter(Mandatory)][string]$Name, [Parameter(Mandatory)][int]$Port, [Parameter(Mandatory)][string]$File, [string]$ScriptArgs = '')
$logs = Join-Path $PSScriptRoot 'logs'; New-Item -ItemType Directory -Force $logs | Out-Null
$log = Join-Path $logs "$Name.log"
function Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 's'), $m) }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port already in use; not starting"; exit 0 }
foreach ($e in 'out', 'err') { $f = Join-Path $logs "$Name.$e"; if (Test-Path $f) { Move-Item $f "$f.prev" -Force } }
Log 'starting'
$p = Start-Process powershell -ArgumentList "-NoProfile -File `"$File`" $ScriptArgs" -RedirectStandardOutput (Join-Path $logs "$Name.out") -RedirectStandardError (Join-Path $logs "$Name.err") -WindowStyle Hidden -PassThru
$p.WaitForExit()
Log "exited code $($p.ExitCode)"
exit 1
