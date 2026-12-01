# -*- coding: utf-8 -*-
# стискає фото-фони для вітрини оновлень (запуск: py -3 _mkthumbs.py)
from PIL import Image
import os

src = r'C:\Users\mayst\Downloads\Тло'
dst = r'D:\treker-dnya\updates'
os.makedirs(dst, exist_ok=True)
files = [f for f in sorted(os.listdir(src)) if f.lower().endswith(('.jpg', '.png'))]
n = 0
for f in files:
    try:
        im = Image.open(os.path.join(src, f)).convert('RGB')
        w, h = im.size
        if w > 1100:
            im = im.resize((1100, int(h * 1100 / w)), Image.LANCZOS)
        out = os.path.join(dst, 'bg%d.jpg' % n)
        im.save(out, 'JPEG', quality=78)
        print('bg%d.jpg' % n, im.size, os.path.getsize(out) // 1024, 'KB')
        n += 1
        if n >= 6:
            break
    except Exception as e:
        print(f, 'skip', e)
