param([string]$Path,[string]$Out)
$k=(Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
try{ $r=Invoke-WebRequest -UseBasicParsing -Uri ("http://127.0.0.1:4321"+$Path) -Headers @{'x-studio-key'=$k} -MaximumRedirection 0 -ErrorAction Stop; $c=$r.StatusCode;$b=$r.Content }catch{ $c=[int]$_.Exception.Response.StatusCode; $b=$_.ErrorDetails.Message }
$line="$(Get-Date -Format o) GET $Path -> $c"
if($Out){ Set-Content $Out $b; "$line (saved $Out, $($b.Length) chars)" } else { $line; $b }
