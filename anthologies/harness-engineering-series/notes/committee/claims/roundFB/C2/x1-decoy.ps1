# Reproduces Studio's process query (viewport.js factoryTab) against a harmless decoy. Does not touch Studio or Factory.
$decoy = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-Command','Start-Sleep 25  # python pipeline.py run --workers 4 ; supervisor.ps1'
Start-Sleep 3
$j = Get-CimInstance Win32_Process -Filter "Name='powershell.exe' or Name='python.exe' or Name='py.exe' or Name='pythonw.exe'" | Where-Object { $_.CommandLine -match 'supervisor\.ps1|pipeline\.py' } | ForEach-Object { [pscustomobject]@{ pid=$_.ProcessId; cmd=$_.CommandLine } }
foreach ($p in @($j)) {
  $c = ($p.cmd -replace '\s+',' ')
  if ($c.Length -gt 160) { $c = $c.Substring(0,160) }
  $isSup = $c -match 'supervisor\.ps1'; $isRun = $c -match 'pipeline\.py"?\s+run\b'
  "pid=$($p.pid) sup=$isSup run=$isRun cmd=$c"
}
"decoy pid = $($decoy.Id)"
Stop-Process -Id $decoy.Id -Force -ErrorAction SilentlyContinue
