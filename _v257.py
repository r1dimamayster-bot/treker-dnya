# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()

# 1) рядки-специфікації статистики — універсальні на всіх ширинах (і десктопна колонка 230px теж):
#    підпис може переноситись і звужуватись, число притиснуте праворуч — переповнення неможливе фізично
old = '.stat-row{display:flex;flex-direction:column;gap:12px}'
new = '''.stat-row{display:flex;flex-direction:column;gap:12px}
.grid-today .stat-row{width:100%;gap:0}
.grid-today .stat-row .s-item{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
  padding:7px 2px;border-bottom:1px solid var(--line,rgba(30,40,16,.09))}
.grid-today .stat-row .s-item:last-child{border-bottom:none}
.grid-today .stat-row .s-item .s-num{font-weight:800;white-space:nowrap;order:2;text-align:right}
.grid-today .stat-row .s-item .s-cap{order:1;min-width:0;flex:1}'''
assert s.count(old) == 1, 'stat-row base not found'
s = s.replace(old, new)

# 2) з мобільного блоку прибираємо дублі цих правил (вони тепер універсальні)
old = """  .grid-today .stat-row{width:100%;gap:0}
  .grid-today .stat-row .s-item{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
    padding:7px 2px;border-bottom:1px solid var(--line,rgba(30,40,16,.09))}
  .grid-today .stat-row .s-item:last-child{border-bottom:none}
  .grid-today .stat-row .s-item .s-num{font-size:16px;font-weight:800;white-space:nowrap;order:2;text-align:right}
  .grid-today .stat-row .s-item .s-cap{font-size:12px;order:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
"""
if s.count(old) == 1:
    s = s.replace(old, '')
    print('mobile dups removed')
else:
    print('WARN: mobile dup block not found, count =', s.count(old))

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
