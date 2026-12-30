# reel-record2.ps1 — другий дубль: з урахуванням діалогу оцінки й екрана Героя
$adb = "F:\1127\tools\android-sdk-win\platform-tools\adb.exe"

& $adb shell input keyevent 3 | Out-Null   # home
Start-Sleep -Milliseconds 700
& $adb shell input keyevent 4 | Out-Null   # back на випадок модалки
Start-Sleep -Milliseconds 500

$proc = Start-Process -FilePath $adb -ArgumentList 'shell screenrecord --time-limit 90 /sdcard/reel2.mp4' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

# t=0: запуск апки — сніг, головна
& $adb shell monkey -p ua.pp.treker -c android.intent.category.LAUNCHER 1 2>&1 | Out-Null
Start-Sleep -Seconds 5

# t=5: тап по чекбоксу завдання
& $adb shell input tap 120 1253 | Out-Null
Start-Sleep -Seconds 2

# t=7: у діалозі оцінки — тапаємо повзунок оцінки на 9 (x≈923) і підтверджуємо
& $adb shell input tap 923 1090 | Out-Null
Start-Sleep -Milliseconds 800
& $adb shell input tap 760 1536 | Out-Null   # ✓ Виконано
Start-Sleep -Seconds 5                        # t≈10-14: рядок зеленіє, кільце наповнюється

# t=14: екран «Герой»
& $adb shell input tap 335 2205 | Out-Null
Start-Sleep -Seconds 5

# t=19: скрол вниз — радар категорій, продуктивність
& $adb shell input swipe 540 1700 540 900 400 | Out-Null
Start-Sleep -Seconds 5

# t=24: «Статистика»
& $adb shell input tap 541 2205 | Out-Null
Start-Sleep -Seconds 4

# t=28: назад на «Сьогодні» — фінал зі снігом
& $adb shell input tap 131 2205 | Out-Null
Start-Sleep -Seconds 7

& $adb shell pkill -INT screenrecord 2>&1 | Out-Null
Start-Sleep -Seconds 2
if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1
& $adb pull /sdcard/reel2.mp4 "F:\1127\treker-dnya\tests\webshots\reel2-raw.mp4" 2>&1 | Select-Object -Last 1
Write-Output "done"
