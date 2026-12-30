$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$stamp = Get-Random
$prof = "F:\1127\treker-dnya\tests\dt-pc$stamp"
$out = "F:\1127\treker-dnya\tests\webshots\dtcal-$stamp.png"
$seed = & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --virtual-time-budget=6000 --dump-dom "http://localhost:53315/test-seed-cal.html" 2>$null
if ($seed -match "seeded-cal") { Write-Output "seed-ok" } else { Write-Output "seed-FAIL" }
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,1700 --hide-scrollbars --virtual-time-budget=9000 --screenshot="$out" "http://localhost:53315/app.html" 2>$null
if (Test-Path $out) { Write-Output "shot-ok $out" } else { Write-Output "shot-FAIL" }
