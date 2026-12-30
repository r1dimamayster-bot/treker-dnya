# порівняння з v326 — той самий сід і скрин старої версії
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof2"
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=3000 --dump-dom "http://localhost:53315/tests/v326ref/test-seed.html" 2>$null | Out-Null
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="414,900" --virtual-time-budget=6000 --screenshot="F:\1127\treker-dnya\tests\webshots\ref-quotes.png" "http://localhost:53315/tests/v326ref/app.html#quotes" 2>$null | Out-Null
if (Test-Path "F:\1127\treker-dnya\tests\webshots\ref-quotes.png") { Write-Output "OK ref" } else { Write-Output "FAIL ref" }
