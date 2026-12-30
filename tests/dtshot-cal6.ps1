$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$stamp = Get-Random
$prof = "C:\Users\mayst\AppData\Local\Temp\dtc$stamp"
$tmp1 = "C:\Users\mayst\AppData\Local\Temp\dtcs$stamp.png"
$tmp2 = "C:\Users\mayst\AppData\Local\Temp\dtca$stamp.png"
$out = "F:\1127\treker-dnya\tests\webshots\dt-cal334b.png"
# крок 1: сід у профіль
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --timeout=5000 --screenshot="$tmp1" "http://localhost:53315/test-seed-cal.html" 2>$null | Out-Null
Write-Output ("seed-step exit=" + $LASTEXITCODE)
# крок 2: застосунок у тому самому профілі
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,1750 --hide-scrollbars --timeout=9000 --screenshot="$tmp2" "http://localhost:53315/app.html#cal" 2>$null | Out-Null
Write-Output ("app-step exit=" + $LASTEXITCODE + " tmp=" + (Test-Path $tmp2))
if (Test-Path $tmp2) {
  Copy-Item $tmp2 $out -Force
  Write-Output "shot-ok"
}
