$L="$env:KIROCREW_SCRATCH\c1lab"; $R="C:\Users\awill\workplace\c1fakeroot1"; $k=(Get-Content $L\secrets\studio-key-4391).Trim(); $P="$R\Factory\pipelines"; $out=@()
$base="http://localhost:4391"
function St($label){ Start-Sleep 5.5; $r=Invoke-RestMethod "$base/api/factory/status" -Headers @{'x-studio-key'=$k}; $pc=($r.checks|?{$_.id -eq 'processes'}); $pf=($r.checks|?{$_.id -eq 'pidfile'})
  $o=[pscustomobject]@{at=(Get-Date -f o);case=$label;state=$r.state;why=$r.why;processes=$pc.result;sup_cmd=($pc.evidence.supervisor|%{$_.cmd}) -join ' || ';run_cmd=($pc.evidence.runner|%{$_.cmd}) -join ' || ';pidfile=$pf.result;relay=(($r.checks|?{$_.id -eq 'relay'}).result)}; $script:out += $o
  Write-Host ("{0} | {1} | {2} | {3}" -f $o.at,$label,$o.state,$o.processes); Write-Host ("   " + $o.why + " | relay: " + $o.relay) }
function Mine($m){ Get-CimInstance Win32_Process -Filter "Name='powershell.exe' or Name='python.exe'" | ?{ $_.CommandLine -match [regex]::Escape($m) -and $_.CommandLine -notmatch 'Get-CimInstance' -and $_.ProcessId -ne $PID } }
function KillMine($m){ Mine $m | %{ Stop-Process -Id $_.ProcessId -Force -ea 0; Write-Host "  killed $($_.ProcessId)" } }
St 'baseline: nothing running'
New-Item -ItemType Directory -Force "$L\decoy" | Out-Null; Set-Content "$L\decoy\supervisor.ps1" 'Start-Sleep 300'; Set-Content "$L\decoy\pipeline.py" 'import time;time.sleep(300)'
$null=Start-Process python -ArgumentList '-c','"import time;time.sleep(300)"','pipeline.py','run','c1mark' -WindowStyle Hidden
$null=Start-Process powershell -ArgumentList '-NoProfile','-Command','"Start-Sleep 300 # supervisor.ps1 c1mark"' -WindowStyle Hidden
$null=Start-Process powershell -ArgumentList '-NoProfile','-File',"$L\decoy\supervisor.ps1" -WindowStyle Hidden
$null=Start-Process python -ArgumentList "$L\decoy\pipeline.py",'run' -WindowStyle Hidden
Start-Sleep 1; Mine 'c1mark' | %{ Write-Host "  lookalike pid $($_.ProcessId): $($_.CommandLine)" }; Mine '\c1lab\decoy\' | %{ Write-Host "  lookalike pid $($_.ProcessId): $($_.CommandLine)" }
St 'LOOKALIKES ONLY (4 of them)'
KillMine 'c1mark'; KillMine '\c1lab\decoy\'
St 'lookalikes killed'
$null=Start-Process powershell -ArgumentList '-NoProfile','-File',"$P\supervisor.ps1" -WindowStyle Hidden
St 'REAL-shape supervisor (start.ps1 form) alone'
Mine 'c1fakeroot1' | %{ Write-Host "  real-shape pid $($_.ProcessId) len=$($_.CommandLine.Length): $($_.CommandLine)" }
KillMine 'c1fakeroot1'
$null=Start-Process python -ArgumentList "$P\pipeline.py",'run','--target-tokens','0','--workers','4' -WindowStyle Hidden
St 'REAL-shape runner, no runs\pid'
$rp=(Mine 'c1fakeroot1')[0].ProcessId; New-Item -ItemType Directory -Force "$P\runs"|Out-Null; Set-Content "$P\runs\pid" "$rp" -NoNewline
St "REAL-shape runner + runs\pid=$rp (alive, equal)"
Set-Content "$P\runs\pid" "99999" -NoNewline
St 'REAL-shape runner + runs\pid=99999 (not that runner)'
KillMine 'c1fakeroot1'; Remove-Item "$P\runs" -Recurse -Force
St 'real-shape all killed'
$out|ConvertTo-Json|Set-Content "$L\y1-phase2.json"
