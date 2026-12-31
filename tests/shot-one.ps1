param([string]$url, [string]$out, [string]$prof = 'F:\1127\treker-dnya\tests\dt-prof342')
Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 1
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' --headless=new --disable-gpu --user-data-dir="$prof" --window-size=430,930 --screenshot="$out" --virtual-time-budget=10000 "$url" | Out-Null
Start-Sleep 1
if (Test-Path $out) { Write-Output "OK $out" } else { Write-Output "FAIL $out" }
