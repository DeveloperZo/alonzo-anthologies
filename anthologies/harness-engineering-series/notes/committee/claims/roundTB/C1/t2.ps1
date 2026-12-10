$lab='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1lab'; $g='C:\Users\awill\.kiro\crew\scratch\5987e6df\c1get.js'
$env:Path="E:\Program Files\nodejs;"+$env:Path; $env:STUDIO_SECRETS_DIR="$lab\secrets"
$P=4587
$cases=@(
 @('malformed','{bad','application/json'),
 @('null','null','application/json'),
 @('textplain-valid-json','{"confirm":"start"}','text/plain'),
 @('form','confirm=start','application/x-www-form-urlencoded'),
 @('empty-body','','application/json'),
 @('no-confirm','{}','application/json'),
 @('wrong-confirm','{"confirm":"stop"}','application/json'),
 @('array','[1]','application/json'),
 @('string','"start"','application/json'),
 @('number','5','application/json')
)
foreach($w in 'start','stop'){ foreach($c in $cases){ $env:BODY=$c[1]; $r=(node $g $P POST /api/factory/$w x $c[2]) -join ' '; "$w $($c[0]): $r" } }
"--- stub ran markers (must be absent):"; Test-Path "$lab\STUB_START_RAN.txt"; Test-Path "$lab\STUB_STOP_RAN.txt"
"--- control log:"; Get-Content "$lab\data\factory-control.jsonl"

