# C7 check: Studio per-slot tps vs habanero /slots n_decoded rate. Reads keys from secrets at run time; never prints or stores them.
$E = $PSScriptRoot; $sec = "$env:USERPROFILE\.studio\secrets"
$sk = (Get-Content "$sec\studio-key-4321" -Raw).Trim(); $hk = (Get-Content "$sec\habanero-api-key" -Raw).Trim()
$HH = @{authorization = "Bearer $hk"}; $SH = @{'x-studio-key' = $sk}
$log = @()
for ($i = 0; $i -lt 24; $i++) {
  $t0 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $hs = (Invoke-WebRequest 'http://100.99.221.23:8080/slots' -Headers $HH -UseBasicParsing).Content | ConvertFrom-Json
  $t1 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $v = (Invoke-WebRequest 'http://127.0.0.1:4321/api/viewport' -Headers $SH -UseBasicParsing).Content | ConvertFrom-Json
  $hab = @($hs | ForEach-Object { $nt = $_.next_token; if ($nt -is [array]) { $nt = $nt[0] }; [pscustomobject]@{id = $_.id; busy = $_.is_processing; dec = $nt.n_decoded; task = $_.id_task} })
  $stu = @($v.slots | ForEach-Object { [pscustomobject]@{id = $_.id; tps = $_.tps; dec = $_.decoded; task = $_.task} })
  $log += [pscustomobject]@{t = ($t0 + $t1) / 2; hab = $hab; stu = $stu}
  Start-Sleep -Milliseconds 700
}
$log | ConvertTo-Json -Depth 6 | Out-File "$E\c7-samples.json"
$rows = @()
for ($k = 3; $k -lt $log.Count; $k++) { foreach ($id in 0..3) {
  $a = $log[$k-3].hab | Where-Object { $_.id -eq $id }; $b = $log[$k].hab | Where-Object { $_.id -eq $id }; $s = $log[$k].stu | Where-Object { $_.id -eq $id }
  if ($a.task -eq $b.task -and $b.busy -and $a.dec -gt 0) {
    $r = ($b.dec - $a.dec) / (($log[$k].t - $log[$k-3].t) / 1000)
    $rows += [pscustomobject]@{k = $k; id = $id; hab = [math]::Round($r, 1); stu = $s.tps; errpct = [math]::Round(100 * ($s.tps - $r) / [math]::Max($r, 0.1), 1)}
  } } }
$rows | Out-File "$E\c7-compare.txt"
$rows | Format-Table -AutoSize | Out-String
"n=$($rows.Count) maxabs=" + (($rows | ForEach-Object { [math]::Abs($_.errpct) } | Measure-Object -Maximum).Maximum) + " over15=" + @($rows | Where-Object { [math]::Abs($_.errpct) -gt 15 }).Count
"t=$(Get-Date -Format o)"
