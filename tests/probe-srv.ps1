try {
  $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 "http://localhost:53315/test-seed-cal.html"
  Write-Output ("HTTP " + $r.StatusCode + " len " + $r.Content.Length)
} catch {
  Write-Output ("HTTP-FAIL: " + $_.Exception.Message)
}
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\dt-probe$((Get-Random))"
$seed = & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --virtual-time-budget=6000 --dump-dom "http://localhost:53315/test-seed-cal.html" 2>&1
Write-Output ("chrome-out-len: " + ($seed | Out-String).Length)
Write-Output ($seed | Out-String).Substring(0, [Math]::Min(300, ($seed | Out-String).Length))
