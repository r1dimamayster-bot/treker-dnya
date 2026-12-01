# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# масштаб з невеликим запасом в обох осях — фокусна точка (bgX/bgY) працює на всіх розмірах
old = """  const iw = p.bgW || 1600, ih = p.bgH || 900;
  const scale = Math.max(W / iw, H / ih);"""
new = """  const iw = p.bgW || 1600, ih = p.bgH || 900;
  /* запас 6% в обох осях: без нього на вузьких/широких екранах одна вісь знала нульовий
     переповнення — і виставлена користувачем фокусна точка кадру просто губилась */
  const scale = Math.max(W * 1.06 / iw, H * 1.06 / ih);"""
assert s.count(old) == 1, 'scale count %d' % s.count(old)
s = s.replace(old, new)
io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')
