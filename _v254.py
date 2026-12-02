# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()

old = """/* мобільна «Продуктивність дня»: кільце ліворуч, статистика праворуч */
@media(max-width:760px){
  .grid-today .progress-wrap{flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 16px}
  .grid-today .progress-wrap .ring{width:104px;height:104px}
  .grid-today .progress-wrap .ring svg{width:100%;height:auto}
  .grid-today .progress-wrap .ring-val b{font-size:22px}
  .grid-today .progress-wrap .ring-val span{font-size:9px}
  .grid-today .progress-wrap > .muted{width:100%;order:3;text-align:left!important;margin:2px 0 0!important}
  .grid-today .stat-row{flex:1;min-width:0;gap:6px}
  .grid-today .stat-row .s-item{display:flex;align-items:baseline;gap:8px}
  .grid-today .stat-row .s-item .s-num{font-size:16px;min-width:72px;white-space:nowrap}
  .grid-today .stat-row .s-item .s-cap{font-size:10.5px}
}"""
new = """/* мобільна «Продуктивність дня»: кільце по центру, статистика — повноширинні рядки-специфікації.
   Однаково пропорційно на будь-якій ширині телефона — нічого не тиснеться і не переноситься */
@media(max-width:760px){
  .grid-today .progress-wrap{flex-direction:column;align-items:center;gap:10px}
  .grid-today .progress-wrap .ring{width:122px;height:122px}
  .grid-today .progress-wrap .ring svg{width:100%;height:auto}
  .grid-today .progress-wrap .ring-val b{font-size:25px}
  .grid-today .progress-wrap .ring-val span{font-size:9.5px}
  .grid-today .progress-wrap > .muted{width:100%;text-align:center!important;margin:0!important}
  .grid-today .stat-row{width:100%;gap:0}
  .grid-today .stat-row .s-item{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
    padding:7px 2px;border-bottom:1px solid var(--line,rgba(30,40,16,.09))}
  .grid-today .stat-row .s-item:last-child{border-bottom:none}
  .grid-today .stat-row .s-item .s-num{font-size:16px;font-weight:800;white-space:nowrap;order:2;text-align:right}
  .grid-today .stat-row .s-item .s-cap{font-size:12px;order:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}"""
assert s.count(old) == 1, 'mobile prod block not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('css ok')
