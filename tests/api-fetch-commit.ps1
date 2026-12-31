$repo = 'r1dimamayster-bot/treker-dnya'
$sha = '98261d1c7d7eae9e5ac43028724d3f92e4b0f395'
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }
$c = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/commits/$sha"
# зберігаємо повідомлення байт-точно як utf8 без BOM
[System.IO.File]::WriteAllBytes("F:\1127\treker-dnya\tests\_commit-msg.bin", [System.Text.Encoding]::UTF8.GetBytes($c.message))
Write-Output ("msglen " + $c.message.Length)
Write-Output ("author " + $c.author.name + " " + $c.author.email + " " + $c.author.date)
Write-Output ("committer " + $c.committer.name + " " + $c.committer.email + " " + $c.committer.date)
