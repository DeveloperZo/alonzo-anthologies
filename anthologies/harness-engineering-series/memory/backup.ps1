# Nightly backup of memory\data into memory\backups\data-YYYYMMDD-HHmm, keeps 7.
# Restore: Stop-ScheduledTask CogneeMemory; stop python on :4477; rename memory\data to data.bad;
#          Copy-Item memory\backups\<chosen> memory\data -Recurse; Start-ScheduledTask CogneeMemory.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$dst = Join-Path $here 'backups'
New-Item -ItemType Directory -Force $dst | Out-Null
$name = 'data-' + (Get-Date -Format 'yyyyMMdd-HHmm')
# robocopy tolerates files held open by the running service (exit codes < 8 are success)
robocopy (Join-Path $here 'data') (Join-Path $dst $name) /E /R:1 /W:1 /NFL /NDL /NJH /NJS | Out-Null
if ($LASTEXITCODE -ge 8) { Add-Content (Join-Path $dst 'backup.log') "$name FAILED $LASTEXITCODE"; exit 1 }
Add-Content (Join-Path $dst 'backup.log') "$name ok"
Get-ChildItem $dst -Directory -Filter 'data-*' | Sort-Object Name -Descending | Select-Object -Skip 7 | Remove-Item -Recurse -Force
exit 0
