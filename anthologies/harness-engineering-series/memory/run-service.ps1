# Task wrapper for CogneeMemory: no-double-start guard, logs, then start.ps1 (blocks while the service runs).
# Task Scheduler restarts this when it exits. Stop: Stop-ScheduledTask CogneeMemory (then kill the python on :4477).
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path $here 'svc.log'
function Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 's'), $m) }
if (Get-NetTCPConnection -LocalPort 4477 -State Listen -ErrorAction SilentlyContinue) { Log 'port 4477 already in use; not starting'; exit 0 }
Log 'starting'
# Start-Process redirects keep the child's stderr from becoming PowerShell errors (a >> redirect killed this wrapper).
$p = Start-Process powershell -ArgumentList "-NoProfile -File `"$here\start.ps1`"" -RedirectStandardOutput (Join-Path $here 'svc.out') -RedirectStandardError (Join-Path $here 'svc.err') -WindowStyle Hidden -PassThru
$p.WaitForExit()
Log "exited code $($p.ExitCode)"
exit 1
