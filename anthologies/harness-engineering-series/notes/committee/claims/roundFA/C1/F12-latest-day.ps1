$FR = "F:\Programming\williams-home-library\Factory"
$out = @()
foreach ($root in "$FR\runs", "$FR\smoke\root\runs") {
  foreach ($dir in (Get-ChildItem $root -Directory)) {
    $f = "$($dir.FullName)\result.json"
    if (-not (Test-Path $f)) { continue }
    $j = Get-Content $f -Raw | ConvertFrom-Json
    $fin = $j.finished; $d = $null
    if ($fin -is [string]) { $d = ([DateTimeOffset]::Parse($fin)).ToLocalTime().ToString('yyyy-MM-dd') }
    elseif ($fin) { $d = ([DateTimeOffset]::FromUnixTimeSeconds([long]$fin)).ToLocalTime().ToString('yyyy-MM-dd') }
    $out += [pscustomobject]@{ id = $dir.Name; d = $d; o = $j.outcome; fin = $fin }
  }
}
$out | Group-Object d | Sort-Object Name | Select-Object -Last 5 | ForEach-Object { $_.Name + " n=" + $_.Count + " " + (($_.Group | ForEach-Object { $_.id + ':' + $_.o }) -join ',') }
