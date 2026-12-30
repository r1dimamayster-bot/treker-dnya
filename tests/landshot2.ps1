 = "C:\Temp\lshot2"
Remove-Item -Recurse -Force  -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path  | Out-Null
 = "C:\Program Files\Google\Chrome\Application\chrome.exe"
 = "F:\1127\treker-dnya\tests\webshots"
New-Item -ItemType Directory -Force -Path  | Out-Null
 = @("--headless=new", "--user-data-dir=", "--window-size=1440,900", "--screenshot=\land-top.png", "--hide-scrollbars", "--virtual-time-budget=9000", "--no-first-run", "--disable-gpu", "https://treker.pp.ua/")
&  @args 2>&1 | Out-String | Write-Output
Start-Sleep 2
if (Test-Path "\land-top.png") { Write-Output "OK top" } else { Write-Output "NO FILE" }
