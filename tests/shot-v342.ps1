# скриншоти v342: seed + app screens
$ErrorActionPreference = 'Stop'
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\dt-prof342"
New-Item -ItemType Directory -Force -Path $prof | Out-Null
$base = "http://localhost:53315"
# 1) seed demo data
& $chrome --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --dump-dom "$base/marketing/demo-seed.html" | Out-Null
Start-Sleep 2
# 2) main screen
& $chrome --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --screenshot="F:\1127\treker-dnya\tests\v342-today.png" --virtual-time-budget=9000 "$base/app.html#today" 2>$null
# 3) wizard probe
& $chrome --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --screenshot="F:\1127\treker-dnya\tests\v342-wiz1.png" --virtual-time-budget=9000 "$base/test-wiz.html?step=1" 2>$null
& $chrome --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --screenshot="F:\1127\treker-dnya\tests\v342-wiz4.png" --virtual-time-budget=9000 "$base/test-wiz.html?step=4" 2>$null
# 4) stats (efficiency cards + heatmap)
& $chrome --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --screenshot="F:\1127\treker-dnya\tests\v342-stats.png" --virtual-time-budget=9000 "$base/app.html#stats" 2>$null
Write-Output "done"
