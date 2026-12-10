# T1 on PRIVATE copy 4399 (whlDir = F:\Programming\_c3lab\whl, stubs only sleep). Every process started here is killed by exact PID.
$node = 'E:\Program Files\nodejs\node.exe'; $here = $PSScriptRoot; $env:MAXB = 420
$lab = 'F:\Programming\_c3lab\whl\Factory\pipelines'
function St($tag) { "--- $tag  $(Get-Date -Format o)"; & $node "$here\lget.js" 4399 /api/factory/status; "live:"; & $node "$here\lget.js" 4321 /api/factory/status }
$started = @()
"=== lookalikes"
$started += Start-Process -PassThru -WindowStyle Hidden powershell -ArgumentList '-NoProfile','-Command','Start-Sleep 60 # supervisor.ps1'
$started += Start-Process -PassThru -WindowStyle Hidden powershell -ArgumentList '-NoProfile','-Command',"Start-Sleep 60; '$lab\supervisor.ps1'"
$started += Start-Process -PassThru -WindowStyle Hidden 'C:\Python312\python.exe' -ArgumentList '-c','"import time;time.sleep(60)"','pipeline.py','run'
$started += Start-Process -PassThru -WindowStyle Hidden 'C:\Python312\python.exe' -ArgumentList '-c','"import time;time.sleep(60)"',"$lab\pipeline.py",'run'
$started += Start-Process -PassThru -WindowStyle Hidden powershell -ArgumentList '-NoProfile','-File',"$lab\supervisor.ps1.bak",'x'
Start-Sleep 6
Get-CimInstance Win32_Process | ? { $_.CommandLine -match 'supervisor\.ps1|pipeline\.py' -and $_.CommandLine -notmatch 'CimInstance' } | % { "proc {0} {1}" -f $_.ProcessId, $_.CommandLine }
St 'lookalikes present (expect lab stopped, live stopped)'
$started | % { Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
Start-Sleep 5
"=== real-shaped supervisor (as start.ps1 builds it: powershell -NoProfile -File <pipelines>\supervisor.ps1)"
$sup = Start-Process -PassThru -WindowStyle Hidden powershell -ArgumentList '-NoProfile','-File',"$lab\supervisor.ps1"
Start-Sleep 6
St 'real-shaped supervisor (expect lab starting)'
"=== real-shaped runner (as supervisor.ps1 builds it: py -3 <pipelines>\pipeline.py run ...) + runs\pid"
$run = Start-Process -PassThru -WindowStyle Hidden 'C:\Python312\python.exe' -ArgumentList "$lab\pipeline.py",'run','--target-tokens','0','--workers','4'
$run.Id | Set-Content "$lab\runs\pid"
Start-Sleep 6
St 'real-shaped supervisor + runner, relay down (expect error, not stopped)'
Stop-Process -Id $run.Id -Force -ErrorAction SilentlyContinue; Stop-Process -Id $sup.Id -Force -ErrorAction SilentlyContinue
Remove-Item "$lab\runs\pid"
Start-Sleep 5
St 'all stubs killed'
