$ErrorActionPreference = 'Stop'
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$hdr = @{ Authorization = "Bearer $token"; 'User-Agent' = 'ps-push' }
$r = Invoke-WebRequest -Headers $hdr "https://api.github.com/user" -UseBasicParsing
Write-Output ("scopes: [" + $r.Headers['X-OAuth-Scopes'] + "]")
Write-Output ("accepted: [" + $r.Headers['X-Accepted-OAuth-Scopes'] + "]")
# пробуємо refs з тим самим токеном і виводимо заголовки відповіді
try {
  $r2 = Invoke-WebRequest -Headers $hdr "https://api.github.com/repos/r1dimamayster-bot/treker-dnya/git/refs/heads/main" -UseBasicParsing
  Write-Output ("refs plural status " + $r2.StatusCode)
} catch {
  Write-Output ("refs plural ERR " + $_.Exception.Response.StatusCode.value__ + " accepted-scopes: " + $_.Exception.Response.Headers['X-Accepted-GitHub-Permissions'])
}
