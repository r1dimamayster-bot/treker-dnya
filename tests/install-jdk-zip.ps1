$ErrorActionPreference = 'Stop'
$dest = 'F:\1127\tools'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
if (-not (Test-Path "$dest\jdk-17\bin\java.exe")) {
  $zip = "$env:TEMP\msjdk17.zip"
  Write-Host "Downloading Microsoft OpenJDK 17..."
  Invoke-WebRequest -Uri "https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip" -OutFile $zip -UseBasicParsing
  Write-Host "Extracting..."
  Expand-Archive -Path $zip -DestinationPath "$dest\_jdk_tmp" -Force
  $inner = Get-ChildItem "$dest\_jdk_tmp" | Select-Object -First 1
  Move-Item $inner.FullName "$dest\jdk-17" -Force
  Remove-Item "$dest\_jdk_tmp" -Recurse -Force
}
Write-Host "JDK at: $dest\jdk-17"
& "$dest\jdk-17\bin\java.exe" -version
