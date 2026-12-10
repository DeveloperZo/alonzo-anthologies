$k = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$P = "F:\Programming\williams-home-library\Factory\pipelines"
$f = Get-ChildItem "$P\out\docs" | Select-Object -First 1
$id = $f.BaseName
$r = Invoke-WebRequest "http://127.0.0.1:4321/api/viewport/factory/output?kind=docs&id=$id" -Headers @{'x-studio-key'=$k} -UseBasicParsing
$j = $r.Content | ConvertFrom-Json
"time " + (Get-Date -f o)
"bytes api=$($j.bytes) file=$($f.Length) textEq=" + ($j.text -eq [IO.File]::ReadAllText($f.FullName))
"file IsReadOnly attr=" + $f.IsReadOnly
