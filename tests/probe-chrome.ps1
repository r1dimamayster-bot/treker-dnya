$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "C:\Users\mayst\AppData\Local\Temp\dtp$((Get-Random))"
$out = "C:\Users\mayst\AppData\Local\Temp\probe$((Get-Random)).png"
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1200,800 --virtual-time-budget=5000 --screenshot="$out" "http://localhost:53315/test-seed-cal.html" 2>&1 | Out-Null
Write-Output ("exit " + $LASTEXITCODE + " exists " + (Test-Path $out) + " " + $out)
