Write-Host "=== effective firewall profile state ==="
netsh advfirewall show allprofiles 2>&1 | Select-String -Pattern 'Profile|Outbound|Firewall' | ForEach-Object { Write-Host $_.Line.Trim() }
Write-Host ""
Write-Host "=== outbound ALLOW rules with programs (first 30) ==="
try {
  $allow = Get-NetFirewallRule -Direction Outbound -Action Allow -Enabled True -ErrorAction Stop
  Write-Host "total outbound allow rules: $($allow.Count)"
  $allow | Select-Object -First 30 | ForEach-Object {
    $app = ($_ | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue).Program
    if ($app -and $app -ne 'System') { Write-Host "$($_.DisplayName) => $app" }
  }
} catch { Write-Host "err: $($_.Exception.Message)" }
Write-Host ""
Write-Host "=== ALL outbound rules count by action ==="
try {
  $all = Get-NetFirewallRule -Direction Outbound -Enabled True -ErrorAction Stop
  $all | Group-Object Action | ForEach-Object { Write-Host "$($_.Name): $($_.Count)" }
} catch { Write-Host "err" }
