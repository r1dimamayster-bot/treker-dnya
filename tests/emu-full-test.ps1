# emu-full-test.ps1 — комплексна перевірка v328 на емуляторі
# сценарій: інстал → запуск → сід акаунта через UI неможливий, тому скриншотимо picker,
# створюємо акаунт тапами, перевіряємо розділи/свайп/назад
param()
$adb = "F:\1127\tools\android-sdk-win\platform-tools\adb.exe"
$out = "F:\1127\treker-dnya\tests\webshots"
$apk = "F:\1127\treker-dnya\mobile\dist\treker-dnya-debug.apk"

function Shot($name) {
  & $adb exec-out screencap -p > "$out\$name"
  if (Test-Path "$out\$name") { Write-Output "shot $name ok" } else { Write-Output "shot $name FAIL" }
}
function Tap($x, $y) { & $adb shell input tap $x $y | Out-Null; Start-Sleep -Milliseconds 700 }
function SwipeX($x1, $y1, $x2, $y2, $ms = 300) { & $adb shell input swipe $x1 $y1 $x2 $y2 $ms | Out-Null; Start-Sleep -Milliseconds 800 }
function KeyBack() { & $adb shell input keyevent 4 | Out-Null; Start-Sleep -Milliseconds 600 }

Write-Output "== install =="
& $adb install -r $apk 2>&1 | Select-Object -Last 1

Write-Output "== launch =="
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
Start-Sleep 6
Shot "e01-launch.png"

# стан екрана — picker або today
$ui = & $adb shell dumpsys window windows 2>$null | Select-String "ua.pp.treker"
Write-Output ("focus: " + ($ui -join ' '))
