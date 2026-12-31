$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\dt-profland"
$out = "F:\1127\treker-dnya\tests\webshots"
New-Item -ItemType Directory -Force -Path $out | Out-Null
foreach ($pos in @('000','030','055','070','080','100')) {
  $frac = $pos.Insert(1,'.')
  & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir=$prof --window-size=1500,900 --hide-scrollbars --virtual-time-budget=9000 --screenshot="$out\land-$pos.png" "http://localhost:53315/index.html?to=$frac" 2>$null
  Write-Output "shot $pos done"
}
