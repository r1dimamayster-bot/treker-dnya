# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()

# 1) прибираємо пізній мобільний блок що повертав row-розкладку і перекривав v254
old = """  /* продуктивність дня — рівні рядки */
  .grid-today .progress-wrap{flex-direction:row;gap:14px;align-items:center}
  .grid-today .ring{width:104px;height:104px}
  .ring .ring-val b{font-size:23px}
  .stat-row{gap:9px;flex:1}
  .stat-row .s-item{display:flex;align-items:baseline;gap:9px}
  .stat-row .s-item .s-num{font-size:17px;min-width:76px;text-align:right}
  .stat-row .s-item .s-cap{font-size:11px}
"""
assert s.count(old) == 1, 'conflict block not found'
s = s.replace(old, '')

# 2) мобільна: приховати анімований приклад у порожньому списку завдань
old = """/* тур на мобільному — компактна шторка знизу, контент видно */"""
new = """/* мобільна: без анімованого прикладу в порожньому списку — чистий вигляд */
@media(max-width:760px){
  .demo-td{display:none}
}

/* тур на мобільному — компактна шторка знизу, контент видно */"""
assert s.count(old) == 1, 'tour anchor not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
