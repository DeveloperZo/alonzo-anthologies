$lab = 'C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB'
$id = (Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 400 # notes -File C:\sl\Factory\pipelines\supervisor.ps1 x').Id
"$id" | Set-Content "$lab\adv2-pids.txt"
$id
