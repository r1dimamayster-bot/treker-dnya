$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$stamp = Get-Random
$prof = "C:\Users\mayst\AppData\Local\Temp\dtc$stamp"
$tmp = "C:\Users\mayst\AppData\Local\Temp\dtc$stamp.png"
$out = "F:\1127\treker-dnya\tests\webshots\dt-cal334.png"
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,1750 --hide-scrollbars --virtual-time-budget=12000 --screenshot="$tmp" "http://localhost:53315/test-seed-cal.html" 2>$null | Out-Null
if (Test-Path $tmp) {
  Copy-Item $tmp $out -Force
  Write-Output "shot-ok"
} else { Write-Output "shot-FAIL" }
