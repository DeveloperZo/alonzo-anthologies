$g="C:\Users\awill\.kiro\crew\scratch\5987e6df\pbc3\g.ps1"
$start=Get-Date; "wait start "+$start.ToString('o')
while(((Get-Date)-$start).TotalMinutes -lt 10){
  $ids=@((& $g /api/bots | ConvertFrom-Json) | % { $_.id }) | ? { $_ -like 'test-*' }
  if(-not $ids){ "clear at "+(Get-Date).ToString('o'); exit 0 }
  Start-Sleep 20
}
"still present at "+(Get-Date).ToString('o')+": "+($ids -join ',')
exit 1
