# -*- coding: utf-8 -*-
import io

pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v235: мобільна статистика ---------- */
@media(max-width:760px){
  /* ефективність категорій: компактна двоповерхова сітка, нічого не наїжджає */
  .cat-row{grid-template-columns:1fr 46px;grid-template-areas:"chip mean" "bar bar" "winfo winfo";
    row-gap:5px;column-gap:10px;padding:9px 6px}
  .cat-row .cat-chip{grid-area:chip}
  .cat-row .bar{grid-area:bar;height:7px}
  .cat-row .cat-mean{grid-area:mean;text-align:right}
  .cat-row .cat-w{grid-area:winfo;font-size:10px;opacity:.75}
  /* таблиці ефективності/статистики — горизонтальний скрол замість наїзду */
  section.card{overflow-x:auto}
  section.card .task-table{min-width:430px}
  section.card .task-table th,section.card .task-table td{padding:6px 6px;font-size:12px}
  /* KPI-картки в один стовпчик без стиснення */
  .metric-cards{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
