$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$res = & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=10000 --dump-dom "http://localhost:53315/test-profdom.html" 2>$null
$res | Out-File -Encoding utf8 "F:\1127\treker-dnya\tests\domout.txt"
Write-Output "len: $($res.Length)"
