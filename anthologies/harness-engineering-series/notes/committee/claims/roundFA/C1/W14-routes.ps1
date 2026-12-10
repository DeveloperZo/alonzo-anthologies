$k = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
function G($p) {
  try { $r = Invoke-WebRequest ("http://127.0.0.1:4321" + $p) -Headers @{'x-studio-key'=$k} -UseBasicParsing -TimeoutSec 15; "$([int]$r.StatusCode) len=$($r.Content.Length) <- $p"; return $r.Content }
  catch { $c = $_.Exception.Response; "$([int]$c.StatusCode) <- $p" }
}
"time " + (Get-Date -f o)
$null = G '/api/factory/packet?id=M-MONO-016-s1&name=..%5Cx.md'
$null = G '/api/factory/packet?id=M-MONO-016-s1&name=story.md'
$null = G '/api/factory/packet?id=..&name=story.md'
$null = G '/api/factory/packet?id=..%2F..&name=story.md'
$c = G '/api/factory/card?id=m016-local'
$c2 = G '/api/factory/card?id=M-UI-035-c1a1'
if ($c2) { ($c2 | ConvertFrom-Json).PSObject.Properties.Name -join ',' }
# non-GET methods are not sent to live (rule). Method guards read in server.js:677-682.
