$e = 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\notes\committee\claims\roundB\C1'
$sk = (Get-Content "$env:USERPROFILE\.studio\secrets\studio-key-4321" -Raw).Trim()
$o = @("read at $(Get-Date -Format o)")
$o += "header x-studio-key: HTTP " + (curl.exe -s -o NUL -w "%{http_code}" -H "x-studio-key: $sk" http://127.0.0.1:4321/api/viewport)
$o += "cookie studio_k: HTTP " + (curl.exe -s -o NUL -w "%{http_code}" -H "Cookie: studio_k=$sk" http://127.0.0.1:4321/api/viewport)
$o += "no key (control): HTTP " + (curl.exe -s -o NUL -w "%{http_code}" http://127.0.0.1:4321/api/viewport)
$hd = curl.exe -s -D - -o NUL "http://127.0.0.1:4321/login?k=$sk"
$o += ($hd | ForEach-Object { $_ -replace [regex]::Escape($sk), '<KEY>' })
$o += "bad login (control, expect 403): HTTP " + (curl.exe -s -o NUL -w "%{http_code}" "http://127.0.0.1:4321/login?k=$('0' * 48)")
$o += (Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ForEach-Object { "node pid $($_.ProcessId) parent $($_.ParentProcessId) started $($_.CreationDate.ToString('o'))" })
$o | Set-Content "$e\K1B-evidence2.txt"
$o
