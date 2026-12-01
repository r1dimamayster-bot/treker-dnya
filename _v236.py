# -*- coding: utf-8 -*-
import io

# 1) viewport: клавіатура стискає viewport замість зсуву сторінки
for p in ['/mnt/d/treker-dnya/app.html', '/mnt/d/treker-dnya/index.html']:
    h = io.open(p, encoding='utf-8').read()
    old = '<meta name="viewport" content="width=device-width, initial-scale=1">'
    new = '<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">'
    assert old in h, p
    h = h.replace(old, new)
    io.open(p, 'w', encoding='utf-8', newline='').write(h)
print('viewport ok')

# 2) модалка: динамічні одиниці viewport (реагують на клавіатуру)
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v236: клавіатура на мобільному не зсуває апку ---------- */
.modal{max-height:86dvh}
@supports not (height:100dvh){
  .modal{max-height:86vh}
}
@media(max-width:760px){
  /* модалка центрується у видимій області над клавіатурою і скролиться сама */
  .modal-backdrop{padding:12px;overflow-y:auto}
  .modal{max-height:calc(100dvh - 24px);overscroll-behavior:contain}
  /* body не скролиться під відкритою модалкою — саме це давало здвиг */
  body:has(.modal-backdrop:not([hidden])){overflow:hidden}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
