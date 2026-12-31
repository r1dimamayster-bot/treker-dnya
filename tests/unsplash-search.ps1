# Пошук фото на Unsplash через внутрішній napi (яким користується сам сайт)
$ErrorActionPreference = 'Stop'
$queries = @('starry sky night mountains', 'misty forest morning', 'calm sea horizon', 'meadow hills sunrise')
foreach ($q in $queries) {
  $enc = [System.Uri]::EscapeDataString($q)
  try {
    $r = Invoke-RestMethod -Uri "https://unsplash.com/napi/search/photos?query=$enc&per_page=4" -TimeoutSec 15 -Headers @{ 'User-Agent' = 'Mozilla/5.0' }
    foreach ($p in $r.results) {
      Write-Output ($q + ' | ' + $p.id + ' | ' + ($p.width.ToString() + 'x' + $p.height.ToString()) + ' | ' + $p.urls.raw)
    }
  } catch {
    Write-Output ($q + ' FAIL: ' + $_.Exception.Message)
  }
}
