# -*- coding: utf-8 -*-
from PIL import Image
T = r'C:\Users\mayst\AppData\Local\Temp\devin-pasted-images' + chr(92)
jobs = [
    ('1796158194772855100-31156-11-pasted.png', 'before1.jpg'),
    ('1796158194774687100-31156-12-pasted.png', 'before2.jpg'),
    ('1796158194777208800-31156-13-pasted.png', 'after1.jpg'),
    ('1796158194779887200-31156-14-pasted.png', 'after2.jpg'),
    ('1796158202309033300-31156-15-pasted.png', 'after3.jpg'),
]
for src, dst in jobs:
    im = Image.open(T + src).convert('RGB')
    w, h = im.size
    if w > 900:
        im = im.resize((900, int(h * 900 / w)), Image.LANCZOS)
    im.save(r'D:\treker-dnya\updates' + chr(92) + dst, 'JPEG', quality=80)
    print(dst, im.size)
