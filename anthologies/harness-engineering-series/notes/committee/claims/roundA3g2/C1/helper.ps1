$K=(Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
function SG($path,[switch]$nokey,[switch]$h){ $a=@('-s','--path-as-is','-m','20','-w','\n[HTTP %{http_code}]'); if(-not $nokey){$a+=@('-H',"Cookie: studio_k=$K")}; if($h){$a+='-i'}; $a+="http://127.0.0.1:4321$path"; & curl.exe @a }
