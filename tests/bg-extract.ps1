# Витягує прямі URL з файлу результатів, зшиваючи розірвані переносами рядки
$raw = Get-Content -Raw 'C:\Users\mayst\AppData\Local\Temp\devin.exe-overflows\3cad62f5\content.txt'
# зшиваємо рядки: консольний перенос розривав довгі URL — прибираємо всі переноси всередині блоку одного запису
# спосіб: зібрати все в один рядок, потім розбити за початком запису (тема | ліцензія |)
$one = ($raw -split "`r`n|`n") | ForEach-Object { $_.TrimEnd() }
$joined = $one -join ''
# тепер розбиваємо за патерном теми
$entries = [regex]::Matches($joined, '(starry sky night|misty forest|calm sea horizon|mountain meadow sunrise|night sky stars|foggy hills)\s*\|\s*(cc0|by|by-sa|cc0,by)\s*\|\s*(\d+x\d+)\s*\|\s*(https?://[^\s]+?\.jpe?g)')
$out = @()
foreach ($m in $entries) {
  $out += ($m.Groups[1].Value + ' | ' + $m.Groups[2].Value + ' | ' + $m.Groups[3].Value + ' | ' + $m.Groups[4].Value)
}
$out | Out-File -Encoding utf8 'F:\1127\treker-dnya\tests\bg-src\urls.txt'
$out.Count
