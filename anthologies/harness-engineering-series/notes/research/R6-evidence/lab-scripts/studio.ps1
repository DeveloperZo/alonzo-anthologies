$env:Path = 'E:\Program Files\nodejs;' + $env:Path
$L = 'C:\Users\awill\.kiro\crew\scratch\34c6c5ff\lab'
$env:STUDIO_DATA = "$L\data"; $env:STUDIO_SETTINGS = "$L\settings.json"; $env:STUDIO_BOTS = "$L\bots"; $env:STUDIO_PORT = '4392'; $env:STUDIO_HOST = '127.0.0.1'
$env:STUDIO_ROOT = "$L\work"; $env:STUDIO_MEMORY_DIR = "$L\nomem"
Set-Location $L
node server.js
