$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
$out = "F:\1127\treker-dnya\tests\webshots"
# 1) сідаємо темну тему в профіль
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=3000 --screenshot="$out\_seed.png" "http://localhost:53315/test-seed-dark.html" 2>$null | Out-Null
# 2) мобільний вьюпорт — сьогодні (рядок виконаного завдання у темній темі)
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="412,900" --virtual-time-budget=8000 --screenshot="$out\50-dark-today.png" "http://localhost:53315/app.html" 2>$null | Out-Null
# 3) світла тема для порівняння після ресіду
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=3000 --screenshot="$out\_seed.png" "http://localhost:53315/test-seed.html" 2>$null | Out-Null
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --window-size="412,900" --virtual-time-budget=8000 --screenshot="$out\51-light-today.png" "http://localhost:53315/app.html" 2>$null | Out-Null
Write-Output "dark/light shots done"
