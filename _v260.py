# -*- coding: utf-8 -*-
import io

# 1) app.js — картка завдань отримує клас; продуктивність теж для точного сортування
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()
old = '    <div class="card">\n      <div class="card-head"><h3>Завдання ·'
new = '    <div class="card card-tasks">\n      <div class="card-head"><h3>Завдання ·'
assert s.count(old) == 1, 'tasks card not found'
s = s.replace(old, new)

old = '      <div class="card">\n        <div class="card-label">Продуктивність дня</div>'
new = '      <div class="card card-prod">\n        <div class="card-label">Продуктивність дня</div>'
assert s.count(old) == 1, 'prod card not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# 2) styles.css — мобільна: today-col розчиняється (display:contents), порядок:
#    бриф → кнопки додавання → ЗАВДАННЯ → продуктивність → решта. Центрування підписів.
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = """/* мобільна «Продуктивність дня»: кільце по центру, статистика — повноширинні рядки-специфікації."""
new = """/* мобільна розкладка дня: завдання першими, продуктивність нижче */
@media(max-width:760px){
  .grid-today{display:flex;flex-direction:column}
  .grid-today .today-col{display:contents}      /* колонка розчиняється — діти сортуються разом з картками */
  .grid-today .act-split{order:1}
  .grid-today .card-tasks{order:2}
  .grid-today .card-prod{order:3}
  .grid-today .card-prod .card-label{text-align:center}
}

/* мобільна «Продуктивність дня»: кільце по центру, статистика — повноширинні рядки-специфікації."""
assert s.count(old) == 1, 'anchor not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
