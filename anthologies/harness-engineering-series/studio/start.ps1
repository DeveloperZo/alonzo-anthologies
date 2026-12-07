param([int]$Port = 4321)
$env:Path = "E:\Program Files\nodejs;" + $env:Path
Set-Location $PSScriptRoot
$env:STUDIO_PORT = $Port
Write-Host "Studio: http://127.0.0.1:$Port"
node server.js
