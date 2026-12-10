$o = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundOB\C3'
$S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio'
$O2 = $o.Replace('\', '/')
New-Item -ItemType Directory -Force "$o\qa" | Out-Null
foreach ($n in 'render-check', 'orb-check', 'cost-check', 'req-check', 'kbd-check') {
  $t = Get-Content "$S/qa/$n.js" -Raw
  $t = $t -replace "__dirname,\s*'\.\.'", "'$S'"
  $t = $t -replace "'evidence/overnight/", "'$O2/qa/"
  Set-Content "$o\qa\$n.js" $t -Encoding utf8
  "--- $n ---"
  Select-String -Path "$o\qa\$n.js" -Pattern "__dirname|writeFile|\.png|evidence" | ForEach-Object { $_.Line.Substring(0, [Math]::Min(220, $_.Line.Length)) }
}
