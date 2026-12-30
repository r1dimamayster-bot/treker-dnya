 = "C:\Program Files\Google\Chrome\Application\chrome.exe"
 = Get-Random
 = "C:\Users\mayst\AppData\Local\Temp\lsh"
 = "F:\1127\treker-dnya\tests\webshots"
New-Item -ItemType Directory -Force -Path  | Out-Null
&  --headless=new --disable-gpu --no-first-run --user-data-dir= --window-size=1440,900 --hide-scrollbars --timeout=10000 --screenshot="\land-top.png" "https://treker.pp.ua/" 2> | Out-Null
Write-Output ("top exit=" +  + " file=" + (Test-Path "\land-top.png"))
&  --headless=new --disable-gpu --no-first-run --user-data-dir= --window-size=390,844 --hide-scrollbars --timeout=10000 --screenshot="\land-mob.png" "https://treker.pp.ua/" 2> | Out-Null
Write-Output ("mob exit=" +  + " file=" + (Test-Path "\land-mob.png"))
