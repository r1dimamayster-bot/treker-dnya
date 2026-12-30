# Рендер маркетингових картинок через headless Chrome
$chrome = @('C:\Program Files\Google\Chrome\Application\chrome.exe', 'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { Write-Output 'chrome not found'; exit 1 }
$jobs = @(
  @{ v = 'avatar-classic'; size = '1024,1024'; out = 'avatar-classic-1024.png' },
  @{ v = 'avatar-flag';    size = '1024,1024'; out = 'avatar-flag-1024.png' },
  @{ v = 'avatar-light';   size = '1024,1024'; out = 'avatar-light-1024.png' },
  @{ v = 'post-slogan';    size = '1080,1080'; out = 'post-slogan-1080.png' },
  @{ v = 'story';          size = '1080,1920'; out = 'story-1080x1920.png' },
  @{ v = 'feature';        size = '1024,500';  out = 'feature-graphic-1024x500.png' }
)
foreach ($j in $jobs) {
  $dst = 'F:\1127\treker-dnya\marketing\' + $j.out
  $url = 'http://localhost:53315/marketing/gen.html?v=' + $j.v
  & $chrome --headless=new --disable-gpu --hide-scrollbars --screenshot=$dst --window-size=$($j.size) --virtual-time-budget=1500 $url 2>$null | Out-Null
  if (Test-Path $dst) { Write-Output ($j.out + ' ok') } else { Write-Output ($j.out + ' FAIL') }
}
