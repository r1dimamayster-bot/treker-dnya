# Скриншоти екранів застосунку з демо-даними
$chrome = @('C:\Program Files\Google\Chrome\Application\chrome.exe', 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
$tabs = @('today', 'cal', 'stats', 'hero', 'awards')
foreach ($t in $tabs) {
  $dst = 'F:\1127\treker-dnya\marketing\screen-' + $t + '.png'
  $url = 'http://localhost:53315/marketing/demo-seed.html?t=' + $t
  & $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --screenshot=$dst --window-size=430,932 --virtual-time-budget=6000 $url 2>$null | Out-Null
  if (Test-Path $dst) { Write-Output ($t + ' ok') } else { Write-Output ($t + ' FAIL') }
}
