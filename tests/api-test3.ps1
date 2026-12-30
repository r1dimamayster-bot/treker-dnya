# Діагностика: чи читаємо refs взагалі без токена (публічний репо)
try {
  $r = Invoke-WebRequest "https://api.github.com/repos/r1dimamayster-bot/treker-dnya/git/refs/heads/main" -UseBasicParsing -Headers @{ 'User-Agent' = 'ps' }
  Write-Output ("noauth refs: " + $r.StatusCode + " len " + $r.Content.Length)
} catch {
  Write-Output ("noauth refs ERR: " + $_.Exception.Response.StatusCode.value__)
}
# і список усіх refs
try {
  $r2 = Invoke-WebRequest "https://api.github.com/repos/r1dimamayster-bot/treker-dnya/git/refs" -UseBasicParsing -Headers @{ 'User-Agent' = 'ps' }
  Write-Output ("noauth allrefs: " + $r2.StatusCode)
} catch {
  Write-Output ("noauth allrefs ERR: " + $_.Exception.Response.StatusCode.value__)
}
# branches REST (інший неймспейс API)
try {
  $r3 = Invoke-WebRequest "https://api.github.com/repos/r1dimamayster-bot/treker-dnya/branches/main" -UseBasicParsing -Headers @{ 'User-Agent' = 'ps' }
  Write-Output ("noauth branch: " + $r3.StatusCode)
} catch {
  Write-Output ("noauth branch ERR: " + $_.Exception.Response.StatusCode.value__)
}
