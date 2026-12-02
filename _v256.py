# -*- coding: utf-8 -*-
import io

# 1) app.js — модалка туру отримує явну ширину mw і скидає її в кінці
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

old = "  m.style.position = 'fixed';\n  m.style.left = left + 'px'; m.style.top = Math.max(M, top) + 'px'; m.style.margin = '0';"
new = "  m.style.position = 'fixed';\n  m.style.width = mw + 'px';   /* без явної ширини модалка лишалась min(480px,100%) — ширшою за розрахунок, вилазила за край і створювала горизонтальний скрол всієї апки */\n  m.style.left = left + 'px'; m.style.top = Math.max(M, top) + 'px'; m.style.margin = '0';"
assert s.count(old) == 1, 'tour pos not found'
s = s.replace(old, new)

old = "  const m = document.getElementById('modal');\n  if (m) m.style.position = m.style.left = m.style.top = m.style.margin = '';"
new = "  const m = document.getElementById('modal');\n  if (m) m.style.position = m.style.left = m.style.top = m.style.margin = m.style.width = '';"
assert s.count(old) == 1, 'tourEnd not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# 2) styles.css — страховка: модалка ніколи не ширша за екран + без горизонтального скролу сторінки
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = '.modal{width:min(480px,100%);'
new = '.modal{width:min(480px,100%);max-width:calc(100vw - 16px);'
assert s.count(old) == 1, 'modal css not found'
s = s.replace(old, new)

# страховка від горизонтального зсуву сторінки (внутрішні скрол-контейнери не зачіпає)
old = '*{box-sizing:border-box}'
new = '*{box-sizing:border-box}\nhtml,body{overflow-x:hidden}'
assert s.count(old) == 1, 'box-sizing not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
