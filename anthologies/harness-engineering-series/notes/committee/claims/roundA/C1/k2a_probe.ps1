$sec = "$env:USERPROFILE\.studio\secrets"
$HH = @{ authorization = "Bearer " + (Get-Content "$sec\habanero-api-key" -Raw).Trim() }
$SK = @{ 'x-studio-key' = (Get-Content "$sec\studio-key-4321" -Raw).Trim() }
function Snap {
  $a = Get-Date
  $sl = Invoke-RestMethod http://100.99.221.23:8080/slots -Headers $HH
  $vp = Invoke-RestMethod http://127.0.0.1:4321/api/viewport -Headers $SK
  $mm = (Invoke-WebRequest -UseBasicParsing http://100.99.221.23:8080/metrics -Headers $HH).Content
  [pscustomobject]@{ t = $a; s = $sl; v = $vp; m = $mm }
}
$r = @()
foreach ($i in 1..6) { $r += Snap; Start-Sleep 2 }
foreach ($x in $r) {
  $dec = ($x.s | ForEach-Object { $_.next_token[0].n_decoded }) -join '/'
  $vt = ($x.v.slots | ForEach-Object { "$($_.task):$($_.decoded)" }) -join ' '
  $mp = [regex]::Match($x.m, 'predicted_tokens_seconds ([\d.e+-]+)').Groups[1].Value
  $mr = [regex]::Match($x.m, 'requests_processing ([\d.]+)').Groups[1].Value
  $md = [regex]::Match($x.m, 'requests_deferred ([\d.]+)').Groups[1].Value
  "$($x.t.ToString('HH:mm:ss.f')) vp.tps=$($x.v.tps) vp.nSlots=$($x.v.nSlots) vp.queue=$($x.v.queue.deferred)/$($x.v.queue.processing) metrics.pred_tps=$mp metrics.proc=$mr metrics.def=$md slots.n_decoded=$dec vp=$vt"
}
$a = $r[0]; $b = $r[-1]; $dt = ($b.t - $a.t).TotalSeconds; $d = 0
foreach ($i in 0..3) { if ($a.s[$i].id_task -eq $b.s[$i].id_task) { $d += $b.s[$i].next_token[0].n_decoded - $a.s[$i].next_token[0].n_decoded } }
"independent tok/s from /slots same-task deltas over ${dt}s: $([math]::Round($d / $dt, 1))"
