$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if (-not (Test-Path $chrome)) { $chrome = 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe' }
$out = & $chrome --headless --disable-gpu --dump-dom 'file:///D:/treker-dnya/_syninline.html' 2>$null
$m = [regex]::Match(($out -join "`n"), '<title>([^<]*)</title>')
Write-Output $m.Groups[1].Value
