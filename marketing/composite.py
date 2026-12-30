#!/usr/bin/env python3
# Компонування магазинних скриншотів: фірмовий фон + заголовок + телефонна рамка з екраном
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

M = '/mnt/f/1127/treker-dnya/marketing'
W, H = 1080, 1920
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

SHOTS = [
    ('screen-today.png', 'Кожен день — нова служба', 'Виконуй справи й заробляй військові звання'),
    ('screen-cal.png',   'Календар дисципліни',      'Прогрес за тиждень, місяць і рік — на одному екрані'),
    ('screen-hero.png',  'Від курсанта до генерала', 'Твої категорії життя — як радар сильних сторін'),
    ('screen-stats.png', 'Чесна статистика',         'Серії, відсотки, тренди — без прикрас'),
]

def vgrad(w, h, c0, c1):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        c = tuple(int(c0[i] + (c1[i] - c0[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return im

def rounded(im, rad):
    mask = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, im.size[0], im.size[1]], rad, fill=255)
    out = Image.new('RGBA', im.size)
    out.paste(im, (0, 0), mask)
    return out

for i, (src, title, sub) in enumerate(SHOTS, 1):
    bg = vgrad(W, H, (52, 73, 58), (24, 37, 26)).convert('RGBA')
    d = ImageDraw.Draw(bg)
    # тонке світлове коло-акцент
    acc = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    da = ImageDraw.Draw(acc)
    da.ellipse([W - 420, -200, W + 200, 420], fill=(213, 242, 78, 26))
    acc = acc.filter(ImageFilter.GaussianBlur(60))
    bg = Image.alpha_composite(bg, acc)
    d = ImageDraw.Draw(bg)
    # заголовки
    fsize = 72
    ft = ImageFont.truetype(FB, fsize)
    while d.textlength(title, font=ft) > W - 130 and fsize > 40:
        fsize -= 4
        ft = ImageFont.truetype(FB, fsize)
    fs = ImageFont.truetype(FR, 40)
    tw = d.textlength(title, font=ft)
    d.text(((W - tw) / 2, 150), title, font=ft, fill=(246, 201, 107))
    sw = d.textlength(sub, font=fs)
    d.text(((W - sw) / 2, 252), sub, font=fs, fill=(232, 234, 214))
    # телефонна рамка
    shot = Image.open(os.path.join(M, src)).convert('RGB')
    maxfh = 1330                      # рамка має влізти між заголовком і підписом
    pw = int((maxfh - 52) * shot.width / shot.height)
    ph = int(shot.height * pw / shot.width)
    shot = shot.resize((pw, ph), Image.LANCZOS)
    frame_pad = 26
    fw, fh = pw + frame_pad * 2, ph + frame_pad * 2
    fx, fy = (W - fw) // 2, 380
    # тінь
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sh)
    ds.rounded_rectangle([fx + 8, fy + 18, fx + fw + 8, fy + fh + 18], 84, fill=(0, 0, 0, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(30))
    bg = Image.alpha_composite(bg, sh)
    d = ImageDraw.Draw(bg)
    # корпус
    d.rounded_rectangle([fx, fy, fx + fw, fy + fh], 84, fill=(14, 18, 12), outline=(90, 102, 78), width=3)
    # екран
    scr = rounded(shot, 58)
    bg.alpha_composite(scr, (fx + frame_pad, fy + frame_pad))
    # нижній підпис-лого
    fl = ImageFont.truetype(FB, 44)
    lw = d.textlength('ТРЕКЕР ДНЯ', font=fl)
    ly = min(fy + fh + 60, H - 130)
    d.text(((W - lw) / 2, ly), 'ТРЕКЕР ДНЯ', font=fl, fill=(213, 242, 78))
    out = os.path.join(M, 'store-%d-%s' % (i, src.replace('screen-', '').replace('.png', '.png')))
    bg.convert('RGB').save(out, 'PNG')
    print(os.path.basename(out), 'ok')
print('done')
