# Тест міграції фото: (1) сідування великого фото, (2) завантаження апки з тим самим профілем,
# (3) перевірка що фото в сховищі стиснене.
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$prof = "F:\1127\treker-dnya\tests\chrome-migprof"

# крок 1: сідування
& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=6000 --dump-dom "http://localhost:53315/test-mig.html" 2>$null | Out-Null
Write-Output "step1 seed done"

# крок 2: завантаження апки — міграція має відпрацювати при boot.
# результат читаємо через evaluate сторінки-дзеркала: пишемо probe html що виводить довжину фото
$probe = @'
<!DOCTYPE html><html><body><script>
try {
  const raw = localStorage.getItem('habitTracker.v1');
  const acc = JSON.parse(raw);
  const p = acc.accounts.t1.profile.photo || '';
  document.body.textContent = 'PHOTOLEN=' + p.length + ' TYPE=' + p.slice(0, 30);
} catch (e) { document.body.textContent = 'ERR ' + e.message; }
</script></body></html>
'@
Set-Content -Path "F:\1127\treker-dnya\test-probe.html" -Value $probe -Encoding utf8

& $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=15000 --dump-dom "http://localhost:53315/index.html" 2>$null | Out-Null
Write-Output "step2 app boot done"

$out = & $chrome --headless --disable-gpu --no-first-run --user-data-dir="$prof" --virtual-time-budget=4000 --dump-dom "http://localhost:53315/test-probe.html" 2>$null
$m = [regex]::Match($out, 'PHOTOLEN=(\d+)')
if ($m.Success) { Write-Output ("RESULT len=" + $m.Groups[1].Value) } else { Write-Output ("RAW: " + $out.Substring(0, [Math]::Min(300, $out.Length))) }
