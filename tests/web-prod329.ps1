$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prod329"
$out = "F:\1127\treker-dnya\tests\webshots"
New-Item -ItemType Directory -Force -Path $prof | Out-Null
# мобільний вьюпорт — продакшн, екран входу
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="412,900" --virtual-time-budget=9000 --screenshot="$out\60-prod-mobile-login.png" "https://treker.pp.ua/" 2>$null | Out-Null
# десктопний вьюпорт
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="1280,900" --virtual-time-budget=9000 --screenshot="$out\61-prod-desktop-login.png" "https://treker.pp.ua/" 2>$null | Out-Null
Write-Output "prod shots done"
