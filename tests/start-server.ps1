# Запуск локального сервера для тестів (порт 53315)
$repo = 'F:\1127\treker-dnya'
$running = Get-NetTCPConnection -LocalPort 53315 -State Listen -ErrorAction SilentlyContinue
if (-not $running) {
  Start-Process -FilePath 'python' -ArgumentList '-m','http.server','53315' -WorkingDirectory $repo -WindowStyle Hidden
  Start-Sleep 2
}
try {
  $r = Invoke-WebRequest -Uri 'http://localhost:53315/index.html' -UseBasicParsing -TimeoutSec 5
  Write-Output ("HTTP " + $r.StatusCode)
} catch {
  Write-Output "FAIL: $($_.Exception.Message)"
}
