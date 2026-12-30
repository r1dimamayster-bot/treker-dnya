# emu-step.ps1 — окремі кроки тесту; виклик: emu-step.ps1 install|launch|shot <name>|tap x y|back|swipe x1 y1 x2 y2
param([string]$cmd, [string]$a1, [string]$a2, [string]$a3, [string]$a4)
$adb = "F:\1127\tools\android-sdk-win\platform-tools\adb.exe"
$out = "F:\1127\treker-dnya\tests\webshots"
switch ($cmd) {
  "install" { & $adb install -r "F:\1127\treker-dnya\mobile\dist\treker-dnya-debug.apk" 2>&1 | Select-Object -Last 1 }
  "launch"  { & $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null; Write-Output "launched" }
  "shot"    { & $adb shell screencap -p /sdcard/_shot.png | Out-Null; & $adb pull /sdcard/_shot.png "$out\$a1" 2>&1 | Out-Null; Write-Output "shot $a1" }
  "tap"     { & $adb shell input tap $a1 $a2 | Out-Null; Write-Output "tap $a1 $a2" }
  "back"    { & $adb shell input keyevent 4 | Out-Null; Write-Output "back" }
  "swipe"   { & $adb shell input swipe $a1 $a2 $a3 $a4 300 | Out-Null; Write-Output "swiped" }
  "keyhome" { & $adb shell input keyevent 3 | Out-Null; Write-Output "home" }
}
