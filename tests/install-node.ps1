$ErrorActionPreference = 'Stop'
$j = (Invoke-WebRequest -Uri 'https://nodejs.org/dist/index.json' -UseBasicParsing).Content | ConvertFrom-Json
$lts = $j | Where-Object { $_.lts } | Select-Object -First 1
$ver = $lts.version
Write-Host "Latest LTS: $ver"
$msi = "$env:TEMP\node-$ver-x64.msi"
$url = "https://nodejs.org/dist/$ver/node-$ver-x64.msi"
Write-Host "Downloading $url"
Invoke-WebRequest -Uri $url -OutFile $msi -UseBasicParsing
Write-Host "Installing..."
$p = Start-Process msiexec.exe -ArgumentList "/i `"$msi`" /qn /norestart" -Wait -PassThru
Write-Host "msiexec exit: $($p.ExitCode)"
