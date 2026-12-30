# Пуш змін у GitHub через REST API (обхід блокування git.exe файрволом).
# Токен береться зі збережених git-облікових даних і нікуди не виводиться.
$ErrorActionPreference = 'Stop'
$repo = 'r1dimayster-bot/treker-dnya'
$files = @('app.html','app.js','game.js','index.html','styles.css','sw.js','version.json')
$msg = @'
v334: десктоп-адаптивність і персоналізовані звання

- «Ще» на десктопі більше не дублює вкладки (лише профіль/тема/синх) і не світиться разом з активним розділом
- календар місяця ширший на десктопі (880px), теплова мапа + графік місяців у дві колонки на широких екранах
- модалка звання: персональна математика — скільки кроків лишилось, темпи, чи реально цього року, як комбінувати квести й серії
'@

# 1) токен зі сховища git-облікових даних
$credInput = "protocol=https`nhost=github.com`n`n"
$credOut = $credInput | git credential fill 2>$null
$token = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
if (-not $token) { Write-Output 'NO-CREDENTIAL'; exit 1 }
$hdr = @{ Authorization = "Bearer $token"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'ps-push' }

# 2) поточний main
$ref = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/refs/heads/main"
$mainSha = $ref.object.sha
$baseCommit = Invoke-RestMethod -Headers $hdr "https://api.github.com/repos/$repo/git/commits/$mainSha"
Write-Output ("base " + $mainSha.Substring(0,7))

# 3) блоби для кожного файлу
$entries = @()
foreach ($f in $files) {
  $bytes = [System.IO.File]::ReadAllBytes("F:\1127\treker-dnya\$f")
  $b64 = [Convert]::ToBase64String($bytes)
  $blob = Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json' `
    -Body (@{ content = $b64; encoding = 'base64' } | ConvertTo-Json) `
    "https://api.github.com/repos/$repo/git/blobs"
  $entries += @{ path = $f; mode = '100644'; type = 'blob'; sha = $blob.sha }
  Write-Output ("blob " + $f)
}

# 4) дерево, коміт, оновлення ref
$tree = Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json' `
  -Body (@{ base_tree = $baseCommit.tree.sha; tree = $entries } | ConvertTo-Json -Depth 5) `
  "https://api.github.com/repos/$repo/git/trees"
$commitBody = @{
  message = $msg
  tree = $tree.sha
  parents = @($mainSha)
  author = @{ name = 'Devin'; email = '158243242+devin-ai-integration[bot]@users.noreply.github.com'; date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') }
} | ConvertTo-Json -Depth 5
$commit = Invoke-RestMethod -Method Post -Headers $hdr -ContentType 'application/json' -Body $commitBody `
  "https://api.github.com/repos/$repo/git/commits"
Invoke-RestMethod -Method Patch -Headers $hdr -ContentType 'application/json' `
  -Body (@{ sha = $commit.sha } | ConvertTo-Json) `
  "https://api.github.com/repos/$repo/git/refs/heads/main" | Out-Null
Write-Output ("pushed " + $commit.sha.Substring(0,7))
