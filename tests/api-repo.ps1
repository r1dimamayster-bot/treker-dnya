$ErrorActionPreference = 'Stop'
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }
try {
  $r = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/r1dimamayster-bot/treker-dnya"
  Write-Output ("repo: " + $r.full_name + " default-branch: " + $r.default_branch + " private: " + $r.private)
} catch {
  Write-Output ("repo ERR: " + $_.Exception.Message)
}
try {
  $repos = Invoke-RestMethod -Headers $hdr "https://api.github.com/user/repos?per_page=20"
  Write-Output ("visible repos: " + ($repos | ForEach-Object { $_.full_name }) -join ', ')
} catch {
  Write-Output ("repos ERR: " + $_.Exception.Message)
}
