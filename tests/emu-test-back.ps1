$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
Write-Host "== install =="
& $adb install -r 'F:\1127\treker-dnya\mobile\dist\treker-dnya-debug.apk' 2>&1 | Select-Object -Last 1
Write-Host "== launch =="
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
Start-Sleep -Seconds 5
Write-Host "== current foreground app =="
& $adb shell "dumpsys window | grep mCurrentFocus" 2>&1 | Select-Object -First 1
Write-Host "== test deep link =="
& $adb shell am start -a android.intent.action.VIEW -d "ua.pp.treker://auth-callback" 2>&1 | Select-Object -First 2
Start-Sleep -Seconds 2
& $adb shell screencap -p /sdcard/_shot.png
& $adb pull /sdcard/_shot.png 'F:\1127\treker-dnya\tests\emu-deeplink.png' 2>&1 | Out-Null
Write-Host "shot saved"
