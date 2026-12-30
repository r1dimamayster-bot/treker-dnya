Write-Host "--- python net test ---"
python -c "import urllib.request; print('python ok:', urllib.request.urlopen('https://registry.npmjs.org/', timeout=10).status)" 2>&1 | Select-Object -First 2
Write-Host "--- node from user profile copy ---"
$dest = "$env:LOCALAPPDATA\nodetest"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item 'F:\1127\tools\node-v26\node.exe' "$dest\node.exe" -Force
& "$dest\node.exe" -e "fetch('https://registry.npmjs.org/').then(r=>console.log('node copy ok',r.status)).catch(e=>console.log('ERR',e.cause&&e.cause.code))" 2>&1 | Select-Object -First 2
Write-Host "--- node loopback dns test ---"
& 'F:\1127\tools\node-v26\node.exe' -e "require('dns').lookup('registry.npmjs.org',(e,a)=>console.log(e?('dns ERR '+e.code):('dns ok '+a)))" 2>&1 | Select-Object -First 2
