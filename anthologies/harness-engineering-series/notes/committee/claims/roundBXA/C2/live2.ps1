$k=(Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim(); $h=@{'x-studio-key'=$k}
$r=Invoke-RestMethod http://127.0.0.1:4321/api/bots -Headers $h
$r | % { "$($_.id) root=[$($_.root)]" }
$b=$r[0].id; "time "+(Get-Date -f o)
foreach($p in 'anthologies/harness-engineering-series/studio/package.json','anthologies/harness-engineering-series/studio/../studio/package.json','anthologies/harness-engineering-series/notes/committee/claims/roundBXA/C2/x','.gitignore','anthologies/harness-engineering-series/README.md'){
  try{ $x=Invoke-WebRequest -UseBasicParsing -Headers $h "http://127.0.0.1:4321/api/file?bot=$b&path=$p"; "$($x.StatusCode) $p len=$($x.Content.Length)" }
  catch{ $s=$_.Exception.Response.GetResponseStream(); $m=(New-Object IO.StreamReader $s).ReadToEnd(); "$([int]$_.Exception.Response.StatusCode) $p $m" } }
