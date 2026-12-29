# генерує всі mipmap-іконки Android з icon-512.png
# вихід: mobile/android-res/ (канонічно в репо, копіюється в нативний проєкт при збірці)
from PIL import Image
from pathlib import Path

SRC = Path(__file__).parent.parent / 'icon-512.png'
OUT = Path(__file__).parent / 'android-res'
BG = (24, 37, 26, 255)  # #18251a — низ градієнта логотипа

icon = Image.open(SRC).convert('RGBA')

DENSITIES = {
    'mdpi': 1.0, 'hdpi': 1.5, 'xhdpi': 2.0, 'xxhdpi': 3.0, 'xxxhdpi': 4.0,
}

for d, mul in DENSITIES.items():
    res = OUT / f'mipmap-{d}'
    res.mkdir(parents=True, exist_ok=True)

    # класична іконка (квадратна й кругла) — логотип як є
    size = round(48 * mul)
    img = icon.resize((size, size), Image.LANCZOS)
    img.save(res / 'ic_launcher.png')
    img.save(res / 'ic_launcher_round.png')

    # adaptive foreground: логотип зменшений до 66% по центру на прозорому полотні
    fsize = round(108 * mul)
    canvas = Image.new('RGBA', (fsize, fsize), (0, 0, 0, 0))
    inner = round(fsize * 0.66)
    small = icon.resize((inner, inner), Image.LANCZOS)
    off = (fsize - inner) // 2
    canvas.paste(small, (off, off), small)
    canvas.save(res / 'ic_launcher_foreground.png')

    # adaptive background: суцільний темно-зелений
    bgimg = Image.new('RGBA', (fsize, fsize), BG)
    bgimg.save(res / 'ic_launcher_background.png')

# adaptive-icon xml
anydpi = OUT / 'mipmap-anydpi-v26'
anydpi.mkdir(parents=True, exist_ok=True)
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
(anydpi / 'ic_launcher.xml').write_text(xml, encoding='utf-8')
(anydpi / 'ic_launcher_round.xml').write_text(xml, encoding='utf-8')

print('icons ok ->', OUT)

# --- фірмові splash-екрани: темне тло + логотип по центру ---
SPLASH_BG = (22, 27, 18, 255)  # #161b12 — як boot-екран веба
SPLASHES = {
    'drawable-port-mdpi': (320, 480), 'drawable-port-hdpi': (480, 800),
    'drawable-port-xhdpi': (720, 1280), 'drawable-port-xxhdpi': (960, 1600),
    'drawable-port-xxxhdpi': (1280, 1920),
    'drawable-land-mdpi': (480, 320), 'drawable-land-hdpi': (800, 480),
    'drawable-land-xhdpi': (1280, 720), 'drawable-land-xxhdpi': (1600, 960),
    'drawable-land-xxxhdpi': (1920, 1280),
    'drawable': (480, 800),
}
for folder, (w, h) in SPLASHES.items():
    res = OUT / folder
    res.mkdir(parents=True, exist_ok=True)
    canvas = Image.new('RGBA', (w, h), SPLASH_BG)
    side = round(min(w, h) * 0.42)
    logo = icon.resize((side, side), Image.LANCZOS)
    canvas.paste(logo, ((w - side) // 2, (h - side) // 2), logo)
    canvas.save(res / 'splash.png')
print('splashes ok')
