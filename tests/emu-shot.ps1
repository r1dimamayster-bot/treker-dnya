param([string]$Out = 'F:\1127\treker-dnya\tests\emu-shot.png')
$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
& $adb shell screencap -p /sdcard/_shot.png
& $adb pull /sdcard/_shot.png $Out 2>&1 | Select-Object -Last 1
Write-Host "shot -> $Out"
