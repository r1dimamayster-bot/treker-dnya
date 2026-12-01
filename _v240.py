# -*- coding: utf-8 -*-
import io

pg = '/mnt/d/treker-dnya/game.js'
g = io.open(pg, encoding='utf-8').read()

# 1) кнопка «Очистити всі» + лічильник символів у формі додавання
old = '''      <input id="qAddTxt" class="t-in" style="flex:1" maxlength="300" placeholder="«Текст цитати» — Автор"
        onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('qAddBtn').click();}">
      <button class="btn sm" id="qAddBtn" data-action="q-add">＋ Додати</button>
      <button class="btn ghost sm" data-action="q-reset" title="повернути базові цитати (свої лишаться)">↺ Базові</button>'''
new = '''      <input id="qAddTxt" class="t-in" style="flex:1" maxlength="300" placeholder="«Текст цитати» — Автор"
        oninput="var c=document.getElementById('qAddCnt');if(c)c.textContent=this.value.length+'/300'"
        onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('qAddBtn').click();}">
      <button class="btn sm" id="qAddBtn" data-action="q-add">＋ Додати</button>
      <button class="btn ghost sm" data-action="q-reset" title="повернути базові цитати (свої лишаться)">↺ Базові</button>
      <button class="btn danger sm" data-action="q-clear" title="видалити всі цитати — і базові, і свої">🗑 Очистити</button>'''
assert g.count(old) == 1, 'form count %d' % g.count(old)
g = g.replace(old, new)

# лічильник під полем пошуку не потрібен — додамо маленький span після qt-add
old2 = '''    <input class="t-in qt-search" placeholder="🔍 пошук цитати…" oninput="qFilter(this.value)">'''
new2 = '''    <div class="muted" id="qAddCnt" style="font-size:10.5px;margin:-6px 2px 8px;text-align:right">0/300</div>
    <input class="t-in qt-search" placeholder="🔍 пошук цитати…" oninput="qFilter(this.value)">'''
assert g.count(old2) == 1, 'search count %d' % g.count(old2)
g = g.replace(old2, new2)

# 2) логіка q-clear + обмеження 300 у q-add/q-edit
old3 = '''  if (a === 'q-reset') {'''
new3 = '''  if (a === 'q-clear') {
    if (!(await uiConfirm('Видалити ВСІ цитати — і базові, і свої? Список стане порожнім. Повернути базові можна кнопкою «↺ Базові».', { danger: true, ok: 'Видалити все', title: '💬 Цитати' }))) return;
    for (const o of quotesAll()) if (o.id[0] === 'b') (q.del = q.del || {})[o.id] = 1;
    q.add = []; q.fix = {};
    save(); render(); return;
  }
  if (a === 'q-reset') {'''
assert g.count(old3) == 1, 'reset count %d' % g.count(old3)
g = g.replace(old3, new3, 1)

# 3) жорстке обмеження 300 символів при додаванні (про всяк випадок вставки)
old4 = '''    const t = (inp && inp.value || '').trim();
    if (!t) return;'''
new4 = '''    const t = (inp && inp.value || '').trim().slice(0, 300);
    if (!t) return;'''
assert g.count(old4) == 1, 'add count %d' % g.count(old4)
g = g.replace(old4, new4)

io.open(pg, 'w', encoding='utf-8', newline='').write(g)
print('game ok')
