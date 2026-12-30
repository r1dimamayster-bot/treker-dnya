# інтерактивні тести через test-drive.html
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$base = "http://localhost:53315"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$out = "F:\1127\treker-dnya\tests\webshots"

function Shot($url, $file, $wait = 9000) {
  & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" `
    --window-size="414,900" --virtual-time-budget=$wait --screenshot="$out\$file" "$url" 2>$null | Out-Null
  if (Test-Path "$out\$file") { Write-Output "OK $file" } else { Write-Output "FAIL $file" }
}

Shot "$base/test-drive.html?do=rank" "10-rank-p1.png"
Shot "$base/test-drive.html?do=rank2" "11-rank-p2.png" 10000
Shot "$base/test-drive.html?do=more" "12-more.png"
Shot "$base/test-drive.html?do=dark" "13-dark.png" 10000
