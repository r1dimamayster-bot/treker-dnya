Write-Host "--- suspicious filter software ---"
$names = 'simplewall','portmaster','glasswire','tinywall','littlesnitch','netlimiter','peerblock','wandera','zscaler','crowdstrike','sentinel','cylance','defender'
Get-Process | Where-Object { $n = $_.ProcessName.ToLower(); $names | Where-Object { $n -match $_ } } | Select-Object ProcessName, Id | Format-Table -AutoSize | Out-String | Write-Host
Write-Host "--- all non-system processes ---"
Get-Process | Where-Object { $_.Path -and $_.Path -notmatch '^C:\\Windows' } | Select-Object -ExpandProperty Path -Unique | Out-String | Write-Host
Write-Host "--- firewall rules blocking outbound for node/python ---"
try {
  Get-NetFirewallRule -Direction Outbound -Action Block -Enabled True -ErrorAction Stop |
    ForEach-Object { $app = ($_ | Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue).Program; if ($app -match 'node|python') { Write-Host "$($_.DisplayName): $app" } }
} catch { Write-Host "cannot read fw rules (need admin?)" }
Write-Host "--- WFP filter check via netsh ---"
netsh wfp show state file="$env:TEMP\wfpstate.xml" 2>&1 | Select-Object -First 2
