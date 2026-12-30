Write-Host "=== 1. DefenderUI config locations ==="
$paths = @(
  'C:\Program Files\DefenderUI',
  'C:\ProgramData\DefenderUI',
  "$env:APPDATA\DefenderUI",
  "$env:LOCALAPPDATA\DefenderUI",
  'HKLM:\SOFTWARE\DefenderUI',
  'HKCU:\SOFTWARE\DefenderUI'
)
foreach ($p in $paths) {
  if ($p -match '^HK') {
    if (Test-Path $p) { Write-Host "REG EXISTS: $p"; Get-ItemProperty $p | Format-List | Out-String -Width 200 | Write-Host }
  } else {
    if (Test-Path $p) { Write-Host "DIR EXISTS: $p"; Get-ChildItem $p -ErrorAction SilentlyContinue | Select-Object -First 15 -ExpandProperty Name | ForEach-Object { Write-Host "   - $_" } }
  }
}
Write-Host ""
Write-Host "=== 2. Windows Firewall outbound block rules (programs) ==="
try {
  $rules = Get-NetFirewallRule -Direction Outbound -Action Block -Enabled True -ErrorAction Stop
  Write-Host "total outbound block rules: $($rules.Count)"
  foreach ($r in $rules) {
    $app = ($r | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue).Program
    Write-Host "$($r.DisplayName) | program: $app | group: $($r.Group)"
  }
} catch {
  Write-Host "cannot enumerate: $($_.Exception.Message)"
}
Write-Host ""
