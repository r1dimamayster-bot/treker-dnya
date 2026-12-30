param([int]$X, [int]$Y, [string]$Shot = '')
$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
& $adb shell input tap $X $Y
Start-Sleep -Seconds 3
if ($Shot) {
  & $adb shell screencap -p /sdcard/_shot.png
  & $adb pull /sdcard/_shot.png $Shot 2>&1 | Out-Null
  Write-Host "shot -> $Shot"
}
