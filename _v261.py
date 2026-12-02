# -*- coding: utf-8 -*-
import io

# 1) app.js — «Хід дня» отримує клас для сортування
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()
old = '    <div class="card">\n      <div class="card-head"><h3>Хід дня</h3>'
new = '    <div class="card card-flow">\n      <div class="card-head"><h3>Хід дня</h3>'
assert s.count(old) == 1, 'flow card not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# 2) styles.css — «Хід дня» після продуктивності; рядки статистики — вертикально центровані
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()

old = '  .grid-today .card-prod{order:3}\n'
new = '  .grid-today .card-prod{order:3}\n  .grid-today .card-flow{order:4}\n'
assert s.count(old) == 1, 'order anchor not found'
s = s.replace(old, new)

# вирівнювання рядків-специфікацій: підпис і число на одній вертикальній осі (center), не baseline
old = '.grid-today .stat-row .s-item{display:flex;align-items:baseline;justify-content:space-between;gap:12px;'
new = '.grid-today .stat-row .s-item{display:flex;align-items:center;justify-content:space-between;gap:12px;'
assert s.count(old) == 1, 's-item rule not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
