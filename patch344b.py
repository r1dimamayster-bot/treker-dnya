# -*- coding: utf-8 -*-
"""v344 пакет 2: редизайн розділу цитат + floor зароблених звань у rankInfo"""
import io

def rd(p):
    with io.open(p, encoding='utf-8') as f: return f.read()
def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

log = []

# ---------- 1. game.js: редизайн vQuotes ----------
s = rd('game.js')
old = """  return `<section class="card">
    <div class="card-h"><h3>💬 Цитати (${all.length}${customN ? ` · своїх ${customN}` : ''})</h3></div>
    <div class="qt-add">
      <input id="qAddTxt" class="t-in" style="flex:1" maxlength="300" placeholder="«Текст цитати» — Автор"
        oninput="var c=document.getElementById('qAddCnt');if(c)c.textContent=this.value.length+'/300'"
        onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('qAddBtn').click();}">
      <button class="btn sm" id="qAddBtn" data-action="q-add">＋ Додати</button>
      <button class="btn ghost sm" data-action="q-reset" title="повернути базові цитати (свої лишаться)">↺ Базові</button>
      <button class="btn danger sm" data-action="q-clear" title="видалити всі цитати — і базові, і свої">🗑 Очистити</button>
    </div>
    <div class="muted" id="qAddCnt" style="font-size:10.5px;margin:-6px 2px 8px;text-align:right">0/300</div>
    <input class="t-in qt-search" placeholder="🔍 пошук цитати…" oninput="qFilter(this.value)">
    <div class="qt-list">${rows}</div>
  </section>`;"""
new = """  return `<section class="card">
    <div class="card-h"><h3>💬 Цитати (${all.length}${customN ? ` · своїх ${customN}` : ''})</h3></div>
    <div class="qt-addbox">
      <div class="qt-addbox-h">✍️ Додати свою цитату</div>
      <textarea id="qAddTxt" class="t-in qt-ta" maxlength="300" rows="2" placeholder="«Текст цитати» — Автор"
        oninput="var c=document.getElementById('qAddCnt');if(c)c.textContent=this.value.length+'/300'"></textarea>
      <div class="qt-addrow">
        <span class="muted" id="qAddCnt" style="font-size:10.5px">0/300</span>
        <button class="btn lime sm" id="qAddBtn" data-action="q-add">＋ Додати цитату</button>
      </div>
    </div>
    <div class="qt-listhead">
      <input class="t-in qt-search" placeholder="🔍 пошук у списку…" oninput="qFilter(this.value)">
      <div class="qt-mng">
        <button class="btn ghost sm" data-action="q-reset" title="повернути базові цитати (свої лишаться)">↺ Базові</button>
        <button class="btn ghost sm danger-t" data-action="q-clear" title="видалити всі цитати — і базові, і свої">🗑 Очистити</button>
      </div>
    </div>
    <div class="qt-list">${rows}</div>
  </section>`;"""
assert old in s, 'vQuotes block not found'
s = s.replace(old, new)
log.append('quotes: redesigned layout')

# enter-подія для textarea не потрібна (rows=2), але залишимо ctrl+enter — пропускаємо

# ---------- 2. game.js: floor зароблених звань у _rankInfoCalc ----------
old2 = """  const ladderNext = Math.min(56, idx + 1);
  const needEq = ladderNext - me;                     // скільки міс.-екв. бракує цього місяця"""
new2 = """  // військове звання не відбирають: раз зароблене звання-досягнення — постійна підлога рангу,
  // інакше екран суперечить сам собі («ти Солдат» + «ще трохи до Солдата»)
  if (isCur) {
    try {
      const RANK_FLOOR = { soldier: 1, serg: 4, officer: 11, captain: 14, general: 21, obozny: 27, hetman: 28, king: 29, tsar: 30, emperor: 31, world: 39, eternal: 54 };
      const ach = (typeof G === 'function' ? G().ach : null) || {};
      let fl = -1;
      for (const k in RANK_FLOOR) if (ach[k]) fl = Math.max(fl, RANK_FLOOR[k]);
      if (fl >= 0 && idx < fl) idx = fl;
    } catch (e) {}
  }
  const ladderNext = Math.min(56, idx + 1);
  const needEq = ladderNext - me;                     // скільки міс.-екв. бракує цього місяця"""
assert old2 in s, 'ladderNext block not found'
s = s.replace(old2, new2)
log.append('rank: achievement floor applied to idx')

wr('game.js', s)

# ---------- 3. styles.css: стилі нового розділу цитат ----------
c = rd('styles.css')
c += """

/* ---------- v344: цитати — зрозумілий розділ ---------- */
.qt-addbox { background: rgba(124,156,42,.07); border: 1.5px dashed rgba(124,156,42,.4);
  border-radius: 14px; padding: 12px; margin-bottom: 14px; }
body.dark .qt-addbox { background: rgba(213,242,78,.05); border-color: rgba(213,242,78,.3); }
.qt-addbox-h { font-size: 12.5px; font-weight: 700; color: #6b8b23; margin-bottom: 8px; }
body.dark .qt-addbox-h { color: #c8e065; }
.qt-ta { width: 100%; box-sizing: border-box; resize: vertical; font: inherit; font-size: 14px;
  line-height: 1.45; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--line); }
.qt-addrow { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.qt-listhead { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }
.qt-mng { display: flex; gap: 8px; justify-content: flex-end; }
.qt-mng .btn { font-size: 11.5px; opacity: .85; }
.qt-search { width: 100%; box-sizing: border-box; }
"""
wr('styles.css', c)
log.append('css: quotes styles')

print('\n'.join(log))
