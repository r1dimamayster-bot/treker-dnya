try {
  $r = Invoke-RestMethod -Uri 'https://api.github.com' -TimeoutSec 10
  Write-Output 'API-OK'
} catch {
  Write-Output ('FAIL: ' + $_.Exception.Message)
}
