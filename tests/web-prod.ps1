# перевірка продакшну treker.pp.ua — головна і апка завантажуються без помилок
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$out = "F:\1127\treker-dnya\tests\webshots"
$prof = "F:\1127\treker-dnya\tests\chrome-prod"
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="414,900" --virtual-time-budget=8000 --screenshot="$out\30-prod-landing.png" "https://treker.pp.ua/" 2>$null | Out-Null
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="414,900" --virtual-time-budget=8000 --screenshot="$out\31-prod-app.png" "https://treker.pp.ua/app.html" 2>$null | Out-Null
Write-Output "prod shots done"
# контроль версій у продакшні
try {
  $sw = (Invoke-WebRequest -Uri "https://treker.pp.ua/sw.js" -UseBasicParsing -TimeoutSec 10).Content
  if ($sw -match 'td-web-v(\d+)') { Write-Output ("sw cache: v" + $Matches[1]) }
  $ah = (Invoke-WebRequest -Uri "https://treker.pp.ua/app.html" -UseBasicParsing -TimeoutSec 10).Content
  if ($ah -match 'const VER = (\d+)') { Write-Output ("app VER: " + $Matches[1]) }
} catch { Write-Output "fetch err" }
