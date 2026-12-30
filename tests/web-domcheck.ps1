$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$res = & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=10000 --dump-dom "http://localhost:53315/test-profdom.html" 2>$null
$res | Select-String -Pattern '\{.*\}' -AllMatches | ForEach-Object { $_.Matches.Value } | Select-Object -First 1
