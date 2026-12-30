Write-Host "=== firewall profile effective state ==="
netsh advfirewall show allprofiles 2>&1 | Select-String -Pattern 'Firewall Policy|Profile Settings' | ForEach-Object { Write-Host $_.Line.Trim() }
Write-Host ""
Write-Host "=== outbound BLOCK rules count ==="
try {
  $b = Get-NetFirewallRule -Direction Outbound -Action Block -ErrorAction Stop
  Write-Host "block rules total: $(@($b).Count)"
  @($b) | Select-Object -First 15 | ForEach-Object {
    $app = ($_ | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue).Program
    Write-Host "  $($_.DisplayName) | enabled: $($_.Enabled) | app: $app"
  }
} catch { Write-Host "enum err: $($_.Exception.Message)" }
Write-Host ""
Write-Host "=== reboot pending flags ==="
Write-Host ("CBS: " + (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending'))
Write-Host ("WU: " + (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'))
Write-Host ""
Write-Host "=== DefenderUI registry leftovers ==="
Write-Host ("HKLM DUI: " + (Test-Path 'HKLM:\SOFTWARE\DefenderUI'))
Write-Host ""
Write-Host "=== voodooshift/cyberlock leftovers ==="
foreach ($p in @('C:\Program Files\VoodooShield','C:\Program Files\CyberLock','C:\ProgramData\VoodooShield','C:\ProgramData\CyberLock','C:\ProgramData\DefenderUI')) {
  if (Test-Path $p) { Write-Host "EXISTS: $p" }
}
