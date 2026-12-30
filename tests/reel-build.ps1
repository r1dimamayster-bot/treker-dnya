# reel-build.ps1 — з сирого запису 1080x2400 робить рілс 1080x1920:
# розмитий фон + чітке відео по центру + українські підписи по таймінгу
$ffmpeg = "F:\1127\F2\data\python\dev-tools\maisterformat\reels_build\ffmpeg-master-latest-win64-gpl\bin\ffmpeg.exe"
$inp = "F:\1127\treker-dnya\tests\webshots\reel-raw.mp4"
$out = "F:\1127\treker-dnya\tests\webshots\reel-treker.mp4"
$font = "C\\:/Windows/Fonts/arialbd.ttf"

$fc = @"
[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bg];
[0:v]scale=864:-2[fg];
[bg][fg]overlay=(W-w)/2:(H-h)/2[base];
[base]drawtext=fontfile='$font':text='Надворі снігу немає? У нас — є!':fontsize=56:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=200:enable='between(t,0,6)',
drawtext=fontfile='$font':text='Виконав — відмітив ✔':fontsize=56:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=200:enable='between(t,6,12)',
drawtext=fontfile='$font':text='Квест дня дає ×2 бали':fontsize=52:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=200:enable='between(t,12,18)',
drawtext=fontfile='$font':text='Статистика і серії':fontsize=56:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=200:enable='between(t,18,26)',
drawtext=fontfile='$font':text='57 звань — від Рекрута до Генерала':fontsize=48:fontcolor=white:borderw=3:bordercolor=black@0.55:x=(w-text_w)/2:y=200:enable='between(t,26,34)',
drawtext=fontfile='$font':text='Трекер дня · treker.pp.ua':fontsize=54:fontcolor=#D3F24E:borderw=3:bordercolor=black@0.6:x=(w-text_w)/2:y=200:enable='gte(t,34)'
[v]
"@
& $ffmpeg -y -i $inp -filter_complex $fc -map '[v]' -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -movflags +faststart -an $out 2>&1 | Select-Object -Last 2
Write-Output "build-done"
