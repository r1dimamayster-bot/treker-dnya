#!/usr/bin/env python3
# Промо-відео 15с вертикальне (1080x1920, 30fps) — кадри стрімляться напряму в ffmpeg
import subprocess, sys, math, os
from PIL import Image, ImageDraw, ImageFont

M = '/mnt/f/1127/treker-dnya/marketing'
W, H, FPS, DUR = 1080, 1920, 30, 15
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
GOLD = (240, 194, 94)
GOLD_D = (217, 155, 50)
CREAM = (232, 234, 214)
LIME = (213, 242, 78)
MUTED = (168, 177, 152)
GRAY = (57, 66, 47)
BLUE = (0, 91, 187)
YELLOW = (255, 213, 0)

def bg_frame():
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    c0, c1 = (52, 73, 58), (22, 33, 23)
    for y in range(0, H, 4):
        t = y / H
        c = tuple(int(c0[i] + (c1[i] - c0[i]) * t) for i in range(3))
        d.rectangle([0, y, W, y + 4], fill=c)
    return im

BG = bg_frame()

def draw_mark(canvas, cx, cy, scale, sun_col, check_col, clip_frac=None):
    """Малює мітку лого. cx,cy — центр bbox мітки. scale — px на svg-одиницю.
       clip_frac: якщо задано (0..1) — малює лише нижні frac частини (для wipe)."""
    d = ImageDraw.Draw(canvas)
    # svg-координати: bbox x94..418 y126..402, центр (256,264)
    def T(x, y):
        return (cx + (x - 256) * scale, cy + (y - 264) * scale)
    def layer(draw_fn):
        if clip_frac is None:
            draw_fn(d)
        else:
            # окремий шар, обрізаний знизу вгору
            hlf = int(900 * scale) + 80
            tmp = Image.new('RGBA', (W, hlf * 2), (0, 0, 0, 0))
            td = ImageDraw.Draw(tmp)
            # тимчасово зсуваємо центр у середину tmp
            global cx, cy
            ocx, ocy = cx, cy
            cx, cy = W // 2, hlf
            draw_fn(td)
            cx, cy = ocx, ocy
            hh = int(hlf * 2 * clip_frac)
            top = hlf * 2 - hh
            tmp2 = tmp.crop((0, top, W, hlf * 2))
            canvas.alpha_composite(tmp2, (0, int(cy - hlf + top)))
    # сонце
    def sun(dd):
        sx, sy = T(190, 172)
        r = 27 * scale
        import math as mm
        for k in range(8):
            a = mm.radians(k * 45)
            tipx, tipy = sx + mm.sin(a) * 46 * scale, sy - mm.cos(a) * 46 * scale
            bx, by = sx + mm.sin(a) * 24 * scale, sy - mm.cos(a) * 24 * scale
            px, py = mm.cos(a) * 6.5 * scale, mm.sin(a) * 6.5 * scale
            dd.polygon([(tipx, tipy), (bx - px, by - py), (bx + px, by + py)], fill=sun_col)
        dd.ellipse([sx - r, sy - r, sx + r, sy + r], fill=sun_col)
    def check(dd):
        pts = [T(120, 290), T(206, 376), T(392, 190)]
        wpx = int(52 * scale)
        dd.line([pts[0], pts[1]], fill=check_col, width=wpx)
        dd.line([pts[1], pts[2]], fill=check_col, width=wpx)
        rr = wpx / 2
        for p in pts:
            dd.ellipse([p[0] - rr, p[1] - rr, p[0] + rr, p[1] + rr], fill=check_col)
    if clip_frac is None:
        sun(d); check(d)
    else:
        layer(sun); layer(check)

def flag_mark(canvas, cx, cy, scale):
    """Мітка в кольорах прапора: синій верх, жовтий низ (горизонтальний розподіл)."""
    tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw_mark(tmp, cx, cy, scale, GOLD, BLUE)   # сонце золоте, галочка синя (верх)
    # жовта нижня половина галочки: малюємо окремо з обрізкою
    d = ImageDraw.Draw(canvas)
    canvas.alpha_composite(tmp)

# ---------- сегменти ----------
def ease(t):
    return t * t * (3 - 2 * t)

def text_center(d, y, txt, font, fill):
    tw = d.textlength(txt, font=font)
    d.text(((W - tw) / 2, y), txt, font=font, fill=fill)

shots = []
for s in ['screen-today.png', 'screen-cal.png', 'screen-hero.png']:
    im = Image.open(os.path.join(M, s)).convert('RGB')
    pw = 700
    ph = int(im.height * pw / im.width)
    shots.append(im.resize((pw, ph), Image.LANCZOS))

def rounded(im, rad):
    mask = Image.new('L', im.size, 0)
    dd = ImageDraw.Draw(mask)
    dd.rounded_rectangle([0, 0, im.size[0], im.size[1]], rad, fill=255)
    out = Image.new('RGBA', im.size)
    out.paste(im, (0, 0), mask)
    return out
shots = [rounded(s, 40) for s in shots]

def paste_shot(frame, idx, x, y):
    s = shots[idx]
    # рамка
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle([x - 12, y - 12, x + s.width + 12, y + s.height + 12], 56, fill=(14, 18, 12), outline=(90, 102, 78), width=2)
    frame.alpha_composite(s, (int(x), int(y)))

def frame_at(tsec):
    f = BG.copy().convert('RGBA')
    d = ImageDraw.Draw(f)
    cx, cy = W // 2, H // 2 - 100
    sc = 2.6

    if tsec < 2.4:
        # A: сіра мітка + wipe прапором знизу вгору
        t = tsec / 2.4
        z = 0.9 + 0.1 * ease(min(1, tsec / 1.2))
        draw_mark(f, cx, cy, sc * z, GRAY, GRAY)
        if tsec > 0.3:
            frac = ease(min(1, (tsec - 0.3) / 1.6))
            # прапорна копія з wipe — синьо-жовта: малюємо через маску
            tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            draw_mark(tmp, cx, cy, sc * z, GOLD, BLUE)
            tmpy = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            draw_mark(tmpy, cx, cy, sc * z, GOLD, YELLOW)
            # верх — синій, низ — жовтий: розріз по центру мітки
            cut = int(cy)
            upper = tmp.crop((0, 0, W, cut))
            lower = tmpy.crop((0, cut, W, H))
            combo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            combo.alpha_composite(upper, (0, 0))
            combo.alpha_composite(lower, (0, cut))
            hmark = int(276 * sc * z)
            hh = int(hmark * frac)
            ytop = int(cy + hmark / 2) - hh
            vis = combo.crop((0, ytop, W, int(cy + hmark / 2 + 60)))
            f.alpha_composite(vis, (0, ytop))
        ft = ImageFont.truetype(FB, 44)
        if tsec > 1.6:
            text_center(d, int(cy + 330), 'ТРЕКЕР ДНЯ', ft, CREAM)
        return f
    elif tsec < 4.4:
        # B: мітка менша вгорі, слоган з'являється
        tt = ease(min(1, (tsec - 2.4) / 0.8))
        my = cy - int(320 * tt)
        msc = sc * (1 - 0.45 * tt)
        draw_mark(f, cx, my, msc, GOLD, GOLD)
        ft = ImageFont.truetype(FB, 62)
        lines = ['Від курсанта до генерала —', 'один день за раз']
        for i, ln in enumerate(lines):
            start = 2.7 + i * 0.7
            if tsec > start:
                a = ease(min(1, (tsec - start) / 0.6))
                yy = int(H * 0.52 + i * 96 + (1 - a) * 40)
                # емуляція прозорості — малюємо на шарі
                layer = Image.new('RGBA', (W, 140), (0, 0, 0, 0))
                ld = ImageDraw.Draw(layer)
                tw = ld.textlength(ln, font=ft)
                ld.text(((W - tw) / 2, 0), ln, font=ft, fill=CREAM + (int(255 * a),))
                f.alpha_composite(layer, (0, yy))
        return f
    elif tsec < 10.9:
        # C: скриншоти — слайди по 2.2с
        seg = (tsec - 4.4) / 6.5
        idx = min(2, int(seg * 3))
        lt = (seg * 3) - idx  # 0..1 всередині слайда
        s = shots[idx]
        y = int((H - s.height) / 2) + 40
        if lt < 0.25:
            x = int(W + (0 - W) * ease(lt / 0.25) - (W - (W - s.width) / 2) * 0 + (W - (W - s.width) / 2 - W) * ease(lt / 0.25) * 0)
            x = int(W - (W - (W - s.width) / 2) * ease(lt / 0.25))
        elif lt > 0.8:
            x = int((W - s.width) / 2 - ((W - s.width) / 2 + s.width + 40) * ease((lt - 0.8) / 0.2))
        else:
            x = int((W - s.width) / 2)
        paste_shot(f, idx, x, y)
        # підписи слайдів
        caps = ['Кожен день — нова служба', 'Календар дисципліни', 'Від курсанта до генерала']
        ft = ImageFont.truetype(FB, 58)
        if 0.15 < lt < 0.9:
            text_center(d, 200, caps[idx], ft, GOLD)
        return f
    else:
        # D: фінальна картка
        tt = ease(min(1, (tsec - 10.9) / 0.9))
        pulse = 1 + 0.02 * math.sin((tsec - 10.9) * 4)
        draw_mark(f, cx, H // 2 - 320, 2.0 * tt * pulse, GOLD, GOLD)
        if tt > 0.3:
            ft = ImageFont.truetype(FB, 76)
            text_center(d, H // 2 - 60, 'ТРЕКЕР ДНЯ', ft, GOLD)
        if tt > 0.55:
            fs = ImageFont.truetype(FB, 46)
            text_center(d, H // 2 + 70, 'Від курсанта до генерала', fs, CREAM)
            text_center(d, H // 2 + 140, 'один день за раз', fs, CREAM)
        if tt > 0.8:
            fb2 = ImageFont.truetype(FB, 42)
            bd = 'скоро в Google Play'
            tw = d.textlength(bd, font=fb2)
            bx = (W - tw) / 2
            d.rounded_rectangle([bx - 36, H // 2 + 260, bx + tw + 36, H // 2 + 340], 40, outline=LIME, width=4)
            text_center(d, H // 2 + 270, bd, fb2, LIME)
            fu = ImageFont.truetype(FB, 38)
            text_center(d, H // 2 + 420, 'treker.pp.ua', fu, MUTED)
        return f

def main():
    out = os.path.join(M, 'promo-15s.mp4')
    cmd = ['ffmpeg', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
           '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
           '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    total = FPS * DUR
    for n in range(total):
        fr = frame_at(n / FPS).convert('RGB')
        proc.stdin.write(fr.tobytes())
        if n % 60 == 0:
            print(f'кадр {n}/{total}', flush=True)
    proc.stdin.close()
    proc.wait()
    print('done:', out, os.path.getsize(out) // 1024, 'kB')

if __name__ == '__main__':
    main()
