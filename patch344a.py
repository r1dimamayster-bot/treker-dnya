# -*- coding: utf-8 -*-
"""v344 пакет 1: візард-чипи, поле часу, тема/меню, сніг у пісочній, комірки продуктивності, мрія-фото"""
import io, sys

def rd(p):
    with io.open(p, encoding='utf-8') as f: return f.read()
def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

log = []

# ---------- 1. app.js: чіп у візарді лише заповнює, без автопереходу ----------
s = rd('app.js')
old = """  m.querySelectorAll('.wiz-chip').forEach(b => b.addEventListener('click', () => {
    m.querySelector('#fName').value = b.dataset.x;
    showW(2);
  }));"""
new = """  m.querySelectorAll('.wiz-chip').forEach(b => b.addEventListener('click', () => {
    const nm = m.querySelector('#fName');
    nm.value = b.dataset.x;
    nm.focus();
  }));"""
assert old in s, 'wiz-chip not found'
s = s.replace(old, new)
log.append('wiz-chip: no auto-advance')

# ---------- 2. app.js: меню «Ще» не закривається при перемиканні теми ----------
old2 = "  if (el.closest('#moreDialog')) document.getElementById('moreDialog').close();"
new2 = "  if (el.closest('#moreDialog') && a !== 'theme') document.getElementById('moreDialog').close();"
assert old2 in s, 'moreDialog close not found'
s = s.replace(old2, new2)
log.append('moreDialog: stays open on theme switch')

wr('app.js', s)

# ---------- 3. styles.css: візард-поля, комірки продуктивності, мрія ----------
c = rd('styles.css')
css_add = """

/* ---------- v344: візард — поля не вилазять за межі ---------- */
#modal .wiz-step input, #modal .wiz-step select, #modal .wiz-step textarea {
  width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;
}
#modal .wiz-step .f-2col > * { min-width: 0; }
#modal input[type="time"]#fTime { width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box; }

/* ---------- v344: комірки продуктивності — однаковий розмір ---------- */
.card-prod .stat-row { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 8px; width: 100%; }
.card-prod .s-item { display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 64px; padding: 6px 4px; box-sizing: border-box; text-align: center; }
.card-prod .s-num { min-height: 22px; display: flex; align-items: center; justify-content: center; white-space: nowrap; }
.card-prod .s-cap { font-size: 10.5px; line-height: 1.25; min-height: 26px; display: flex; align-items: flex-start; justify-content: center; }
@media (max-width: 760px) {
  .card-prod .stat-row { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .card-prod .s-item { min-height: 58px; }
}

/* ---------- v344: мрія з фото — читабельність ---------- */
.photo-veil { opacity: .88; }
.dream-card.has-photo:hover .photo-veil { opacity: .62; }
.dream-card.has-photo .dream-name, .dream-card.has-photo .dream-price,
.dream-card.has-photo .dream-saved, .dream-card.has-photo .dream-bar-txt,
.dream-card.has-photo .dream-note, .dream-card.has-photo .dream-cat {
  text-shadow: 0 1px 4px var(--card), 0 0 2px var(--card);
}
.dream-card.has-photo .dream-bar { box-shadow: 0 0 0 1px rgba(0,0,0,.12); }
"""
c += css_add
wr('styles.css', c)
log.append('css: wizard fields, prod tiles, dream photo')

# ---------- 4. snow.js: сніг не падає у пісочній темі ----------
sn = rd('snow.js')
# знайти головний цикл/кадр — додати перевірку body.sand
if 'body.sand' not in sn:
    # вставляємо перевірку в draw-цикл: шукаємо function frame або requestAnimationFrame
    import re
    m = re.search(r'function\s+(frame|tick|draw|loop)\s*\(\)\s*\{', sn)
    if m:
        pos = m.end()
        sn = sn[:pos] + "\n    if (document.body && document.body.classList.contains('sand')) { requestAnimationFrame(" + m.group(1) + "); return; }  // у пустелі снігу не буває" + sn[pos:]
        log.append('snow: skipped in sand theme')
    else:
        log.append('WARN snow: frame fn not found, trying alt')
wr('snow.js', sn)

print('\n'.join(log))
