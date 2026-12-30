# web-test.ps1 — headless-перевірка веб-версії: сід акаунта + скриншоти ключових екранів
param(
  [string]$OutDir = "F:\1127\treker-dnya\tests\webshots"
)
$ErrorActionPreference = 'Continue'
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$base = "http://localhost:53315"
$prof = "F:\1127\treker-dnya\tests\chrome-prof"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Shot($url, $file, $w = 414, $h = 900, $wait = 6000) {
  & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" `
    --window-size="$w,$h" --virtual-time-budget=$wait --screenshot="$OutDir\$file" "$url" 2>$null | Out-Null
  if (Test-Path "$OutDir\$file") { Write-Output "OK $file" } else { Write-Output "FAIL $file" }
}

# 1. сід акаунта в localStorage (той самий user-data-dir → той самий профіль)
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" `
  --virtual-time-budget=3000 --dump-dom "$base/test-seed.html" 2>$null | Out-Null
Write-Output "seed done"

# 2. ключові екрани
Shot "$base/app.html" "01-today.png"
Shot "$base/app.html#support" "02-support.png"
Shot "$base/app.html#awards" "03-awards.png"
Shot "$base/app.html#quotes" "04-quotes.png"
Shot "$base/app.html#hero" "05-hero.png"
