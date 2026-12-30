# -*- coding: utf-8 -*-
# Генерує filtergraph.txt для монтажу рілса
import os

caps = [
    (0, 6,  'Надворі снігу немає? У нас — є!'),
    (6, 11, 'Виконав — відмітив ✔'),
    (11, 15, 'Квест дня дає ×2 бали'),
    (15, 21, 'Статистика і серії'),
    (21, 28, '57 звань — від Рекрута до Генерала'),
    (28, 99, 'Трекер дня · treker.pp.ua'),
]
font = "C\\:/Windows/Fonts/arialbd.ttf"
BS = chr(92)

parts = [
    "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bg]",
    "[0:v]scale=864:-2[fg]",
    "[bg][fg]overlay=(W-w)/2:(H-h)/2[base]",
]
draws = []
for a, b, t in caps:
    lime = (a == 28)
    color = '0xD3F24E' if lime else 'white'
    fs = 50 if len(t) > 30 else 56
    t_esc = t.replace(':', BS + ':').replace("'", BS + "'")
    draws.append(
        "drawtext=fontfile='" + font + "':text='" + t_esc + "':fontsize=" + str(fs) +
        ":fontcolor=" + color + ":borderw=3:bordercolor=black@0.55" +
        ":x=(w-text_w)/2:y=200:enable='between(t," + str(a) + "," + str(b) + ")'"
    )
parts.append("[base]" + ",".join(draws) + "[v]")
out = ";\n".join(parts)
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'filtergraph.txt')
open(path, 'w', encoding='utf-8').write(out)
print('written', len(out))
