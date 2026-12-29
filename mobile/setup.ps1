$ErrorActionPreference = 'Stop'
$env:PATH = "F:\1127\tools\node-v26;$env:PATH"
Set-Location $PSScriptRoot
Write-Host "node: $(node --version), npm: $(npm --version)"
npm install --no-audit --no-fund 2>&1 | Select-Object -Last 5
node sync-web.mjs
npx cap sync android --help 2>&1 | Select-Object -First 2
Write-Host "setup done"
