Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 1
$out = & 'C:\Program Files\Google\Chrome\Application\chrome.exe' --headless=new --disable-gpu --user-data-dir='F:\1127\treker-dnya\tests\dt-prof342' --virtual-time-budget=10000 --dump-dom 'http://localhost:53315/test-wiz.html?step=1' 2>$null
$out | Out-File -Encoding utf8 'F:\1127\treker-dnya\tests\wiz-dom.html'
Write-Output ("len=" + $out.Length)
