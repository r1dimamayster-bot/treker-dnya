$ErrorActionPreference = 'Stop'
$dest = 'F:\1127\tools\android-sdk'
New-Item -ItemType Directory -Force -Path "$dest\cmdline-tools" | Out-Null
if (-not (Test-Path "$dest\cmdline-tools\latest\bin\sdkmanager.bat")) {
  $zip = "$env:TEMP\android-cmdtools.zip"
  Write-Host "Downloading Android command line tools..."
  Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $zip -UseBasicParsing
  Write-Host "Extracting..."
  Expand-Archive -Path $zip -DestinationPath "$dest\_tmp" -Force
  Move-Item "$dest\_tmp\cmdline-tools" "$dest\cmdline-tools\latest" -Force
  Remove-Item "$dest\_tmp" -Recurse -Force
}
Write-Host "SDK manager ready"
& "$dest\cmdline-tools\latest\bin\sdkmanager.bat" --version
