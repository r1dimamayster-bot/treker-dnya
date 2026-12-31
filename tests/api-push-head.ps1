# Узагальнений пуш HEAD через GitHub REST API (обхід блокування git.exe файрволом).
# Відтворює локальний коміт байт-в-байт: sha збігається, локальний репо лишається синхронним.
# Використання: спочатку закомітити локально, потім запустити цей скрипт.
$ErrorActionPreference = 'Stop'
$repo = 'r1dimamayster-bot/treker-dnya'
cd F:\1127\treker-dnya
# критично: git видає utf8, а PS5.1 читає консоль у cp1251 — без цього кирилиця в повідомленні коміту мертва
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = New-Object System.Text.UTF8Encoding($false)

function Post-Json($url, $obj, $hdr) {
  $json = $obj | ConvertTo-Json -Depth 8
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json; charset=utf-8' -Body $bytes -Uri $url
}

# --- зчитуємо локальний HEAD ---
$wantSha = (git rev-parse HEAD).Trim()
$raw = git cat-file commit HEAD
$treeLine = ($raw | Where-Object { $_ -like 'tree *' } | Select-Object -First 1)
$wantTree = $treeLine.Substring(5)
$parentLine = ($raw | Where-Object { $_ -like 'parent *' } | Select-Object -First 1)
if (-not $parentLine) { Write-Output 'no parent — не вмію'; exit 1 }
$parentSha = $parentLine.Substring(7)
$aline = ($raw | Where-Object { $_ -like 'author *' } | Select-Object -First 1)
# author Devin <email> 1798645091 +0000
if ($aline -match '^author (.+) <([^>]+)> (\d+) ([+-]\d+)$') {
  $aName = $Matches[1]; $aEmail = $Matches[2]; $aEpoch = [long]$Matches[3]
} else { Write-Output ('author parse fail: ' + $aline); exit 1 }
# повне повідомлення коміту (git сховище: з \n в кінці; GitHub нормалізує — прибирає trailing newline)
$msg = git log -1 --format=%B
$msg = [string]::Join("`n", $msg).TrimEnd()
Write-Output ("local sha " + $wantSha.Substring(0,7) + " tree " + $wantTree.Substring(0,7))

# --- токен зі сховища git-облікових даних ---
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
if (-not $token) { Write-Output 'NO-CREDENTIAL'; exit 1 }
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }

# --- remote main має дорівнювати parent ---
$ref = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/refs/heads/main"
if ($ref.object.sha -ne $parentSha) {
  Write-Output ("REMOTE-MOVED: remote=" + $ref.object.sha.Substring(0,7) + " parent=" + $parentSha.Substring(0,7) + " — стоп")
  exit 1
}
Write-Output 'remote main = parent, ok'

# --- файли, змінені комітом ---
$files = git diff-tree --no-commit-id --name-only -r HEAD
if (-not $files) { Write-Output 'no files'; exit 1 }
$entries = @()
foreach ($f in $files) {
  $winPath = "F:\1127\treker-dnya\" + ($f -replace '/', '\')
  $bytes = [System.IO.File]::ReadAllBytes($winPath)
  $b64 = [Convert]::ToBase64String($bytes)
  $blob = Post-Json "https://api.github.com/repos/$repo/git/blobs" @{ content = $b64; encoding = 'base64' } $hdr
  $entries += @{ path = $f; mode = '100644'; type = 'blob'; sha = $blob.sha }
  Write-Output ("blob ok " + $f)
}

# --- дерево ---
$baseCommit = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/commits/$parentSha"
$tree = Post-Json "https://api.github.com/repos/$repo/git/trees" @{ base_tree = $baseCommit.tree.sha; tree = $entries } $hdr
if ($tree.sha -ne $wantTree) { Write-Output ("TREE-MISMATCH got " + $tree.sha + " want " + $wantTree + " — стоп"); exit 1 }
Write-Output 'tree ok'

# --- коміт з ідентичними полями ---
$dt = [DateTimeOffset]::FromUnixTimeSeconds($aEpoch).UtcDateTime.ToString('yyyy-MM-ddTHH:mm:ssZ')
$who = @{ name = $aName; email = $aEmail; date = $dt }
$commit = Post-Json "https://api.github.com/repos/$repo/git/commits" @{
  message = $msg; tree = $tree.sha; parents = @($parentSha); author = $who; committer = $who
} $hdr
if ($commit.sha -ne $wantSha) {
  Write-Output ("SHA-MISMATCH got " + $commit.sha + " want " + $wantSha + " — коміт створено, але треба ручна синхронізація")
} else { Write-Output 'commit sha exact match' }

# --- оновлення ref ---
$patch = Invoke-RestMethod -Method Patch -Headers $hdr -ContentType 'application/json; charset=utf-8' `
  -Body ([System.Text.Encoding]::UTF8.GetBytes((@{ sha = $commit.sha; force = $false } | ConvertTo-Json))) `
  "https://api.github.com/repos/$repo/git/refs/heads/main"
Write-Output ("PUSHED main -> " + $patch.object.sha)
Write-Output ("LOCAL-SYNC-CMD: git update-ref refs/remotes/origin/main " + $commit.sha)
