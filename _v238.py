# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# input дати у обгортку з компактним лейблом для мобільного
old = '<input type="date" class="date-in" id="dayPicker" value="${ds}" min="${fmtD(addDays(today(), -backLimit()))}">'
new = ('<span class="dp-wrap"><input type="date" class="date-in" id="dayPicker" value="${ds}" min="${fmtD(addDays(today(), -backLimit()))}">'
       '<span class="dp-label">${+ds.slice(8)} ${MONTHS_S[+ds.slice(5, 7) - 1].toLowerCase()}.</span></span>')
assert s.count(old) == 1, 'inp count %d' % s.count(old)
s = s.replace(old, new)
io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')

pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v238: компактна дата на мобільному ---------- */
.dp-wrap{position:relative;display:inline-flex;align-items:center}
.dp-label{display:none}
@media(max-width:760px){
  .dp-wrap{width:76px;height:34px;flex:none}
  .dp-wrap .date-in{position:absolute;inset:0;width:100%;height:100%;opacity:0;z-index:2;max-width:none;cursor:pointer}
  .dp-wrap .dp-label{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
    font-size:12.5px;font-weight:700;border:1.5px solid var(--line,#d4d8c8);border-radius:11px;
    background:var(--card,#fff);color:inherit;pointer-events:none;white-space:nowrap}
  .week-nav{flex-wrap:nowrap;gap:5px}
  .week-nav .btn,.week-nav .nav-btn{flex:none}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
