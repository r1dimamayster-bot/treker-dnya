$adb = 'F:\1127\tools\android-sdk-win\platform-tools\adb.exe'
Write-Host "== ping test =="
& $adb shell ping -c 2 -W 3 8.8.8.8 2>&1 | Select-Object -Last 2
Write-Host "== dns+https test =="
& $adb shell "curl -s -o /dev/null -w '%{http_code}' --max-time 8 https://fppjzvlisozfooglzigb.supabase.co/auth/v1/health" 2>&1 | Select-Object -First 1
