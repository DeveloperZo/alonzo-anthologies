$lab='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1lab'; $g='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1get.js'
$env:Path="E:\Program Files\nodejs;"+$env:Path; $env:STUDIO_SECRETS_DIR="$lab\secrets"; $env:MAXC=100000
$pipe="C:\c1w\Factory\pipelines"; Remove-Item Env:BODY -EA SilentlyContinue
function St($tag){ $r=(node $g 4587 GET /api/factory/status) -join ''; $j=$r.Substring(4)|ConvertFrom-Json; $pc=($j.checks|?{$_.id -eq 'processes'}); "$tag -> state=$($j.state) why=[$($j.why)] procs=[$($pc.result)]" }
$pids=@()
St 'baseline (no extra processes)'
# lookalikes
$a=Start-Process powershell -ArgumentList '-NoProfile','-Command',"Start-Sleep 600 # supervisor.ps1" -WindowStyle Hidden -PassThru; $pids+=$a.Id
$b=Start-Process powershell -ArgumentList '-NoProfile','-Command',"Start-Sleep 600 # pipeline.py run" -WindowStyle Hidden -PassThru; $pids+=$b.Id
$c=Start-Process powershell -ArgumentList '-NoProfile','-File',"$lab\supervisor.ps1" -WindowStyle Hidden -PassThru; $pids+=$c.Id
Set-Content "$lab\supervisor.ps1" 'Start-Sleep 600'
$c2=Start-Process powershell -ArgumentList '-NoProfile','-File',"$lab\supervisor.ps1" -WindowStyle Hidden -PassThru; $pids+=$c2.Id
Set-Content "$lab\pipeline.py" 'import time; time.sleep(300)'
$py=(Get-Command python -EA SilentlyContinue).Source; "python=$py"
if($py){ $d=Start-Process $py -ArgumentList "$lab\pipeline.py",'run' -WindowStyle Hidden -PassThru; $pids+=$d.Id }
Start-Sleep 6
"lookalike pids: $($pids -join ',')"
Get-CimInstance Win32_Process | ?{ $pids -contains $_.ProcessId } | %{ "  $($_.ProcessId) $($_.CommandLine)" }
St 'lookalikes only'
$pl=(node $g 4587 GET /api/viewport/plaque) -join ''; "plaque probe: $($pl.Substring(0,[Math]::Min(120,$pl.Length)))"
foreach($x in $pids){ Stop-Process -Id $x -Force -EA SilentlyContinue }
Start-Sleep 2
# real-shaped
$s=Start-Process powershell -ArgumentList '-NoProfile','-File',"`"$pipe\supervisor.ps1`"" -WindowStyle Hidden -PassThru
Start-Sleep 6
Get-CimInstance Win32_Process -Filter "ProcessId=$($s.Id)" | %{ "real-shaped supervisor $($_.ProcessId): $($_.CommandLine)" }
St 'real-shaped supervisor'
$r=$null; if($py){ $r=Start-Process $py -ArgumentList "`"$pipe\pipeline.py`"",'run' -WindowStyle Hidden -PassThru; Start-Sleep 6; Get-CimInstance Win32_Process -Filter "ProcessId=$($r.Id)" | %{ "real-shaped runner $($_.ProcessId): $($_.CommandLine)" }; St 'real-shaped supervisor + runner' }
Stop-Process -Id $s.Id -Force -EA SilentlyContinue; if($r){ Stop-Process -Id $r.Id -Force -EA SilentlyContinue }
Start-Sleep 2; St 'after kill'

