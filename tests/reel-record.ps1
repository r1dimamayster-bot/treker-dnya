# reel-record.ps1 — запис екрана емулятора + хореографія дій для рілса
$adb = "F:\1127\tools\android-sdk-win\platform-tools\adb.exe"

# спочатку перезапуск апки для чистого кадру: свайп снігу нема, апка вже запущена
& $adb shell input keyevent 3 | Out-Null   # home
Start-Sleep -Milliseconds 700

# старт запису у фоні (time-limit 95с)
$proc = Start-Process -FilePath $adb -ArgumentList 'shell screenrecord --time-limit 95 /sdcard/reel.mp4' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

# запуск апки — глядач бачить відкриття
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
Start-Sleep -Seconds 5          # сплеш + завантаження + сніг видно

# 1) тап по чекбоксу завдання (виконуємо квест)
& $adb shell input tap 120 1253 | Out-Null
Start-Sleep -Seconds 4          # кільце продуктивності наповнюється, рядок зеленіє

# 2) свайп вліво — статистика
& $adb shell input swipe 900 1200 150 1200 350 | Out-Null
Start-Sleep -Seconds 4

# 3) ще свайп — далі по розділах
& $adb shell input swipe 900 1200 150 1200 350 | Out-Null
Start-Sleep -Seconds 4

# 4) повертаємось на головну (двічі вправо)
& $adb shell input swipe 150 1200 900 1200 350 | Out-Null
Start-Sleep -Milliseconds 900
& $adb shell input swipe 150 1200 900 1200 350 | Out-Null
Start-Sleep -Seconds 3

# 5) відкриваємо «Герой» у нижньому навбарі (координати для 1080x2400)
& $adb shell input tap 335 2205 | Out-Null
Start-Sleep -Seconds 4

# 6) скролимо трохи вниз — звання/досягнення
& $adb shell input swipe 540 1800 540 1000 400 | Out-Null
Start-Sleep -Seconds 4

# 7) назад на «Сьогодні»
& $adb shell input tap 108 2205 | Out-Null
Start-Sleep -Seconds 5          # фінальні секунди — сніг падає, замет внизу

# зупиняємо запис достроково (screenrecord зупиняється Ctrl-C — але adb не прокидає; чекаємо natural stop або вбиваємо)
& $adb shell pkill -INT screenrecord 2>&1 | Out-Null
Start-Sleep -Seconds 2
if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1

& $adb pull /sdcard/reel.mp4 "F:\1127\treker-dnya\tests\webshots\reel-raw.mp4" 2>&1 | Select-Object -Last 1
Write-Output "done"
