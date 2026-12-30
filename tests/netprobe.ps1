try {
  $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 6 "https://github.com"
  Write-Output ("github.com: " + $r.StatusCode)
} catch {
  Write-Output ("github.com ERR: " + $_.Exception.Message)
}
try {
  $r2 = Invoke-WebRequest -UseBasicParsing -TimeoutSec 6 "https://treker.pp.ua/version.json"
  Write-Output ("treker.pp.ua: " + $r2.Content)
} catch {
  Write-Output ("treker.pp.ua ERR: " + $_.Exception.Message)
}
