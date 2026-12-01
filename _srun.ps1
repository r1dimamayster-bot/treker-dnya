cd 'D:\treker-dnya'
$srv = Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match '53315' }
if (-not $srv) { Start-Process python -ArgumentList '-m','http.server','53315' -WindowStyle Hidden; Start-Sleep -Seconds 2 }
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if (-not (Test-Path $chrome)) { $chrome = 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe' }
Start-Sleep -Milliseconds 800
$out = & $chrome --headless --disable-gpu --virtual-time-budget=4000 --dump-dom 'http://localhost:53315/_syntest.html' 2>$null
$line = ($out | Select-String -Pattern '<title>([^<]*)</title>').Matches.Groups[1].Value
Write-Output $line
