# Starts the memory service on 127.0.0.1:4477 (override with memory\.env). Ctrl+C stops it.
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$py = Join-Path $here ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { throw "Missing .venv. Run: uv venv --python C:\Python312\python.exe .venv ; uv pip install --python .venv\Scripts\python.exe cognee fastapi uvicorn" }
Set-Location $here
& $py service.py

