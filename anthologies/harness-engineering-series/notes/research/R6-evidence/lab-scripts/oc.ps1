$env:Path = 'E:\Program Files\nodejs;' + $env:Path
$L = 'C:\Users\awill\.kiro\crew\scratch\34c6c5ff\lab'
$env:XDG_DATA_HOME = "$L\ochome\data"; $env:XDG_CONFIG_HOME = "$L\ochome\config"; $env:XDG_CACHE_HOME = "$L\ochome\cache"; $env:XDG_STATE_HOME = "$L\ochome\state"
$env:OPENCODE_CONFIG_CONTENT = (& node "$L\scripts\opencode-config.js" "$L\settings.json" "$L\bots")
Set-Location "$L\work"
& 'F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\.tools\node_modules\opencode-ai\bin\opencode.exe' serve --port 4492 --hostname 127.0.0.1 --print-logs --log-level INFO
