param([string]$mode = 'diag', [string]$url = 'http://localhost:53315/index.html', [string]$out = 'D:\treker-dnya\_mob.png')
$c = Get-NetTCPConnection -LocalPort 9333 -State Listen -ErrorAction SilentlyContinue
if ($c) { Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue; Start-Sleep 1 }
python D:\treker-dnya\_mobcdp.py $mode $url $out 2>&1 | Select-Object -Last 4
