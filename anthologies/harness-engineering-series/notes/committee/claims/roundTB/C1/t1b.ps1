$lab='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1lab'; $g='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1get.js'
$env:Path="E:\Program Files\nodejs;"+$env:Path; $env:STUDIO_SECRETS_DIR="$lab\secrets"; $env:MAXC=100000
$pipe="C:\c1w\Factory\pipelines"
function St($tag){ $r=(node $g 4587 GET /api/factory/status) -join ''; $j=$r.Substring(4)|ConvertFrom-Json; $pc=($j.checks|?{$_.id -eq 'processes'}); "$tag -> state=$($j.state) why=[$($j.why)] procs=[$($pc.result)]" }
Get-CimInstance Win32_Process -Filter "Name='powershell.exe' or Name='python.exe'" | ?{ $_.CommandLine -match 'c1w' } | %{ Stop-Process -Id $_.ProcessId -Force }   # leftovers of t1 (c1w path only)
if(Get-NetTCPConnection -LocalPort 4000 -State Listen -EA SilentlyContinue){ "port 4000 busy, abort"; exit }
$relay=Start-Process node -ArgumentList '-e',"require('http').createServer((q,r)=>{r.writeHead(200);r.end('ok')}).listen(4000,'127.0.0.1')" -WindowStyle Hidden -PassThru
$s=Start-Process powershell -ArgumentList '-NoProfile','-File',"$pipe\supervisor.ps1" -WindowStyle Hidden -PassThru
$r=Start-Process 'C:\Python312\python.exe' -ArgumentList "`"$pipe\pipeline.py`"",'run' -WindowStyle Hidden -PassThru
Set-Content "$pipe\runs\pid" $r.Id
Start-Sleep 7
St 'real-shaped supervisor + runner + pid file + relay stub'
$pids=@($relay.Id,$s.Id,$r.Id); "private pids: $($pids -join ',')"
# lookalikes now alongside nothing else
foreach($x in $pids){ Stop-Process -Id $x -Force -EA SilentlyContinue }
Remove-Item "$pipe\runs\pid"
Start-Sleep 7
St 'after kill (cache expired)'
if(Get-NetTCPConnection -LocalPort 4000 -State Listen -EA SilentlyContinue){ "4000 STILL LISTENING" } else { "4000 free" }
