# Starts the memory service on 127.0.0.1:4477 (override with memory\.env). Ctrl+C stops it.
# The API key is NOT in this folder: it is read from %USERPROFILE%\.studio\secrets\memory-api-key (created once, random)
# and handed to the service in MEMORY_API_KEY. The service refuses to start here without it, so the old dev default
# in settings.py is never used by this launcher.
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$py = Join-Path $here ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { throw "Missing .venv. Run: uv venv --python C:\Python312\python.exe .venv ; uv pip install --python .venv\Scripts\python.exe cognee fastapi uvicorn" }
$secrets = if ($env:STUDIO_SECRETS_DIR) { $env:STUDIO_SECRETS_DIR } else { Join-Path $env:USERPROFILE '.studio\secrets' }
New-Item -ItemType Directory -Force $secrets | Out-Null
$keyFile = Join-Path $secrets 'memory-api-key'
if (-not (Test-Path $keyFile) -or -not (Get-Content -Raw $keyFile).Trim()) {
  $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  [IO.File]::WriteAllText($keyFile, (($b | ForEach-Object { $_.ToString('x2') }) -join ''))
}
$env:MEMORY_API_KEY = (Get-Content -Raw $keyFile).Trim()
if ($env:MEMORY_API_KEY.Length -lt 32) { throw "memory key in $keyFile is too short" }
Set-Location $here
& $py service.py
