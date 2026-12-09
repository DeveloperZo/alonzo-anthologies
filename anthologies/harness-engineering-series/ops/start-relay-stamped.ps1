# Runs the relay (Factory\relay\start-relay.ps1) and puts an ISO timestamp in front of every output line, so calls can be tied to a time.
# Output: ops\logs\relay-stamped.log (appended; rotated to .prev at 20 MB). Nothing reads the old unstamped relay log, so no parser changes.
# Undo: point task HomeRelay back at start-relay.ps1 (ops\install-tasks.ps1 -PlainRelay) or delete this wrapper's line in install-tasks.ps1.
# shortcut: LiteLLM's access lines carry no caller key (the key is in the request header, not the log line). Per-caller counts stay in the
# meter on habanero (:8081 by_caller_today). Upgrade: a LiteLLM success callback that logs the key alias.
$log = Join-Path $PSScriptRoot 'logs\relay-stamped.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
if ((Test-Path $log) -and (Get-Item $log).Length -gt 20MB) { Move-Item $log "$log.prev" -Force }
& 'F:\Programming\williams-home-library\Factory\relay\start-relay.ps1' 2>&1 | ForEach-Object { '{0} {1}' -f (Get-Date).ToString('o'), $_ } | Add-Content -Path $log
exit 1
