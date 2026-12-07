# Fresh evidence run: wipes data\, starts the service, runs checks, restarts it, re-checks.
# Saves raw requests/responses, Cognee logs, data listing and timings under evidence\<timestamp>\.
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here
$py = Join-Path $here ".venv\Scripts\python.exe"
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$ev = Join-Path $here "evidence\$ts"
New-Item -ItemType Directory -Force $ev | Out-Null
$env:PYTHONUNBUFFERED = "1"

function Stop-Svc {
    Get-NetTCPConnection -LocalPort 4477 -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    Start-Sleep 3
}
function Start-Svc($tag) {
    Start-Process -FilePath $py -ArgumentList "service.py" -RedirectStandardOutput "$ev\service-$tag.out.log" `
        -RedirectStandardError "$ev\service-$tag.err.log" -WindowStyle Hidden
    for ($i = 0; $i -lt 90; $i++) {
        Start-Sleep 2
        try { Invoke-RestMethod http://127.0.0.1:4477/health | Out-Null; return } catch {}
    }
    throw "service did not start"
}

Stop-Svc
if (Test-Path data) { cmd /c "subst M: /d 2>nul" | Out-Null; Remove-Item data -Recurse -Force }
$t0 = Get-Date
Start-Svc "1"
& $py run_evidence.py pre $ev 2>&1 | Tee-Object "$ev\runner-pre.log"

Stop-Svc
$t1 = Get-Date
Start-Svc "2"
$restartSecs = [int]((Get-Date) - $t1).TotalSeconds
& $py run_evidence.py post $ev 2>&1 | Tee-Object "$ev\runner-post.log"

# data folder listing with sizes
Get-ChildItem data -Recurse -File | Sort-Object FullName |
    ForEach-Object { "{0,12}  {1}" -f $_.Length, $_.FullName.Substring($here.Length + 1) } |
    Set-Content "$ev\data-listing.txt"
# Cognee's own logs
New-Item -ItemType Directory -Force "$ev\cognee-logs" | Out-Null
Get-ChildItem data\logs -File -ErrorAction SilentlyContinue | Copy-Item -Destination "$ev\cognee-logs"
@{ started = $t0.ToString("o"); finished = (Get-Date).ToString("o"); total_seconds = [int]((Get-Date) - $t0).TotalSeconds;
   restart_ready_seconds = $restartSecs } | ConvertTo-Json | Set-Content "$ev\timings.json"
Write-Host "evidence: $ev"
