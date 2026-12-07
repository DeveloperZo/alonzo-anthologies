# Starts the OpenCode server that is Studio's engine. All OpenCode state stays under studio\.tools\opencode-home.
# The config (provider from Studio's baseUrl, per-bot Studio + Cognee MCP servers) is built by scripts\opencode-config.js
# and passed inline, so changing the base URL in Studio settings is the only thing needed to point it at habanero.
# OpenCode reads the config at start: restart this after adding a bot so the new bot gets its MCP servers.
param([int]$Port = 4400, [string]$Settings = '', [string]$Bots = '')
$studio = Split-Path $PSScriptRoot -Parent
$home2 = Join-Path $studio '.tools\opencode-home'
New-Item -ItemType Directory -Force "$home2\data","$home2\config","$home2\cache","$home2\state" | Out-Null
$env:Path = "E:\Program Files\nodejs;" + $env:Path
$env:XDG_DATA_HOME = "$home2\data"; $env:XDG_CONFIG_HOME = "$home2\config"; $env:XDG_CACHE_HOME = "$home2\cache"; $env:XDG_STATE_HOME = "$home2\state"
$sf = if ($Settings) { $Settings } else { Join-Path $studio 'settings.json' }
$bd = if ($Bots) { $Bots } else { Join-Path $studio 'bots' }
$env:OPENCODE_CONFIG_CONTENT = (& node (Join-Path $studio 'scripts\opencode-config.js') $sf $bd)
Set-Location (Split-Path (Split-Path (Split-Path $studio -Parent) -Parent) -Parent)  # repo root; each request passes its own ?directory=
& "$studio\.tools\node_modules\.bin\opencode.cmd" serve --port $Port --hostname 127.0.0.1 --print-logs --log-level INFO
