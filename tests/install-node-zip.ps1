$ErrorActionPreference = 'Stop'
$ver = 'v26.15.1'
$dest = 'F:\1127\tools'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$zip = "$env:TEMP\node-$ver-win-x64.zip"
if (-not (Test-Path "$dest\node-v26\node.exe")) {
  Write-Host "Downloading node zip..."
  Invoke-WebRequest -Uri "https://nodejs.org/dist/$ver/node-$ver-win-x64.zip" -OutFile $zip -UseBasicParsing
  Write-Host "Extracting..."
  Expand-Archive -Path $zip -DestinationPath "$dest\_node_tmp" -Force
  Move-Item "$dest\_node_tmp\node-$ver-win-x64" "$dest\node-v26" -Force
  Remove-Item "$dest\_node_tmp" -Recurse -Force
}
Write-Host "Node at: $dest\node-v26"
& "$dest\node-v26\node.exe" --version
& "$dest\node-v26\npm.cmd" --version
