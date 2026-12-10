$lab='C:\Users\awill\.kiro\crew\scratch\5987e6df\labYA_C2'; $p="C:\w10\Factory\pipelines"
$k=(Get-Content "$lab\secrets\studio-key-7811").Trim(); $h=@{'x-studio-key'=$k}
$log="F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundYA\C2\Y1-lab-log.txt"
function St($label){ Start-Sleep 5; $r=Invoke-RestMethod -Headers $h http://127.0.0.1:7811/api/factory/status; $l="$(Get-Date -Format o) [$label] state=$($r.state) why=$($r.why)"; $l | Tee-Object -Append $log; ($r.checks | ?{$_.id -eq 'processes'}).result | Tee-Object -Append $log }
$pids=@()
"--- Y1 lab (private copy port 7811, fake root $p) ---" | Tee-Object $log
St 'baseline no processes'
# lookalikes
$a=Start-Process python -ArgumentList '-c','"import time;time.sleep(300)"','pipeline.py','run' -PassThru -WindowStyle Hidden; $pids+=$a.Id
$b=Start-Process powershell -ArgumentList '-NoProfile','-Command','"Start-Sleep 300 # supervisor.ps1"' -PassThru -WindowStyle Hidden; $pids+=$b.Id
$c=Start-Process powershell -ArgumentList '-NoProfile','-File',"$lab\supervisor.ps1" -PassThru -WindowStyle Hidden  # wrong dir, file may not exist -> exits; keep for cmdline shape only
"lookalike pids: $($pids -join ',')" | Tee-Object -Append $log
St 'lookalikes only (python -c ... pipeline.py run ; powershell -Command ... supervisor.ps1)'
# real-shaped supervisor exactly as start.ps1 builds it
$s=Start-Process powershell -WindowStyle Hidden -ArgumentList "-NoProfile","-File","$p\supervisor.ps1" -PassThru; $pids+=$s.Id
"real-shaped supervisor pid $($s.Id)" | Tee-Object -Append $log
St 'real-shaped supervisor only'
# real-shaped runner as supervisor.ps1 builds it: py -3 "<p>\pipeline.py" run --target-tokens 0 --workers 4
$r=Start-Process py -ArgumentList '-3',"`"$p\pipeline.py`"",'run','--target-tokens','0','--workers','4' -PassThru -WindowStyle Hidden; $pids+=$r.Id
Start-Sleep 2
$py=Get-CimInstance Win32_Process -Filter "Name='python.exe'" | ?{$_.CommandLine -like '*w10*pipeline.py*'}
"runner python pids: " + (($py | %{$_.ProcessId}) -join ',') + " cmd: " + ($py | select -First 1).CommandLine | Tee-Object -Append $log
$pids += ($py | %{$_.ProcessId})
Set-Content "$p\runs\pid" (($py | select -First 1).ProcessId)
St 'real-shaped runner + supervisor, pidfile=runner, relay DOWN'
# relay stub on 4000
$rl=Start-Process node -ArgumentList '-e','"require(\"http\").createServer((q,s)=>{s.end(\"ok\")}).listen(4000,\"127.0.0.1\")"' -PassThru -WindowStyle Hidden; $pids+=$rl.Id
Start-Sleep 2
St 'real-shaped runner + supervisor, pidfile=runner, relay STUB up'
Set-Content "$p\runs\pid" "999999"
St 'same but pidfile points to dead pid'
"all pids: $($pids -join ',')" | Tee-Object -Append $log
$pids | Set-Content "$lab\y1pids.txt"

