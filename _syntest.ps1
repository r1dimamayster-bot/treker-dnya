cd 'D:\treker-dnya'
foreach ($f in @('app.js','game.js','cloud.js','quotes.js','packs.js')) {
  $out = node --check $f 2>&1
  if ($LASTEXITCODE -eq 0) { Write-Output "$f :ok" } else { Write-Output "$f :FAIL"; Write-Output ($out | Out-String) }
}
