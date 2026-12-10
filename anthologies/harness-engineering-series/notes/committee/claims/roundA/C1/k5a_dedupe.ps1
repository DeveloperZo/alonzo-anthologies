$h = "$env:USERPROFILE\.studio\history"
$to = 1796783044
$loc = Get-Content "$h\requests-2026-12-08.jsonl" | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.t1 -lt $to }
$u = $loc | Group-Object id | ForEach-Object { $_.Group[-1] }
"unique(last record per id) n=$($u.Count) prompt=$(($u | Measure-Object prompt -Sum).Sum) gen=$(($u | Measure-Object gen -Sum).Sum)"
$u | Group-Object src | ForEach-Object { "  src $($_.Name): $($_.Count)" }
$u | Group-Object how | ForEach-Object { "  how $($_.Name): $($_.Count)" }
"lines in file: $((Get-Content "$h\requests-2026-12-08.jsonl").Count)"
"recorder-side totals: n=663 prompt=1693265 gen=699374 (K5A_out.txt)"
