$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$out = "F:\1127\treker-dnya\tests\webshots"
foreach ($t in @('profile','bgpresets')) {
  & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="414,900" --virtual-time-budget=10000 --screenshot="$out\20-$t.png" "http://localhost:53315/test-drive.html?do=$t" 2>$null | Out-Null
  if (Test-Path "$out\20-$t.png") { Write-Output "OK $t" } else { Write-Output "FAIL $t" }
}
# компактна продуктивність і сіро-біла підсвітка — today у темній темі (вже увімкнена в профілі)
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="414,900" --virtual-time-budget=8000 --screenshot="$out\21-today-dark.png" "http://localhost:53315/app.html" 2>$null | Out-Null
Write-Output "done"
