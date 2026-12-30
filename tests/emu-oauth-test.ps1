$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
Write-Host "== reset app to picker =="
& $adb shell pm clear ua.pp.treker 2>&1 | Select-Object -First 1
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
Start-Sleep -Seconds 6
& $adb shell screencap -p /sdcard/_shot.png
& $adb pull /sdcard/_shot.png 'F:\1127\treker-dnya\tests\emu-oauth1-picker.png' 2>&1 | Out-Null
Write-Host "picker shot saved"
Write-Host "== tap google sign-in =="
& $adb shell input tap 490 941
Start-Sleep -Seconds 8
& $adb shell screencap -p /sdcard/_shot.png
& $adb pull /sdcard/_shot.png 'F:\1127\treker-dnya\tests\emu-oauth2-browser.png' 2>&1 | Out-Null
Write-Host "browser shot saved"
& $adb shell "dumpsys window | grep mCurrentFocus" 2>&1 | Select-Object -First 1
