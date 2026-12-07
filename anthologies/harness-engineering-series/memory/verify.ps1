# Re-checks the evidence from the RAW saved files (never from a summary). Exit 0 = every check passes.
# usage: .\verify.ps1 [-Evidence evidence\<timestamp>]   (default: newest folder)
param([string]$Evidence)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $Evidence) { $Evidence = (Get-ChildItem "$here\evidence" -Directory | Sort-Object Name | Select-Object -Last 1).FullName }
elseif (-not [IO.Path]::IsPathRooted($Evidence)) { $Evidence = Join-Path $here $Evidence }

function Raw($label) {
    $f = Get-ChildItem $Evidence -Filter "*_$label.json" | Select-Object -First 1
    if (-not $f) { return $null }
    Get-Content $f.FullName -Raw | ConvertFrom-Json
}
function Texts($r) {  # every string a search/list returned, lower-cased, as one blob
    if (-not $r) { return "<missing>" }
    ($r.response | ConvertTo-Json -Depth 10 -Compress).ToLower()
}
$results = @()
function Check($name, [scriptblock]$test) {
    $ok = $false; $why = ""
    try { $out = & $test; $ok = [bool]$out } catch { $why = $_.Exception.Message }
    $script:results += [pscustomobject]@{ Name = $name; Ok = $ok; Why = $why }
}

Check "01 health answers, extraction model is gpt-oss:20b" { $r = Raw "health"; $r.status -eq 200 -and $r.response.ok -and $r.response.extraction_model -eq "gpt-oss:20b" }
Check "02 no API key -> 401" { (Raw "auth_missing_key").status -eq 401 }
Check "03 wrong API key -> 401" { (Raw "auth_wrong_key").status -eq 401 }
Check "04 wrong Host header -> 403" { (Raw "host_evil").status -eq 403 }
Check "05 bad bot name -> 400" { (Raw "bad_bot_name").status -eq 400 }
Check "06 add: 3 facts to bot A, 2 to bot B, 5 distinct ids" {
    $ids = "a_color", "a_dog", "a_city", "b_cat", "b_fruit" | ForEach-Object { $r = Raw "add_$_"; if ($r.status -ne 200 -or -not $r.response.id) { throw "add_$_ failed" }; $r.response.id }
    ($ids | Select-Object -Unique).Count -eq 5
}
Check "07 cognify both bots, graph has entities" {
    $a = Raw "cognify_a"; $b = Raw "cognify_b"
    $a.status -eq 200 -and $b.status -eq 200 -and $a.response.graph.entities -gt 0 -and $b.response.graph.entities -gt 0
}
Check "08 (c) bot A search finds A's dog fact (chunks)" { (Texts (Raw "a_dog_chunks")) -match "biscuit" }
Check "09 (c) bot A graph answer for color contains 'teal'" { (Texts (Raw "a_color_graph")) -match "teal" }
Check "10 (c) bot B finds its own cat and fruit" { ((Texts (Raw "b_cat_chunks")) -match "pickle") -and ((Texts (Raw "b_fruit_graph")) -match "quince") }
Check "11 (d) NEGATIVE: bot B chunk searches return none of A's facts" {
    $t = "neg_b_dog_chunks", "neg_b_color_chunks", "neg_b_city_chunks" | ForEach-Object { Texts (Raw $_) }
    $blob = $t -join " "
    ($blob.Length -gt 100) -and ($blob -notmatch "biscuit|teal|tromso|maple")
}
Check "12 (d) NEGATIVE: bot B graph answer about A's dog does not say Biscuit" { $t = Texts (Raw "neg_b_dog_graph"); ($t -match '"answer"') -and ($t -notmatch "biscuit|maple") }
Check "13 (d) NEGATIVE: bot A search does not return B's facts" { $t = Texts (Raw "neg_a_cat_chunks"); ($t.Length -gt 50) -and ($t -notmatch "pickle|quince|birch") }
Check "14 (e) never-added fact (passport 88231) not found by chunks or graph" { ((Texts (Raw "never_chunks")) -notmatch "88231") -and ((Texts (Raw "never_graph")) -notmatch "88231") }
Check "15 (f) forget: dog removed (1 item), other bot's forget of A's id refused (404)" { (Raw "forget_a_dog").response.removed -eq 1 -and (Raw "forget_other_bots_item").status -eq 404 }
Check "16 (f) after forget: chunk and graph search no longer return Biscuit" { ((Texts (Raw "after_forget_dog_chunks")) -notmatch "biscuit") -and ((Texts (Raw "after_forget_dog_graph")) -notmatch "biscuit") }
Check "17 (f) after forget: other facts of A still found, list drops the dog id" {
    $ids = Get-Content "$Evidence\ids.json" -Raw | ConvertFrom-Json
    $l = Texts (Raw "list_a_after_forget")
    ((Texts (Raw "after_forget_color_chunks")) -match "teal") -and ($l -notmatch "biscuit") -and ($l -notmatch [regex]::Escape($ids.a_dog)) -and ($l -match "teal")
}
Check "18 (g) restart: service ran as two separate processes with separate logs" {
    (Test-Path "$Evidence\service-1.err.log") -and (Test-Path "$Evidence\service-2.err.log") -and
    ((Get-Content "$Evidence\service-2.err.log" -Raw) -match "Application startup complete")
}
Check "19 (g) after restart: lists keep 2 items for A and 2 for B" { (Raw "post_list_a").response.items.Count -eq 2 -and (Raw "post_list_b").response.items.Count -eq 2 }
Check "20 (g) after restart: A finds teal, B finds Pickle and quince" {
    ((Texts (Raw "post_a_color_chunks")) -match "teal") -and ((Texts (Raw "post_b_cat_chunks")) -match "pickle") -and ((Texts (Raw "post_b_fruit_graph")) -match "quince")
}
Check "21 (g) after restart: forgotten dog still gone, B still blind to A" { ((Texts (Raw "post_a_dog_still_gone")) -notmatch "biscuit") -and ((Texts (Raw "post_neg_b_color")) -notmatch "teal|maple") }
Check "22 data folder listing shows one non-empty graph store (.lbug) per bot, plus sources.json and the relational db" {
    $l = Get-Content "$Evidence\data-listing.txt" -Raw
    (([regex]::Matches($l, "\.lbug\s*$", "Multiline")).Count -ge 2) -and ($l -match "cognee_db") -and ($l -match "sources\.json")
}
Check "23 Cognee's own logs were saved and are not empty" { (Get-ChildItem "$Evidence\cognee-logs" -File | Measure-Object Length -Sum).Sum -gt 1000 }
Check "24 timings saved" { (Get-Content "$Evidence\timings.json" -Raw | ConvertFrom-Json).total_seconds -gt 0 }
Check "25 OpenCode MCP wrapper: 4 tools, remember+search finds oolong, forget empties it" {
    $m = Get-Content "$Evidence\mcp-check.json" -Raw | ConvertFrom-Json
    ($m.tools.Count -eq 4) -and ($m.search -match "oolong") -and ($m.search_after_forget -notmatch "oolong") -and ($m.search_after_forget -match '"results": \[\]')
}

$pass = ($results | Where-Object Ok).Count; $total = $results.Count
foreach ($r in $results) { "{0}  {1} {2}" -f ($(if ($r.Ok) { "PASS" } else { "FAIL" })), $r.Name, $r.Why }
$summary = "$pass of $total checks pass"
$summary
$md = Join-Path $here "EVIDENCE.md"
if (Test-Path $md) {
    $first = (Get-Content $md -TotalCount 1)
    if ($first -ne $summary) { "MISMATCH: EVIDENCE.md first line is '$first' but raw files give '$summary'"; exit 2 }
}
if ($pass -ne $total) { exit 1 }
exit 0

