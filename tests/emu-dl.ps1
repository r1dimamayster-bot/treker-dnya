$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$sdk = 'F:\1127\tools\android-sdk-win'
New-Item -ItemType Directory -Force -Path $sdk | Out-Null
$dl = "$env:TEMP\emu-dl"
New-Item -ItemType Directory -Force -Path $dl | Out-Null

$jobs = @(
  @{ url = 'https://dl.google.com/android/repository/emulator-windows_x64-16970787.zip'; out = "$dl\emulator.zip"; check = "$sdk\emulator\emulator.exe"; name = 'emulator' },
  @{ url = 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip'; out = "$dl\pt.zip"; check = "$sdk\platform-tools\adb.exe"; name = 'platform-tools' },
  @{ url = 'https://dl.google.com/android/repository/sys-img/google_apis/x86_64-35_r09.zip'; out = "$dl\sysimg.zip"; check = "$sdk\system-images\android-35\google_apis\x86_64\system.img"; name = 'sysimg' }
)
foreach ($j in $jobs) {
  if (Test-Path $j.check) { Write-Host "$($j.name) exists" ; continue }
  Write-Host "downloading $($j.name)..."
  Invoke-WebRequest -Uri $j.url -OutFile $j.out -UseBasicParsing
  Write-Host "$($j.name) downloaded"
}

Write-Host "== extract =="
if (Test-Path "$dl\emulator.zip") {
  Expand-Archive "$dl\emulator.zip" -DestinationPath "$sdk\emulator" -Force
  Remove-Item "$dl\emulator.zip" -Force
  Write-Host "emulator extracted"
}
if (Test-Path "$dl\pt.zip") {
  Expand-Archive "$dl\pt.zip" -DestinationPath "$sdk" -Force
  Remove-Item "$dl\pt.zip" -Force
  Write-Host "platform-tools extracted"
}
if (Test-Path "$dl\sysimg.zip") {
  Expand-Archive "$dl\sysimg.zip" -DestinationPath "$dl\sysimg-x" -Force
  New-Item -ItemType Directory -Force -Path "$sdk\system-images\android-35\google_apis" | Out-Null
  if (Test-Path "$sdk\system-images\android-35\google_apis\x86_64") { Remove-Item "$sdk\system-images\android-35\google_apis\x86_64" -Recurse -Force }
  Move-Item "$dl\sysimg-x\x86_64" "$sdk\system-images\android-35\google_apis\x86_64" -Force
  Remove-Item "$dl\sysimg-x" -Recurse -Force
  Remove-Item "$dl\sysimg.zip" -Force
  Write-Host "sysimg extracted"
}
Write-Host "== DONE =="
Get-ChildItem $sdk -Recurse -Depth 1 -Directory | Select-Object -ExpandProperty FullName
