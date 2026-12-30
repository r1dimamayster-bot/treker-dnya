param([string]$Prefix = 'bt')
$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
function Shot($name) {
  & $adb shell screencap -p /sdcard/_shot.png
  & $adb pull /sdcard/_shot.png "F:\1127\treker-dnya\tests\$name.png" 2>&1 | Out-Null
}
# 1. відкриваємо меню "Додати" (lime-кнопка)
& $adb shell input tap 765 770
Start-Sleep -Seconds 2
Shot "$Prefix-1-menu-open"
Write-Host "step1: menu opened"
# 2. тиснемо BACK — меню має закритись, апка лишитись
& $adb shell input keyevent 4
Start-Sleep -Seconds 2
Shot "$Prefix-2-after-back"
Write-Host "step2: back pressed"
# 3. перевіряємо що апка на передньому плані
& $adb shell "dumpsys window | grep mCurrentFocus" 2>&1 | Select-Object -First 1
