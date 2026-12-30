$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
Write-Host "waiting for full boot..."
& $adb wait-for-device
$booted = ''
for ($i = 0; $i -lt 40; $i++) {
  $booted = (& $adb shell getprop sys.boot_completed 2>$null) -replace '\s',''
  if ($booted -eq '1') { break }
  Start-Sleep -Seconds 3
}
Write-Host "boot_completed: $booted"
Write-Host "== installing apk =="
& $adb install -r 'F:\1127\treker-dnya\mobile\dist\treker-dnya-debug.apk' 2>&1 | Select-Object -Last 2
Write-Host "== launching app =="
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Select-Object -Last 1
Start-Sleep -Seconds 6
Write-Host "== screenshot =="
& $adb exec-out screencap -p > "$env:TEMP\emu-shot.png"
Write-Host "saved to $env:TEMP\emu-shot.png"
