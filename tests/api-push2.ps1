# Пуш через GitHub API з повторами (мережа мрячить — частина запитів падає з дивними 404)
$ErrorActionPreference = 'Stop'
$repo = 'r1dimayster-bot/treker-dnya'
$files = @('app.html','app.js','game.js','index.html','styles.css','sw.js','version.json')
$msg = @'
v334: десктоп-адаптивність і персоналізовані звання

- «Ще» на десктопі більше не дублює вкладки (лише профіль/тема/синх) і не світиться разом з активним розділом
- календар місяця ширший на десктопі (880px), теплова мапа + графік місяців у дві колонки на широких екранах
- модалка звання: персональна математика — скільки кроків лишилось, темпи, чи реально цього року, як комбінувати квести й серії
'@

$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
if (-not $token) { Write-Output 'NO-CREDENTIAL'; exit 1 }
$script:hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }

function GHub($method, $url, $body) {
  for ($try = 1; $try -le 8; $try++) {
    try {
      if ($body) {
        return Invoke-RestMethod -Method $method -Headers $script:hdr -ContentType 'application/json' -Body $body -Uri $url
      }
      return Invoke-RestMethod -Method $method -Headers $script:hdr -Uri $url
    } catch {
      if ($try -eq 8) { throw }
      Start-Sleep -Milliseconds 700
    }
  }
}

# 1) поточний main (з повторами)
$ref = GHub Get "https://api.github.com/repos/$repo/git/refs/heads/main"
if ($ref -is [array]) { $ref = $ref[0] }
$mainSha = $ref.object.sha
$baseCommit = GHub Get "https://api.github.com/repos/$repo/git/commits/$mainSha"
Write-Output ("base " + $mainSha.Substring(0,7))

# 2) блоби
$entries = @()
foreach ($f in $files) {
  $bytes = [System.IO.File]::ReadAllBytes("F:\1127\treker-dnya\$f")
  $b64 = [Convert]::ToBase64String($bytes)
  $blob = GHub Post "https://api.github.com/repos/$repo/git/blobs" (@{ content = $b64; encoding = 'base64' } | ConvertTo-Json)
  $entries += @{ path = $f; mode = '100644'; type = 'blob'; sha = $blob.sha }
  Write-Output ("blob " + $f)
}

# 3) дерево → коміт → ref
$tree = GHub Post "https://api.github.com/repos/$repo/git/trees" (@{ base_tree = $baseCommit.tree.sha; tree = $entries } | ConvertTo-Json -Depth 5)
$commitBody = @{
  message = $msg
  tree = $tree.sha
  parents = @($mainSha)
  author = @{ name = 'Devin'; email = '158243242+devin-ai-integration[bot]@users.noreply.github.com'; date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') }
} | ConvertTo-Json -Depth 5
$commit = GHub Post "https://api.github.com/repos/$repo/git/commits" $commitBody
GHub Patch "https://api.github.com/repos/$repo/git/refs/heads/main" (@{ sha = $commit.sha } | ConvertTo-Json) | Out-Null
Write-Output ("pushed " + $commit.sha.Substring(0,7))
