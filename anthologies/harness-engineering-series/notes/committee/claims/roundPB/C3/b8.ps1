cd F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio
foreach($f in 'builder','habanero','opencode-builder','qa-smoke-mlaa3','scribe'){
  $w=git hash-object "bots/$f.json"
  $c=git rev-parse "3a6a3b8:anthologies/harness-engineering-series/studio/bots/$f.json"
  "$f work=$w commit=$c equal=$($w -eq $c)"
}
"diff vs HEAD:"; git diff --stat HEAD -- bots
$api=(& "C:\Users\awill\.kiro\crew\scratch\5987e6df\pbc3\g.ps1" /api/bots | ConvertFrom-Json)
foreach($b in $api){
  $j=Get-Content ("bots\"+$b.id+".json") -Raw | ConvertFrom-Json
  "api $($b.id): name=$($b.name -eq $j.name) tools=$((($b.tools) -join ',') -eq (($j.tools) -join ',')) purpose=$($b.purpose -eq $j.purpose)"
}
"files in bots: " + ((Get-ChildItem bots).Name -join ',')
