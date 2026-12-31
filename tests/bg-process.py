#!/usr/bin/env python3
# Обробка фонів: center-crop до 1080x1620, JPEG q78 + генерація абстрактних bg5/bg7
import math, os, random
from PIL import Image, ImageDraw, ImageFilter

SRC = '/mnt/f/1127/treker-dnya/tests/bg-src'
DST = '/mnt/f/1127/treker-dnya/bg-presets'
TW, TH = 1080, 1620

def crop_portrait(im):
    im = im.convert('RGB')
    w, h = im.size
    tr = TW / TH
    if w / h > tr:  # ширше — ріжемо по ширині
        nw = int(h * tr)
        x = (w - nw) // 2
        im = im.crop((x, 0, x + nw, h))
    else:
        nh = int(w / tr)
        y = (h - nh) // 4  # трохи вище центра — горизонт лишається в кадрі
        im = im.crop((0, y, w, y + nh))
    return im.resize((TW, TH), Image.LANCZOS)

def save(im, name):
    im.save(os.path.join(DST, name), 'JPEG', quality=78, optimize=True)
    print(name, os.path.getsize(os.path.join(DST, name)) // 1024, 'kB')

# --- фото ---
mapping = {
    'bg1.src.jpg': 'bg1.jpg',
    'bg2.src.jpg': 'bg2.jpg',
    'bg3b.src.jpg': 'bg3.jpg',
    'bg4.src.jpg': 'bg4.jpg',
    'bg6.src.jpg': 'bg6.jpg',
}
for src, dst in mapping.items():
    p = os.path.join(SRC, src)
    im = Image.open(p)
    save(crop_portrait(im), dst)

random.seed(7)

def gradient(w, h, stops):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]
            t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                k = (t - t0) / max(t1 - t0, 1e-6)
                c = tuple(int(c0[j] + (c1[j] - c0[j]) * k) for j in range(3))
                d.line([(0, y), (w, y)], fill=c)
                break
    return im

def grain(im, strength=10):
    px = im.load()
    w, h = im.size
    for _ in range(w * h // 6):
        x, y = random.randrange(w), random.randrange(h)
        r, g, b = px[x, y]
        v = random.randint(-strength, strength)
        px[x, y] = (max(0, min(255, r + v)), max(0, min(255, g + v)), max(0, min(255, b + v)))
    return im

# --- bg5: теплий лаймово-оливковий ранковий туман з боке (фірмова гама) ---
im = gradient(TW, TH, [(0, (228, 232, 173)), (0.45, (178, 196, 110)), (1, (94, 122, 60))])
ov = Image.new('RGBA', (TW, TH), (0, 0, 0, 0))
d = ImageDraw.Draw(ov)
for _ in range(46):
    x, y = random.randrange(TW), random.randrange(TH)
    r = random.randint(30, 150)
    alpha = random.randint(12, 42)
    col = random.choice([(255, 250, 200, alpha), (220, 240, 170, alpha), (255, 255, 235, alpha)])
    d.ellipse([x - r, y - r, x + r, y + r], fill=col)
ov = ov.filter(ImageFilter.GaussianBlur(24))
im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')
save(grain(im, 7), 'bg5.jpg')

# --- bg7: глибока ніч — зорі, місячне сяйво, силуети гір ---
im = gradient(TW, TH, [(0, (8, 12, 34)), (0.55, (22, 32, 66)), (0.8, (38, 52, 92)), (1, (12, 18, 40))])
d = ImageDraw.Draw(im)
# зорі
for _ in range(420):
    x = random.randrange(TW)
    y = random.randrange(int(TH * 0.75))
    b = random.randint(90, 255)
    r = random.choice([1, 1, 1, 2])
    d.ellipse([x - r, y - r, x + r, y + r], fill=(b, b, min(255, b + 12)))
# кілька великих зірок з хрестиком
for _ in range(14):
    x = random.randrange(TW)
    y = random.randrange(int(TH * 0.6))
    d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 255, 255))
    d.line([(x - 5, y), (x + 5, y)], fill=(200, 210, 255), width=1)
    d.line([(x, y - 5), (x, y + 5)], fill=(200, 210, 255), width=1)
# місяць-сяйво
glow = Image.new('RGBA', (TW, TH), (0, 0, 0, 0))
dg = ImageDraw.Draw(glow)
mx, my, mr = int(TW * 0.72), int(TH * 0.18), 150
for i in range(mr, 0, -6):
    dg.ellipse([mx - i, my - i, mx + i, my + i], fill=(220, 228, 255, int(60 * (1 - i / mr))))
dg.ellipse([mx - 46, my - 46, mx + 46, my + 46], fill=(238, 243, 255, 235))
glow = glow.filter(ImageFilter.GaussianBlur(8))
im = Image.alpha_composite(im.convert('RGBA'), glow).convert('RGB')
d = ImageDraw.Draw(im)
# силуети гір — два шари
for layer, base, col in [(1, 0.66, (14, 20, 40)), (2, 0.78, (6, 9, 22))]:
    pts = [(0, TH)]
    y0 = TH * base
    x = 0
    random.seed(40 + layer)
    while x <= TW:
        pts.append((x, y0 + random.randint(-90, 90)))
        x += random.randint(60, 140)
    pts.append((TW, TH))
    d.polygon(pts, fill=col)
save(grain(im, 6), 'bg7.jpg')

print('done')
