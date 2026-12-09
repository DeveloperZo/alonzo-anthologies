# Restart Studio through its scheduled task: stop the task, end every leftover Studio server process, start the task again.
# Only node processes whose command line mentions server.js and not KiroCrew are touched.
Stop-ScheduledTask -TaskName StudioServer
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'server.js' -and $_.CommandLine -notmatch 'KiroCrew' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Sleep -Seconds 3
Start-ScheduledTask -TaskName StudioServer
