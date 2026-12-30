$os = Get-CimInstance Win32_OperatingSystem
Write-Host ('uptime hours: ' + [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalHours, 1))
Write-Host '--- java net test ---'
& 'F:\1127\tools\jdk-17\bin\java.exe' -cp "$env:TEMP\nettest" NetTest 2>&1 | Select-Object -First 1
Write-Host '--- virtualization ---'
Write-Host ('VBS running: ' + (Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard -ErrorAction SilentlyContinue).VirtualizationBasedSecurityStatus)
$hyperv = Get-CimInstance Win32_ComputerSystem
Write-Host ('Hypervisor present: ' + $hyperv.HypervisorPresent)
Write-Host '--- cpu ---'
Write-Host ((Get-CimInstance Win32_Processor).Name)
Write-Host ('RAM GB: ' + [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1))
Write-Host '--- free space F: ---'
Write-Host ([math]::Round((Get-PSDrive F).Free / 1GB, 1))
