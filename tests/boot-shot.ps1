$c = @('C:\Program Files\Google\Chrome\Application\chrome.exe', 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $c) { Write-Output 'chrome not found'; exit 1 }
& $c --headless=new --disable-gpu --screenshot='F:\1127\treker-dnya\tests\boot-shot.png' --window-size=420,800 --virtual-time-budget=500 'http://localhost:53315/app.html' 2>$null | Out-Null
Write-Output (Test-Path 'F:\1127\treker-dnya\tests\boot-shot.png')
