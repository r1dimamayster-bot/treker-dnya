# Завантажує офіційний інсталятор GitHub Desktop
$out = "C:\Users\mayst\Downloads\GitHubDesktopSetup.exe"
try {
  Invoke-WebRequest -UseBasicParsing -TimeoutSec 120 `
    -Uri "https://central.github.com/deployments/desktop/desktop/latest/win32" `
    -OutFile $out
  Write-Output ("downloaded " + (Get-Item $out).Length + " bytes")
} catch {
  Write-Output ("ERR: " + $_.Exception.Message)
}
