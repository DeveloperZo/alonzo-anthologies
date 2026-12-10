param([string]$Mode)
$lab = 'C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB'
$pipe = "C:\sl\Factory\pipelines"
New-Item -ItemType Directory -Force $pipe | Out-Null
Set-Content "$pipe\supervisor.ps1" 'Start-Sleep 300'
if ($Mode -eq 'lookalike') {
  $a = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 240 # supervisor.ps1'
  $b = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 240 # pipeline.py run'
  $c = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', "Start-Sleep 240 # other\supervisor.ps1 and pipeline.py run"
  "$($a.Id),$($b.Id),$($c.Id)" | Set-Content "$lab\lookalike-pids.txt"
}
if ($Mode -eq 'real') {
  $a = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-File', "$pipe\supervisor.ps1"
  $a.Id | Set-Content "$lab\real-pids.txt"
}
Get-Content "$lab\*-pids.txt"

