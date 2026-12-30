$ErrorActionPreference = 'Continue'
$env:JAVA_HOME = 'F:\1127\tools\jdk-17'
$env:ANDROID_SDK_ROOT = 'F:\1127\tools\android-sdk-win'
$env:ANDROID_HOME = 'F:\1127\tools\android-sdk-win'
$avd = 'F:\1127\tools\android-sdk-win\cmdline-tools\latest\bin\avdmanager.bat'
Write-Host "== create avd =="
& $avd create avd -n TrekerTest -k "system-images;android-35;google_apis;x86_64" -d pixel_6 --force 2>&1 | Select-Object -First 8
Write-Host "== list =="
& $avd list avd 2>&1 | Select-Object -First 12
