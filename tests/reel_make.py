# -*- coding: utf-8 -*-
# Монтаж рілса: сирий запис 1080x2400 → 1080x1920 з розмитим фоном і підписами.
# Запуск: python3 reel_make.py  (ffmpeg.exe викликається через WSL-interop)
import subprocess, os

FFMPEG = "/mnt/f/1127/F2/data/python/dev-tools/maisterformat/reels_build/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe"
INP = "reel2-raw.mp4"
OUT = "reel-treker2.mp4"
WS = "/mnt/f/1127/treker-dnya/tests/webshots"
BS = chr(92)

caps = [
    (0, 5,  'Надворі снігу немає? У нас — є!'),
    (5, 11, 'Виконав — відмітив!'),
    (11, 16, 'Квест дня дає ×2 бали'),
    (16, 22, '57 звань: від Рекрута до Генерала'),
    (22, 28, 'Продуктивність і форма'),
    (28, 99, 'Трекер дня · treker.pp.ua'),
]
font = "C" + BS + ":/Windows/Fonts/arialbd.ttf"

parts = [
    "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bg]",
    "[0:v]scale=864:-2[fg]",
    "[bg][fg]overlay=(W-w)/2:(H-h)/2[base]",
]
draws = []
for a, b, t in caps:
    color = '0xD3F24E' if a == 28 else 'white'
    fs = 44 if len(t) > 30 else 52
    t_esc = t.replace(':', BS + ':').replace("'", BS + "'")
    draws.append(
        "drawtext=fontfile='" + font + "':text='" + t_esc + "':fontsize=" + str(fs) +
        ":fontcolor=" + color + ":box=1:boxcolor=black@0.45:boxborderw=18" +
        ":x=(w-text_w)/2:y=170:enable='between(t," + str(a) + "," + str(b) + ")'"
    )
parts.append("[base]" + ",".join(draws) + "[v]")
graph = ";".join(parts)

cmd = [FFMPEG, "-y", "-i", INP, "-filter_complex", graph, "-map", "[v]",
       "-c:v", "libx264", "-preset", "medium", "-crf", "21",
       "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", OUT]
r = subprocess.run(cmd, cwd=WS, capture_output=True, text=True, timeout=600)
tail = (r.stderr or "").strip().splitlines()[-3:]
print("rc", r.returncode)
for line in tail:
    print(line)
print("exists", os.path.exists(os.path.join(WS, OUT)))
