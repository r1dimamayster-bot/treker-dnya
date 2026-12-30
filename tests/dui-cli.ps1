$raw = [System.IO.File]::ReadAllBytes('C:\Program Files\DefenderUI\DefenderUI.exe')
$text = [System.Text.Encoding]::Unicode.GetString($raw)
$ms = [regex]::Matches($text, '[ -~]{5,90}') | ForEach-Object { $_.Value } |
  Where-Object { $_ -match '^-|smartfirewall|firewall.*(on|off|enable|disable|allow)|whitelist.*add|allow.*program|training|lockdown.*(on|off)' } |
  Sort-Object -Unique | Select-Object -First 50
Write-Host "=== CLI-ish strings ==="
$ms | ForEach-Object { Write-Host "  $_" }
Write-Host ""
Write-Host "=== firewall-specific strings ==="
$ms2 = [regex]::Matches($text, '[ -~]{8,110}') | ForEach-Object { $_.Value } |
  Where-Object { $_ -match 'firewall' } | Sort-Object -Unique | Select-Object -First 40
$ms2 | ForEach-Object { Write-Host "  $_" }
