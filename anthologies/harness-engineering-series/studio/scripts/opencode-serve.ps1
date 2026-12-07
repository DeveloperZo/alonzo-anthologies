# Starts a local OpenCode server for Studio's 'opencode' engine. All state stays under studio\.tools\opencode-home.
# The OpenCode provider config is built from Studio's own settings (baseUrl, model) and passed inline,
# so changing the base URL in Studio settings is the only thing needed to point it at habanero.
param([int]$Port = 4400, [string]$Settings = '')
$studio = Split-Path $PSScriptRoot -Parent
$home2 = Join-Path $studio '.tools\opencode-home'
New-Item -ItemType Directory -Force "$home2\data","$home2\config","$home2\cache","$home2\state" | Out-Null
$env:Path = "E:\Program Files\nodejs;" + $env:Path
$env:XDG_DATA_HOME = "$home2\data"; $env:XDG_CONFIG_HOME = "$home2\config"; $env:XDG_CACHE_HOME = "$home2\cache"; $env:XDG_STATE_HOME = "$home2\state"
$st = @{ baseUrl = 'http://127.0.0.1:11434'; model = 'habaneropowder-64k'; ctx = 65536 }
$sf = if ($Settings) { $Settings } else { Join-Path $studio 'settings.json' }
if (Test-Path $sf) { $j = Get-Content -Raw $sf | ConvertFrom-Json; if ($j.baseUrl) { $st.baseUrl = $j.baseUrl }; if ($j.opencodeModel) { $st.model = $j.opencodeModel }; if ($j.opencodeCtx) { $st.ctx = $j.opencodeCtx } }
$cfg = @{
  '$schema' = 'https://opencode.ai/config.json'; model = "ollama/$($st.model)"; autoupdate = $false; share = 'disabled'
  provider = @{ ollama = @{ npm = '@ai-sdk/openai-compatible'; name = 'Ollama (Studio)'; options = @{ baseURL = ($st.baseUrl.TrimEnd('/') + '/v1') }
    models = @{ $st.model = @{ name = $st.model; tool_call = $true; limit = @{ context = $st.ctx; output = 4096 } } } } }
  permission = @{ edit = 'ask'; bash = 'ask' }
}
$env:OPENCODE_CONFIG_CONTENT = ($cfg | ConvertTo-Json -Depth 10 -Compress)
Set-Location (Split-Path (Split-Path (Split-Path $studio -Parent) -Parent) -Parent)  # repo root; each request passes its own ?directory=
& "$studio\.tools\node_modules\.bin\opencode.cmd" serve --port $Port --hostname 127.0.0.1
