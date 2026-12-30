Write-Output "== outbound BLOCK rules enabled =="
Get-NetFirewallRule -Direction Outbound -Action Block -Enabled True -ErrorAction SilentlyContinue |
  ForEach-Object {
    $app = ($_ | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue).Program
    [PSCustomObject]@{ Name = $_.DisplayName; Program = $app }
  } | Format-Table -AutoSize | Out-String -Width 200
Write-Output "== firewall profiles =="
Get-NetFirewallProfile | Select-Object Name, DefaultInboundAction, DefaultOutboundAction | Format-Table -AutoSize | Out-String
