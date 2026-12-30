$dst = "$env:TEMP\pscopy"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item "$PSHOME\powershell.exe" "$dst\powershell-copy.exe" -Force
Write-Host "=== renamed powershell copy test ==="
& "$dst\powershell-copy.exe" -NoProfile -Command "try { (New-Object System.Net.Sockets.TcpClient('registry.npmjs.org',443)).Connected.ToString() + ' CONNECTED' } catch { 'FAIL: ' + `$_.Exception.InnerException.Message }" 2>&1

Write-Host "=== cmd.exe copy test ==="
Copy-Item "$env:SystemRoot\System32\cmd.exe" "$dst\cmd-copy.exe" -Force
& "$dst\cmd-copy.exe" /c "curl.exe -s -o NUL -w %{http_code} --max-time 6 https://registry.npmjs.org/" 2>&1

Write-Host "=== powershell in-place but curl child ==="
& curl.exe -s -o NUL -w 'curl direct: %{http_code}\n' --max-time 6 https://registry.npmjs.org/

Write-Host "=== check DefenderUI Pro / lockdown strings in exe ==="
$bytes = [System.IO.File]::ReadAllText('C:\Program Files\DefenderUI\DefenderUI.exe.config')
Write-Host $bytes
