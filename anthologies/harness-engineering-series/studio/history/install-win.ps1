# Installs the Viewport history recorder on this PC as a logon task that restarts itself. Idempotent.
# Usage: powershell -File install-win.ps1 [-Port 4390]
# Needs: %USERPROFILE%\.studio\secrets\habanero-api-key, habanero-meter-viewer-key. Makes viewport-history-key if missing.
param([int]$Port = 4390, [string]$Llama = 'http://100.99.221.23:8080', [string]$Meter = 'http://100.99.221.23:8081')
$sec = Join-Path $env:USERPROFILE '.studio\secrets'; $dir = Join-Path $env:USERPROFILE '.studio\history'
New-Item -ItemType Directory -Force $dir, $sec | Out-Null
$k = Join-Path $sec 'viewport-history-key'
if (-not (Test-Path $k)) { $b = New-Object byte[] 24; (New-Object Security.Cryptography.RNGCryptoServiceProvider).GetBytes($b); [IO.File]::WriteAllText($k, (($b | ForEach-Object { $_.ToString('x2') }) -join '')) }
$py = (Get-Command python).Source; $rec = Join-Path $PSScriptRoot 'recorder.py'
$a = "`"$rec`" --llama $Llama --llama-key-file `"$sec\habanero-api-key`" --meter $Meter --meter-key-file `"$sec\habanero-meter-viewer-key`" --dir `"$dir`" --port $Port --serve-key-file `"$k`""
$act = New-ScheduledTaskAction -Execute $py -Argument $a -WorkingDirectory $PSScriptRoot
$trg = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$set = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'StudioViewportHistory' -Action $act -Trigger $trg -Settings $set -Force | Out-Null
Start-ScheduledTask -TaskName 'StudioViewportHistory'
Write-Host "Recorder task installed and started. Data: $dir  Port: 127.0.0.1:$Port"
