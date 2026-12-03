import io

p = '/mnt/d/treker-dnya/game.js'
s = io.open(p, encoding='utf-8').read()

# категорія «Персональні» — першою у списку, лише коли є відзнаки
old = """      const groups = ['base', 'spirit', 'body', 'will', 'mind', 'fin', 'prog', 'meta', 'fun', 'neg'];"""
new = """      const groups = ['personal', 'base', 'spirit', 'body', 'will', 'mind', 'fin', 'prog', 'meta', 'fun', 'neg'];"""
assert s.count(old) == 1; s = s.replace(old, new)

old = """      const cats = groups.map(k => {
        const list = ACHS.filter(a => (ACH_GROUP[a.id] || 'meta') === k);
        if (!list.length) return '';
        const got = list.filter(a => g_.ach[a.id]).length;
        const pct = Math.round(got / list.length * 100);
        const newCnt = list.filter(a => g_.achNew && g_.achNew[a.id]).length;
        return `<div class="ach-cat ${open === k ? 'open' : ''} ${pct === 100 ? 'full' : ''}" data-action="ach-cat" data-k="${k}"
            title="${open === k ? 'згорнути категорію' : 'показати досягнення категорії'}">
          ${newCnt ? `<i class="ac-new">${newCnt}</i>` : ''}
          <i class="ac-fill" style="height:${pct}%"></i>
          <div class="ac-n">${ACH_GN[k]}</div>
          <div class="ac-c">${got} / ${list.length} · ${pct}%</div>
        </div>`;
      }).join('');"""
new = """      const cats = groups.map(k => {
        const isP = k === 'personal';
        const list = isP ? (g_.pbonus || []) : ACHS.filter(a => (ACH_GROUP[a.id] || 'meta') === k);
        if (!list.length) return '';
        const got = isP ? list.length : list.filter(a => g_.ach[a.id]).length;
        const pct = isP ? 100 : Math.round(got / list.length * 100);
        const newCnt = isP ? 0 : list.filter(a => g_.achNew && g_.achNew[a.id]).length;
        return `<div class="ach-cat ${open === k ? 'open' : ''} ${pct === 100 ? 'full' : ''}" data-action="ach-cat" data-k="${k}"
            title="${open === k ? 'згорнути категорію' : 'показати досягнення категорії'}">
          ${newCnt ? `<i class="ac-new">${newCnt}</i>` : ''}
          <i class="ac-fill" style="height:${pct}%"></i>
          <div class="ac-n">${isP ? '🎖 Персональні' : ACH_GN[k]}</div>
          <div class="ac-c">${isP ? list.length + ' відзнак' : got + ' / ' + list.length + ' · ' + pct + '%'}</div>
        </div>`;
      }).join('');"""
assert s.count(old) == 1; s = s.replace(old, new)

# панель персональних відзнак
old = """      if (open) {
        const list = ACHS.filter(a => (ACH_GROUP[a.id] || 'meta') === open);
        panel = `<div class="ach-panel">
          <div class="ach-panel-h"><b>${ACH_GN[open]}</b><span class="muted">${list.filter(a => g_.ach[a.id]).length} / ${list.length} · 🔒 — умови приховані до виконання</span></div>
          <div class="g-achgrid">${list.map(achCard).join('')}</div>
        </div>`;
      }"""
new = """      if (open === 'personal') {
        const pcard = b => `<div class="g-ach got t4"><i class="g-ach-pnum">№${b.num}</i>
          <div class="g-ach-i">${b.i}</div>
          <div class="g-ach-t"><b>${esc(b.n)} <i class="g-ach-bn">+${b.p}%</i></b>
            <span>персональна відзнака — вручена за кодом</span><i class="g-ach-date">${new Date(b.ts).toLocaleDateString('uk-UA')}</i></div>
        </div>`;
        panel = `<div class="ach-panel">
          <div class="ach-panel-h"><b>🎖 Персональні відзнаки</b><span class="muted">${(g_.pbonus || []).length} · рідкісні нагороди, вручаються власником</span></div>
          <div class="g-achgrid">${(g_.pbonus || []).map(pcard).join('')}</div>
        </div>`;
      } else if (open) {
        const list = ACHS.filter(a => (ACH_GROUP[a.id] || 'meta') === open);
        panel = `<div class="ach-panel">
          <div class="ach-panel-h"><b>${ACH_GN[open]}</b><span class="muted">${list.filter(a => g_.ach[a.id]).length} / ${list.length} · 🔒 — умови приховані до виконання</span></div>
          <div class="g-achgrid">${list.map(achCard).join('')}</div>
        </div>`;
      }"""
assert s.count(old) == 1; s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = """.g-ach-lv{position:absolute;top:-7px;right:-7px;font-style:normal;font:800 10px inherit;
  background:var(--dark);color:var(--lime);border-radius:99px;padding:2px 6px;z-index:2}"""
new = """.g-ach-lv{position:absolute;top:-7px;right:-7px;font-style:normal;font:800 10px inherit;
  background:var(--dark);color:var(--lime);border-radius:99px;padding:2px 6px;z-index:2}
.g-ach-pnum{position:absolute;top:-7px;right:-7px;font-style:normal;font:800 10px inherit;
  background:#d4af37;color:#1d2416;border-radius:99px;padding:2px 6px;z-index:2}"""
assert s.count(old) == 1; s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
