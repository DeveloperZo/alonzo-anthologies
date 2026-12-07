# Re-check a demo evidence folder from its raw files. Exit code 1 on any mismatch.
#   powershell -ExecutionPolicy Bypass -File demo\verify.ps1 [-Evidence demo\evidence\<run>] [-Model habaneropowder]
param(
  [string]$Evidence = "",
  [string]$Model = $(if ($env:HOME_LLM_MODEL) { $env:HOME_LLM_MODEL } else { "habaneropowder" })
)
$py = if (Get-Command python -ErrorAction SilentlyContinue) { "python" } else { "py" }
$a = @("$PSScriptRoot\verify.py")
if ($Evidence) { $a += $Evidence }
$a += @("--model", $Model)
& $py @a
exit $LASTEXITCODE
