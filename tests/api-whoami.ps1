$ErrorActionPreference = 'Stop'
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
if (-not $token) { Write-Output 'NO-CREDENTIAL'; exit 1 }
Write-Output ("token-len " + $token.Length)
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }
try {
  $u = Invoke-RestMethod -Headers $hdr "https://api.github.com/user"
  Write-Output ("user: " + $u.login)
} catch {
  Write-Output ("user ERR: " + $_.Exception.Message)
}
