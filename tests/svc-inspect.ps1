Write-Host "=== running non-Microsoft services ==="
Get-CimInstance Win32_Service | Where-Object { $_.State -eq 'Running' } | ForEach-Object {
  $path = $_.PathName
  if ($path -and $path -notmatch 'system32|SysWOW64|WindowsApps\\Microsoft') {
    "{0} | {1}" -f $_.Name, $path
  }
} | Out-String -Width 220 | Write-Host

Write-Host "=== DefenderUI service details ==="
Get-CimInstance Win32_Service -Filter "Name like '%Defender%'" | Select-Object Name, State, PathName | Format-List | Out-String -Width 200 | Write-Host

Write-Host "=== check: is plain HTTP blocked too, or only HTTPS? ==="
& curl.exe -s -o NUL -w 'http code: %{http_code}\n' --max-time 6 http://neverssl.com/ 2>&1
& curl.exe -s -o NUL -w 'https code: %{http_code}\n' --max-time 6 https://neverssl.com/ 2>&1

Write-Host "=== check: does ping work? (ICMP not tcp) ==="
ping -n 1 -w 2000 8.8.8.8 2>&1 | Select-Object -First 2
