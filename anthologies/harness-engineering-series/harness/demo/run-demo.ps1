# Repeat the whole capability matrix on this machine on four rungs, build the report, and re-check it.
#   powershell -ExecutionPolicy Bypass -File demo\run-demo.ps1 [-Model habaneropowder-64k] [-Rungs D,B,C,A]
# Rungs (same battery each):  A = fake_llama.py (no model, scripted)   B = gpt-oss:20b   C = bonsai-2:27b   D = -Model
# Installs OpenCode 2 into demo\.tools (gitignored) the first time: npm install --prefix demo\.tools @opencode/cli
# Touches nothing global: OpenCode's config and state live in demo\.work; the OpenCode config is project-local.
# Needs: Ollama running, Python 3.9+, Node/npm, git. Creates the Ollama aliases from the Modelfiles here if missing.
param(
  [string]$Model = $(if ($env:HOME_LLM_MODEL) { $env:HOME_LLM_MODEL } else { "habaneropowder-64k" }),
  [int]$Ctx = 65536,
  [string]$Ollama = $(if ($env:OLLAMA_URL) { $env:OLLAMA_URL } else { "http://127.0.0.1:11434" }),
  [string[]]$Rungs = @("D", "B", "C", "A"),
  [string]$LibraryDir = ""
)
$ErrorActionPreference = "Stop"
$demo = $PSScriptRoot
if (-not $LibraryDir) { $LibraryDir = Join-Path $demo "..\..\..\..\..\williams-home-library\mac-studio" }
if (Test-Path "E:\Program Files\nodejs") { $env:Path = "E:\Program Files\nodejs;$env:Path" }
$oc = Join-Path $demo ".tools\node_modules\@opencode\cli\bin\opencode.exe"
if (-not (Test-Path $oc)) {
  Write-Host "== installing OpenCode 2 into $demo\.tools"
  npm install --prefix (Join-Path $demo ".tools") @opencode/cli
}
& $oc --version
function Ensure-Model($name, $file) {
  $have = (ollama list) -match "^$([regex]::Escape($name))[:\s]"
  if (-not $have -and (Test-Path (Join-Path $demo $file))) { ollama create $name -f (Join-Path $demo $file) | Out-Null }
}
Ensure-Model $Model "Modelfile.$Model"
Ensure-Model "hm-rung-b-gptoss" "Modelfile.rung-b-gptoss"
Ensure-Model "hm-rung-c-bonsai27" "Modelfile.rung-c-bonsai27"
$env:HM_PANE_DIR = Join-Path $LibraryDir "ui"
$root = Join-Path $demo ("evidence\" + (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ"))
$plan = @{ "D" = @($Model, $Ctx, $Ollama); "B" = @("hm-rung-b-gptoss", 32768, $Ollama); "C" = @("hm-rung-c-bonsai27", 32768, $Ollama); "A" = @("fake", 65536, "http://127.0.0.1:18080") }
foreach ($r in $Rungs) {
  $m, $c, $u = $plan[$r]
  $fake = $null
  if ($r -eq "A") {
    $fake = Start-Process python -ArgumentList (Join-Path $LibraryDir "rehearsal\fake_llama.py"), "--port", "18080", "--key", "ollama", "--slot-ctx", "65536" -PassThru -WindowStyle Hidden
    Start-Sleep 2
  }
  Write-Host "== rung $r : $m on $u"
  $env:OLLAMA_URL = $u
  python (Join-Path $demo "matrix.py") --model $m --ctx $c --evidence (Join-Path $root $r)
  if ($fake) { Stop-Process -Id $fake.Id -Force }
}
python (Join-Path $demo "report.py") $root
python (Join-Path $demo "verify.py") $root
$code = $LASTEXITCODE
Write-Host "report: $demo\report.html"
exit $code
