# Пуш коміту mobile-змін через GitHub REST API з точним відтворенням SHA локального коміту.
# Токен береться зі збережених git-облікових даних і нікуди не виводиться.
$ErrorActionPreference = 'Stop'
$repo = 'r1dimamayster-bot/treker-dnya'
$files = @('mobile/mobile.js','mobile/package.json','mobile/patch-android.mjs')
$wantTree = 'd439c896f5e31e97588168478f0180bfce23a731'
$wantSha  = '23858d15c5f91d216bd5c7153a56076d19e78d74'
$parentSha = '8ed127df02c085df8f48a8230af443e84e58d5de'

function Post-Json($url, $obj, $hdr) {
  $json = $obj | ConvertTo-Json -Depth 8
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json; charset=utf-8' -Body $bytes -Uri $url
}

# 1) токен зі сховища git-облікових даних (локально, без мережі)
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
if (-not $token) { Write-Output 'NO-CREDENTIAL'; exit 1 }
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }

# 2) перевіряємо, що remote main = parent
$ref = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/refs/heads/main"
if ($ref.object.sha -ne $parentSha) {
  Write-Output ("REMOTE-MOVED: " + $ref.object.sha)
  exit 1
}
Write-Output 'remote main = parent, ok'

# 3) блоби
$entries = @()
foreach ($f in $files) {
  $bytes = [System.IO.File]::ReadAllBytes("F:\1127\treker-dnya\" + ($f -replace '/', '\'))
  $b64 = [Convert]::ToBase64String($bytes)
  $blob = Post-Json "https://api.github.com/repos/$repo/git/blobs" @{ content = $b64; encoding = 'base64' } $hdr
  $entries += @{ path = $f; mode = '100644'; type = 'blob'; sha = $blob.sha }
  Write-Output ("blob ok " + $f)
}

# 4) дерево на базі remote main
$baseCommit = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/commits/$parentSha"
$tree = Post-Json "https://api.github.com/repos/$repo/git/trees" @{ base_tree = $baseCommit.tree.sha; tree = $entries } $hdr
Write-Output ("tree " + $tree.sha)
if ($tree.sha -ne $wantTree) { Write-Output 'TREE-MISMATCH — стоп, коміт не створюю'; exit 1 }

# 5) коміт з ідентичними полями
$dt = [DateTimeOffset]::FromUnixTimeSeconds(1798644009).UtcDateTime.ToString('yyyy-MM-ddTHH:mm:ssZ')
$msg = "native: локальні сповіщення в APK (Capacitor LocalNotifications)`n`nGenerated with [Devin](https://devin.ai)`n`nCo-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>"
$who = @{ name = 'Devin'; email = '158243242+devin-ai-integration[bot]@users.noreply.github.com'; date = $dt }
$commit = Post-Json "https://api.github.com/repos/$repo/git/commits" @{
  message = $msg; tree = $tree.sha; parents = @($parentSha); author = $who; committer = $who
} $hdr
Write-Output ("commit " + $commit.sha)
if ($commit.sha -ne $wantSha) { Write-Output 'SHA-MISMATCH (коміт створено, але sha інший — перевірити)'; }

# 6) оновлення ref main
$patch = Invoke-RestMethod -Method Patch -Headers $hdr -ContentType 'application/json; charset=utf-8' `
  -Body ([System.Text.Encoding]::UTF8.GetBytes((@{ sha = $commit.sha; force = $false } | ConvertTo-Json))) `
  "https://api.github.com/repos/$repo/git/refs/heads/main"
Write-Output ("PUSHED main -> " + $patch.object.sha)
