cd F:\1127\treker-dnya
$out = git push 2>&1
$out | Out-String | Write-Output
Write-Output "EXIT=$LASTEXITCODE"
