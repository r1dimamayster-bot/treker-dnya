$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\dt-profcal"
$seed = & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --virtual-time-budget=6000 --dump-dom "http://localhost:53315/test-seed-cal.html" 2>$null
Write-Output ("seedlen " + $seed.Length)
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,1600 --hide-scrollbars --virtual-time-budget=9000 --screenshot="F:\1127\treker-dnya\tests\webshots\dt-cal334.png" "http://localhost:53315/app.html" 2>$null
Write-Output "shot-done"
