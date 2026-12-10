param([string]$p,[string]$out)
$k=(Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$h=@{'x-studio-key'=$k}
$t=Get-Date -f o
try{$r=Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:4321$p" -Headers $h -TimeoutSec 30;$c=$r.StatusCode;$b=$r.Content}catch{$c=[int]$_.Exception.Response.StatusCode;$b=$_.ErrorDetails.Message}
if($out){Set-Content -Path $out -Value $b -Encoding utf8}
"$t GET $p -> $c  bytes=$($b.Length)"
