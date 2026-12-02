# -*- coding: utf-8 -*-
from PIL import Image
im = Image.open(r'D:\treker-dnya\icon-512.png').convert('RGBA')
im.resize((192, 192), Image.LANCZOS).save(r'D:\treker-dnya\icon-192.png', 'PNG', optimize=True)
# запасні розміри для старших iOS
im.resize((180, 180), Image.LANCZOS).save(r'D:\treker-dnya\icon-180.png', 'PNG', optimize=True)
print('ok')
