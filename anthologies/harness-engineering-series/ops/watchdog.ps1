# HomeWatchdog: runs every minute. If a service's port (or process) is not up, start its scheduled task
# (a 'Ready' task with a dead process is the gap this closes). A task that says Running but has had no port for
# 3 checks in a row is stopped and started again. Every action goes to ops\logs\restarts.jsonl (Studio counts these).
# NOT watched on purpose: Factory supervisor (STOP file), habanero :8080 (LaunchAgent on the Mac, never touched here).
# Pause everything: create ops\PAUSE. Pause one service: add its name to ops\pause-services.txt.
$ops = $PSScriptRoot; $logs = Join-Path $ops 'logs'; New-Item -ItemType Directory -Force $logs | Out-Null
if (Test-Path (Join-Path $ops 'PAUSE')) { exit 0 }
$paused = @(); $pf = Join-Path $ops 'pause-services.txt'; if (Test-Path $pf) { $paused = Get-Content $pf }
$state = Join-Path $logs 'watchdog-state.json'
$st = @{}; if (Test-Path $state) { try { (Get-Content $state -Raw | ConvertFrom-Json).psobject.Properties | % { $st[$_.Name] = [int]$_.Value } } catch {} }
# name, task, port (0 = match a process command line instead), proc regex
$svc = @(
  @('studio',        'StudioServer',  4321, ''),
  @('opencode',      'OpenCodeServe', 4400, ''),
  @('cognee',        'CogneeMemory',  4477, ''),
  @('relay',         'HomeRelay',     4000, ''),
  @('meter-view',    'MeterView',     8099, ''),
  @('hermes-health', 'HermesHealth',  8650, ''),
  @('hermes-gateway','HermesGateway', 0,    'hermes\.exe.* gateway run'),
  @('inkling-shadow','InklingShadow', 0,    'decision_maker\.py watch')
)
foreach ($s in $svc) {
  $name, $task, $port, $rx = $s
  if ($paused -contains $name) { continue }
  if ($port -gt 0) { $up = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) }
  else { $up = [bool](Get-CimInstance Win32_Process | ? { $_.CommandLine -match $rx } | select -First 1) }
  if ($up) { $st[$name] = 0; continue }
  $t = Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
  if (-not $t) { continue }
  $st[$name] = 1 + [int]$st[$name]
  $action = $null
  if ($t.State -eq 'Running') {
    if ($st[$name] -ge 3) { Stop-ScheduledTask $task; Start-Sleep 2; Start-ScheduledTask $task; $action = 'restart-stuck'; $st[$name] = 0 }
  } else { Start-ScheduledTask $task; $action = 'start'; }
  if ($action) { Add-Content (Join-Path $logs 'restarts.jsonl') (@{ t = (Get-Date).ToUniversalTime().ToString('o'); service = $name; task = $task; action = $action; was = "$($t.State)" } | ConvertTo-Json -Compress) }
}
$st | ConvertTo-Json | Set-Content $state
