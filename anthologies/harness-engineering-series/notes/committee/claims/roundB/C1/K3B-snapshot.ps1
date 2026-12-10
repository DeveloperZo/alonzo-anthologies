param($tag)
$u=Get-Content 'F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl'|%{$_|ConvertFrom-Json}
$raw=(Invoke-WebRequest http://127.0.0.1:8099/api -UseBasicParsing).Content; $m=$raw|ConvertFrom-Json
$cut=[DateTimeOffset]::Parse($m.now).ToUnixTimeSeconds()
$s=$u|?{$_.t1 -le $cut+0.99}
[pscustomobject]@{tag=$tag;meter_now=$m.now;meter_factory=$m.by_caller_all.factory;meter_studio=$m.by_caller_all.studio;meter_direct=$m.direct.all_time;meter_total=$m.all_time;usage_rows=$s.Count;usage_prompt=($s|measure prompt -Sum).Sum;usage_completion=($s|measure completion -Sum).Sum}|ConvertTo-Json -Depth 4 -Compress
