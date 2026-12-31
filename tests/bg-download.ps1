# Скачування CC0-фонів з Openverse (public domain — повністю вільні, навіть без атрибуції)
$ErrorActionPreference = 'Stop'
$out = 'F:\1127\treker-dnya\tests\bg-src'
New-Item -ItemType Directory -Force -Path $out | Out-Null
# тема => файл
$themes = [ordered]@{
  'starry sky night mountains' = 'bg1'
  'misty forest fog'           = 'bg2'
  'calm sea horizon dusk'      = 'bg3'
  'mountain meadow sunrise'    = 'bg4'
  'night sky stars milky way'  = 'bg6'
}
$report = @()
foreach ($q in $themes.Keys) {
  $name = $themes[$q]
  $enc = [System.Uri]::EscapeDataString($q)
  $picked = $null
  foreach ($lic in @('cc0', 'cc0,by')) {
    $r = Invoke-RestMethod -Uri "https://api.openverse.org/v1/images/?q=$enc&license=$lic&per_page=10" -TimeoutSec 20 -Headers @{ 'User-Agent' = 'treker-dnya/1.0' }
    # беремо вертикальне або квадратне фото пристойного розміру, бажано cc0
    $picked = $r.results | Where-Object { $_.height -ge $_.width -and $_.width -ge 1000 } | Select-Object -First 1
    if (-not $picked) { $picked = $r.results | Where-Object { $_.width -ge 1500 } | Select-Object -First 1 }
    if ($picked) { break }
  }
  if (-not $picked) { Write-Output "$name FAIL: нічого не знайдено"; continue }
  $dst = Join-Path $out ($name + '.src.jpg')
  Invoke-WebRequest -Uri $picked.url -OutFile $dst -TimeoutSec 60 -Headers @{ 'User-Agent' = 'treker-dnya/1.0' }
  $size = (Get-Item $dst).Length
  Write-Output ($name + ' ok ' + [math]::Round($size/1kb) + 'kB | ' + $picked.license + ' | ' + $picked.title)
  $report += ($name + ' | ' + $picked.license + ' | ' + $picked.title + ' | ' + $picked.creator + ' | ' + $picked.foreign_landing_url)
}
$report | Out-File -Encoding utf8 (Join-Path $out 'SOURCES.txt')
Write-Output 'done'
