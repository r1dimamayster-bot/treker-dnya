$ErrorActionPreference = 'Stop'
$repo = 'r1dimayster-bot/treker-dnya'
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$h1 = @{ Authorization = "Bearer $token"; 'User-Agent' = 'ps-push' }
$h2 = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }
foreach ($pair in @(@('noAccept',$h1), @('withAccept',$h2))) {
  $name = $pair[0]; $hdr = $pair[1]
  try {
    $r = Invoke-WebRequest -Headers $hdr "https://api.github.com/repos/$repo/git/refs/heads/main" -UseBasicParsing
    Write-Output ("$name IWR: " + $r.StatusCode)
  } catch { Write-Output ("$name IWR ERR: " + $_.Exception.Response.StatusCode.value__) }
  try {
    $r = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/refs/heads/main"
    Write-Output ("$name IRM: ok")
  } catch { Write-Output ("$name IRM ERR: " + $_.Exception.Message.Substring(0, [Math]::Min(80, $_.Exception.Message.Length))) }
}
