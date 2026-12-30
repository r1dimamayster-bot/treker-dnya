 = 'Continue'
 = "C:\Program Files\Google\Chrome\Application\chrome.exe"
 = "C:\Users\mayst\AppData\Local\Temp\pdfx" + (Get-Random)
 = "F:\1127\treker-dnya\Posibnyk-zvannia.pdf"
&  --headless=new --disable-gpu --no-first-run --user-data-dir="" "--print-to-pdf=" --no-pdf-header-footer --virtual-time-budget=6000 "file:///F:/1127/treker-dnya/tests/rank-guide.html" *> "F:\1127\treker-dnya\tests\pdflog.txt"
Write-Output ("exit= exists=")
