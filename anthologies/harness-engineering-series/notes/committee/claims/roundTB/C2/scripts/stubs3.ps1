$lab = 'C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB'
# adversarial lookalikes: full-path text inside a comment, not running the scripts
$ids = @()
$ids += (Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 400 # see C:\sl\Factory\pipelines\pipeline.py run').Id
"$($ids -join ',')" | Set-Content "$lab\adv-pids.txt"
$ids
