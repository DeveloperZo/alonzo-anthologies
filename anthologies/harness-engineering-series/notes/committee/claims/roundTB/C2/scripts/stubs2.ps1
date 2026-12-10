$lab = 'C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB'
$ids = @()
# plain lookalikes (short names)
$ids += (Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 400 # supervisor.ps1').Id
$ids += (Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 400 # pipeline.py run').Id
"$($ids -join ',')" | Set-Content "$lab\lookalike-pids.txt"
$ids
