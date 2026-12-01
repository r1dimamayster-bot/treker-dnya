# -*- coding: utf-8 -*-
import io

# 1) viewport — заборона зуму (апка має бути стабільною як застосунок)
for p in ['/mnt/d/treker-dnya/app.html', '/mnt/d/treker-dnya/index.html']:
    h = io.open(p, encoding='utf-8').read()
    old = 'width=device-width, initial-scale=1, interactive-widget=resizes-content'
    new = 'width=device-width, initial-scale=1, maximum-scale=1, interactive-widget=resizes-content'
    assert old in h, p
    h = h.replace(old, new)
    io.open(p, 'w', encoding='utf-8', newline='').write(h)
print('viewport ok')

pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v239: мої завдання — список не зникає; інпути без авто-зуму ---------- */
@media(max-width:760px){
  /* категорії більше не витісняють список завдань — все скролиться разом у модалці */
  .tm-wrap{max-height:none;overflow:visible;display:block}
  .tm-tasks{overflow:visible;padding-right:0}
  .tm-cats{overflow:visible;border-left:none;border-top:1px solid var(--line);padding:12px 0 0;margin-top:12px}
  /* браузер не зумить при фоусі: шрифт інпутів >= 16px */
  input,select,textarea{font-size:16px !important}
  .week-nav .date-in,.dp-label{font-size:13px !important}
  .dp-wrap .date-in{font-size:16px !important}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
