$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "C:\Users\mayst\AppData\Local\Temp\dtcal-prof"
$out = "F:\1127\treker-dnya\tests\webshots\dt-cal334.png"
$seed = & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --virtual-time-budget=6000 --dump-dom "http://localhost:53315/test-seed-cal.html" 2>$null
if (($seed | Out-String) -match "seeded-cal") { Write-Output "seed-ok" } else { Write-Output "seed-FAIL" }
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,1750 --hide-scrollbars --virtual-time-budget=9000 --screenshot="$out" "http://localhost:53315/app.html" 2>$null
if (Test-Path $out) { Write-Output "shot-ok" } else { Write-Output "shot-FAIL" }
