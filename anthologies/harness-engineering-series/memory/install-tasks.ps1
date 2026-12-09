# Registers CogneeMemory (logon, restart on failure) and CogneeBackup (daily 03:30). Undo: Unregister-ScheduledTask CogneeMemory,CogneeBackup -Confirm:$false
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$ps = 'powershell.exe'
$set = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$a1 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -File `"$here\run-service.ps1`"" -WorkingDirectory $here
Register-ScheduledTask -TaskName CogneeMemory -Action $a1 -Trigger (New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME) -Settings $set -Force | Out-Null
$a2 = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -WindowStyle Hidden -File `"$here\backup.ps1`"" -WorkingDirectory $here
Register-ScheduledTask -TaskName CogneeBackup -Action $a2 -Trigger (New-ScheduledTaskTrigger -Daily -At 3:30am) -Settings (New-ScheduledTaskSettingsSet -StartWhenAvailable) -Force | Out-Null
