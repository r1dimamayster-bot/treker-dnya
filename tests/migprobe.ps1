$candidates = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
)
foreach ($c in $candidates) {
  if (-not (Test-Path $c)) { Write-Output "missing: $c"; continue }
  $prof = "F:\1127\treker-dnya\tests\chrome-probe-" + [IO.Path]::GetFileNameWithoutExtension($c)
  $r = & $c --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --no-first-run --user-data-dir="$prof" --dump-dom "data:text/html,<body>HELLO123</body>" 2>$null
  Write-Output ("$c => len " + ($r | Out-String).Length)
  if (($r | Out-String) -match 'HELLO123') { Write-Output "WORKS: $c" }
}
