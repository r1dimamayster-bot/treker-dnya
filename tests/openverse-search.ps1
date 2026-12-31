# Openverse API — публічний, без ключа, фото з перевіреними ліцензіями CC
$ErrorActionPreference = 'Stop'
$queries = @('starry sky night', 'misty forest', 'calm sea horizon', 'mountain meadow sunrise', 'night sky stars', 'foggy hills')
foreach ($q in $queries) {
  $enc = [System.Uri]::EscapeDataString($q)
  try {
    $r = Invoke-RestMethod -Uri "https://api.openverse.org/v1/images/?q=$enc&license_type=all-cc&per_page=5&size=large" -TimeoutSec 15 -Headers @{ 'User-Agent' = 'treker-dnya/1.0' }
    foreach ($p in $r.results) {
      Write-Output ($q + ' | ' + $p.license + ' | ' + ($p.width.ToString() + 'x' + $p.height.ToString()) + ' | ' + $p.url)
    }
  } catch {
    Write-Output ($q + ' FAIL: ' + $_.Exception.Message)
  }
}
