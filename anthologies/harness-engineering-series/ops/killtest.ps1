# Kill one service's process (exact PID, printed first), then time until it answers again on its own.
# Usage: killtest.ps1 -Name relay   (names as in watchdog.ps1). Appends a line to ops\logs\killtests.jsonl.
param([Parameter(Mandatory)][ValidateSet('meter-view','opencode','relay','inkling-shadow','studio','hermes-gateway','cognee')][string]$Name)
$logs = Join-Path $PSScriptRoot 'logs'
$port = @{ 'meter-view' = 8099; opencode = 4400; relay = 4000; studio = 4321; cognee = 4477 }[$Name]
$rx = @{ 'hermes-gateway' = 'hermes\.exe.* gateway run'; 'inkling-shadow' = 'decision_maker\.py watch' }[$Name]
function PidOf { if ($port) { (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | select -First 1).OwningProcess } else { (Get-CimInstance Win32_Process | ? { $_.CommandLine -match $rx } | select -First 1).ProcessId } }
function IsUp { if ($port) { try { (Invoke-WebRequest "http://127.0.0.1:$port/" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop).StatusCode -gt 0 } catch { [bool]$_.Exception.Response } } else { [bool](PidOf) } }
$old = PidOf; if (-not $old) { throw "$Name is not running; nothing to kill" }
"killing $Name pid $old"
$t0 = Get-Date; Stop-Process -Id $old -Force
$down = $null; $up = $null
while (((Get-Date) - $t0).TotalSeconds -lt 180) {
  Start-Sleep 2
  $u = IsUp; $s = [int]((Get-Date) - $t0).TotalSeconds
  if (-not $u -and -not $down) { $down = $s }
  $n = PidOf
  if ($u -and $n -and $n -ne $old) { $up = $s; break }
}
$r = [ordered]@{ t = $t0.ToString('s'); service = $Name; old_pid = $old; new_pid = (PidOf); seen_down_s = $down; back_s = $up; pass = ($null -ne $up -and $up -le 120) }
Add-Content (Join-Path $logs 'killtests.jsonl') ($r | ConvertTo-Json -Compress)
$r | ConvertTo-Json -Compress
