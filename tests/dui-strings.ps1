# витягує читабельні рядки з DefenderUI service — шукаємо фічу мережевого контролю
$files = @('C:\Program Files\DefenderUI\DefenderUIService.exe', 'C:\Program Files\DefenderUI\DefenderUI.exe')
foreach ($f in $files) {
  Write-Host "===== $f ====="
  $raw = [System.IO.File]::ReadAllBytes($f)
  $text = [System.Text.Encoding]::Unicode.GetString($raw)
  $ascii = [System.Text.Encoding]::ASCII.GetString($raw)
  $combined = "$text`n$ascii"
  $matches = [regex]::Matches($combined, '[ -~]{8,80}') | ForEach-Object { $_.Value } |
    Where-Object { $_ -match 'firewall|internet|network|whitelist|blacklist|lockdown|block.*app|outbound|WFP|filter|allow.*list|webcontrol|net.?lock' } |
    Sort-Object -Unique | Select-Object -First 60
  $matches | ForEach-Object { Write-Host "  $_" }
}
