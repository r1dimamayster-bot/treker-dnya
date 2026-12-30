$p = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings'
Write-Host "ProxyEnable: $($p.ProxyEnable)"
Write-Host "ProxyServer: $($p.ProxyServer)"
Write-Host "AutoConfigURL: $($p.AutoConfigURL)"
Write-Host "env HTTP_PROXY: [$env:HTTP_PROXY]"
Write-Host "env HTTPS_PROXY: [$env:HTTPS_PROXY]"
Write-Host "--- firewall profile ---"
try {
  Get-NetFirewallProfile | Select-Object Name, DefaultOutboundAction | Format-Table -AutoSize | Out-String | Write-Host
} catch { Write-Host "no Get-NetFirewallProfile" }
Write-Host "--- node outbound test with proxy env ---"
& 'F:\1127\tools\node-v26\node.exe' -e "console.log('test direct')" 2>&1 | Select-Object -First 1
