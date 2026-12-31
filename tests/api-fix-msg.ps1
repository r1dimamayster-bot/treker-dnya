# Виправлення понівеченого повідомлення коміту v337: створює коміт з правильним текстом і force-оновлює main.
$ErrorActionPreference = 'Stop'
$repo = 'r1dimamayster-bot/treker-dnya'

function Post-Json($url, $obj, $hdr) {
  $json = $obj | ConvertTo-Json -Depth 8
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json; charset=utf-8' -Body $bytes -Uri $url
}

$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }

# правильне повідомлення — байти з файлу, декодуємо явно як utf8
$msgBytes = [System.IO.File]::ReadAllBytes('F:\1127\treker-dnya\tests\_correct-msg.bin')
$msg = [System.Text.Encoding]::UTF8.GetString($msgBytes)

$dt = '2026-12-30T15:38:11Z'
$who = @{ name = 'Devin'; email = '158243242+devin-ai-integration[bot]@users.noreply.github.com'; date = $dt }
$commit = Post-Json "https://api.github.com/repos/$repo/git/commits" @{
  message = $msg
  tree = '7aa3bef8e43df8f059802e45f043862a4655ff8c'
  parents = @('62be338a8bfe10f00228a7109520daa6a2f9f39d')
  author = $who; committer = $who
} $hdr
Write-Output ("commit " + $commit.sha)

$patch = Invoke-RestMethod -Method Patch -Headers $hdr -ContentType 'application/json; charset=utf-8' `
  -Body ([System.Text.Encoding]::UTF8.GetBytes((@{ sha = $commit.sha; force = $true } | ConvertTo-Json))) `
  "https://api.github.com/repos/$repo/git/refs/heads/main"
Write-Output ("FORCE-PUSHED main -> " + $patch.object.sha)
