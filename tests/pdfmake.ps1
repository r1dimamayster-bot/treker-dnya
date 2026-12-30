$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "C:\Users\mayst\AppData\Local\Temp\pdfx" + (Get-Random)
$out = "F:\1127\treker-dnya\Posibnyk-zvannia.pdf"
& $chrome --headless=new --disable-gpu --no-first-run --user-data-dir="$prof" "--print-to-pdf=$out" --no-pdf-header-footer --virtual-time-budget=6000 "file:///F:/1127/treker-dnya/tests/rank-guide.html" 2>$null | Out-Null
Write-Output ("exit=" + $LASTEXITCODE + " exists=" + (Test-Path $out))
