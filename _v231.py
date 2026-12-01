# -*- coding: utf-8 -*-
import io

# 1) app.js — текст назви в .nm-text щоб закреслення не зачіпало чіпи
pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()
old = '${esc(t.name)}${dl ?'
new = '<span class="nm-text">${esc(t.name)}</span>${dl ?'
assert s.count(old) == 1, 'count %d' % s.count(old)
s = s.replace(old, new)
io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')

# 2) styles.css
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css = css.replace(
  '.row-fail .task-name{color:#c05746;text-decoration:line-through;text-decoration-color:#e2b3aa}',
  '.row-fail .task-name{color:#c05746}')
css += '''
/* ---------- v231: статистика дня — єдине вирівнювання на всіх ширинах ---------- */
.progress-wrap .stat-row{display:flex;flex-direction:column;gap:9px;width:auto;flex:1;min-width:0}
.progress-wrap .s-item{display:flex;align-items:baseline;gap:10px;white-space:nowrap}
.progress-wrap .s-item .s-num{font-size:18px;font-weight:800;min-width:86px;text-align:right;font-variant-numeric:tabular-nums;flex:none}
.progress-wrap .s-item .s-cap{font-size:11.5px;color:var(--muted);white-space:normal;line-height:1.25}
/* закреслення проваленого — тільки на тексті назви, чіпи чисті */
.row-fail .nm-text{text-decoration:line-through;text-decoration-color:#e2b3aa}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
