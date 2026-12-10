$lab = 'C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB'
$old = [int](Get-Content "$lab\pid.txt")
$c = Get-CimInstance Win32_Process -Filter "ProcessId=$old"
if ($c -and $c.CommandLine -match 'node\.exe" server\.js') { Stop-Process -Id $old -Force }
Start-Sleep 1
$env:STUDIO_DATA = "$lab\data"; $env:STUDIO_SETTINGS = "$lab\settings.json"; $env:STUDIO_BOTS = "$lab\bots"
$env:STUDIO_SECRETS_DIR = "$lab\secrets"; $env:STUDIO_MEMORY_DIR = "$lab\mem"; $env:STUDIO_PORT = '4538'; $env:WHL_ROOT = 'C:\sl'
$env:Path = "E:\Program Files\nodejs;" + $env:Path
$p = Start-Process node -ArgumentList 'server.js' -WorkingDirectory "$lab\studio" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$lab\out.log" -RedirectStandardError "$lab\err.log"
$p.Id | Set-Content "$lab\pid.txt"
"started $($p.Id) $(Get-Date -Format o)"
