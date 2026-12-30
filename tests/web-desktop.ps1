$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$out = "F:\1127\treker-dnya\tests\webshots"
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="1280,900" --virtual-time-budget=8000 --screenshot="$out\40-desktop-today.png" "http://localhost:53315/app.html" 2>$null | Out-Null
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="1280,900" --virtual-time-budget=8000 --screenshot="$out\41-desktop-stats.png" "http://localhost:53315/app.html#stats" 2>$null | Out-Null
Write-Output "desktop shots done"
