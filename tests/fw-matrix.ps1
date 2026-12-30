Write-Host "=== per-app network test (TCP connect to registry.npmjs.org:443) ==="
$target = '104.16.0.34'

function Test-Tcp($name, $exe, $args) {
  try {
    $out = & $exe $args 2>&1 | Out-String
    Write-Host "[$name] $out".Trim()
  } catch { Write-Host "[$name] EXC: $($_.Exception.Message)" }
}

# 1. powershell raw socket
try {
  $c = New-Object System.Net.Sockets.TcpClient
  $c.Connect('registry.npmjs.org', 443)
  Write-Host "[powershell.exe] connect OK: $($c.Connected)"
  $c.Close()
} catch { Write-Host "[powershell.exe] FAIL: $($_.Exception.InnerException.Message)" }

# 2. curl.exe (system)
$curlOut = & curl.exe -s -o NUL -w '%{http_code}' --max-time 8 https://registry.npmjs.org/ 2>&1
Write-Host "[curl.exe system] code: $curlOut"

# 3. node
& 'F:\1127\tools\node-v26\node.exe' -e "require('net').connect(443,'registry.npmjs.org',()=>{console.log('connect OK');process.exit(0)}).on('error',e=>console.log('FAIL',e.code))" 2>&1 | ForEach-Object { Write-Host "[node.exe] $_" }

# 4. python
python -c "import socket; s=socket.create_connection(('registry.npmjs.org',443),timeout=8); print('connect OK'); s.close()" 2>&1 | Select-Object -First 1 | ForEach-Object { Write-Host "[python.exe] $_" }

# 5. java
& 'F:\1127\tools\jdk-17\bin\java.exe' -cp "$env:TEMP\nettest" NetTest 2>&1 | Select-Object -First 1 | ForEach-Object { Write-Host "[java.exe] $_" }
if (-not (Test-Path "$env:TEMP\nettest\NetTest.class")) { Write-Host "[java.exe] (class missing, skip)" }

# 6. git
$g = & git ls-remote https://github.com/r1dimamayster-bot/treker-dnya.git HEAD 2>&1 | Select-Object -First 1
Write-Host "[git.exe] $g"

# 7. msedgewebview / chrome implied working (skip)
Write-Host ""
Write-Host "=== WFP callout drivers present ==="
Get-CimInstance Win32_SystemDriver -ErrorAction SilentlyContinue | Where-Object { $_.State -eq 'Running' -and $_.PathName -notmatch 'system32\\drivers\\(tcpip|netbt|afd|wfplwfs|netio)' } | Where-Object { $_.Name -match 'wfp|filter|fw|net|defend|guard' } | Select-Object Name, DisplayName, PathName | Format-List | Out-String -Width 180 | Write-Host
