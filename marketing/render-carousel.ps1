$chrome = @('C:\Program Files\Google\Chrome\Application\chrome.exe', 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
1..7 | ForEach-Object {
  $dst = "F:\1127\treker-dnya\marketing\carousel-$_.png"
  $url = "http://localhost:53315/marketing/carousel.html?s=$_"
  & $chrome --headless=new --disable-gpu --hide-scrollbars --screenshot=$dst --window-size=1080,1080 --virtual-time-budget=1500 $url 2>$null | Out-Null
  if (Test-Path $dst) { Write-Output "carousel-$_ ok" } else { Write-Output "carousel-$_ FAIL" }
}
