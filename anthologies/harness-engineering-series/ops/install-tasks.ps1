# Registers OpenCodeServe, HomeRelay, HomeWatchdog and gives StudioServer restart-on-failure.
# Undo: Unregister-ScheduledTask OpenCodeServe,HomeRelay,HomeWatchdog -Confirm:$false  (running services keep running until stopped)
$ops = $PSScriptRoot
$studio = Join-Path (Split-Path $ops -Parent) 'studio'
$set = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$logon = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
function Guarded($name, $port, $file, $sargs) {
  $a = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -WindowStyle Hidden -File `"$ops\run-guarded.ps1`" -Name $name -Port $port -File `"$file`" -ScriptArgs `"$sargs`""
  Register-ScheduledTask -TaskName $name -Action $a -Trigger $logon -Settings $set -Force | Out-Null
}
Guarded 'OpenCodeServe' 4400 "$studio\scripts\opencode-serve.ps1" '-Port 4400'
Guarded 'HomeRelay' 4000 "$ops\start-relay-stamped.ps1" ''   # timestamped log; the plain script is F:\Programming\williams-home-library\Factory\relay\start-relay.ps1 (undo: swap the path back)
Guarded 'MeterView' 8099 "$ops\start-meter-view.ps1" ''
# Watchdog every minute
$w = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -WindowStyle Hidden -File `"$ops\watchdog.ps1`""
$tr = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName HomeWatchdog -Action $w -Trigger $tr -Settings (New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 2)) -Force | Out-Null
# StudioServer: keep its action and trigger, only change settings
$t = Get-ScheduledTask StudioServer
Set-ScheduledTask -TaskName StudioServer -Settings $set | Out-Null
