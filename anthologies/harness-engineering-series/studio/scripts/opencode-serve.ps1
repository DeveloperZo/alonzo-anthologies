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
# Server auth: OpenCode answers 401 to every route without HTTP Basic auth (user "opencode", this password).
# The password is random, kept in a gitignored file (.tools\), created once, never printed. Studio reads the same file.
# Secret files live outside the repo (%USERPROFILE%\.studio\secrets\). The agent's shells never see the password:
# scripts\opencode-scrub-plugin.js removes it (and the config, which holds the memory key) from every shell env.
$secrets = if ($env:STUDIO_SECRETS_DIR) { $env:STUDIO_SECRETS_DIR } else { Join-Path $env:USERPROFILE '.studio\secrets' }
New-Item -ItemType Directory -Force $secrets | Out-Null
$secretFile = Join-Path $secrets 'opencode-server-password'
if (-not (Test-Path $secretFile) -or -not (Get-Content -Raw $secretFile).Trim()) {
  $bytes = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  [IO.File]::WriteAllText($secretFile, (($bytes | ForEach-Object { $_.ToString('x2') }) -join ''))
}
$env:OPENCODE_SERVER_PASSWORD = (Get-Content -Raw $secretFile).Trim()
Set-Location (Split-Path (Split-Path (Split-Path $studio -Parent) -Parent) -Parent)  # repo root; each request passes its own ?directory=
& "$studio\.tools\node_modules\.bin\opencode.cmd" serve --port $Port --hostname 127.0.0.1 --print-logs --log-level INFO
