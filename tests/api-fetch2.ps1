[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$repo = 'r1dimamayster-bot/treker-dnya'
$sha = '489b469a875a0abd84c59ace8e8cd0a16a220be3'
cd F:\1127\treker-dnya
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }
$c = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/commits/$sha"
[System.IO.File]::WriteAllBytes("F:\1127\treker-dnya\tests\_commit-msg.bin", [System.Text.Encoding]::UTF8.GetBytes($c.message))
Write-Output ("msg first line: " + ($c.message -split "`n")[0])
Write-Output ("date " + $c.author.date)
