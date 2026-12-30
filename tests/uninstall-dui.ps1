# run DefenderUI uninstaller elevated
$unins = 'C:\Program Files\DefenderUI\unins000.exe'
if (Test-Path $unins) {
  Write-Host "Starting uninstaller..."
  Start-Process -FilePath $unins -ArgumentList '/VERYSILENT','/NORESTART' -Verb RunAs
  Write-Host "UAC prompt sent - click YES in the Windows dialog"
} else {
  Write-Host "unins000.exe not found!"
}
