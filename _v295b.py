import io

# ============ game.js ============
p = '/mnt/d/treker-dnya/game.js'
s = io.open(p, encoding='utf-8').read()

# урочиста модалка вручення відзнаки — як «Нове звання», але з іконкою нагороди
old = """const hideLevelUp = () => { const b = document.getElementById('gLvlBackdrop'); if (b) b.hidden = true; };"""
new = """const hideLevelUp = () => { const b = document.getElementById('gLvlBackdrop'); if (b) b.hidden = true; };

function showPbonusAward(b) {
  let bd = document.getElementById('gLvlBackdrop');
  if (!bd) {
    bd = document.createElement('div'); bd.id = 'gLvlBackdrop'; bd.className = 'g-lvl-bd';
    document.body.appendChild(bd);
  }
  bd.innerHTML = `<div class="g-lvl"><div class="g-lvl-rays"></div>
    <div class="g-lvl-in">
      <div class="g-lvl-up">Персональна відзнака</div>
      <div class="g-lvl-ico">${b.i}</div>
      <div class="g-lvl-award">${b.n}</div>
      <div class="g-lvl-r">№${b.num} · +${b.p}% до % місяця — назавжди</div>
      <button class="btn lime" data-action="g-level-close">Прийняти відзнаку</button>
    </div></div>`;
  bd.hidden = false;
}"""
assert s.count(old) == 1; s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# ============ app.js ============
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# гарне вручення: святкова модалка замість тоста
old = """    if (!r.ok) { uiAlert(r.err); return; }
    save();
    if (typeof gToast === 'function') gToast(r.b.i, `Відзнака №${r.b.num}: ${r.b.n}`, `+${r.b.p}% до % місяця — назавжди`);
    if (typeof fanfare === 'function') fanfare();
    if (typeof confetti === 'function') confetti(18);"""
new = """    if (!r.ok) { uiAlert(r.err); return; }
    save();
    if (typeof fanfare === 'function') fanfare();
    if (typeof confetti === 'function') confetti(30);
    if (typeof showPbonusAward === 'function') showPbonusAward(r.b);
    else if (typeof gToast === 'function') gToast(r.b.i, `Відзнака №${r.b.num}: ${r.b.n}`, `+${r.b.p}% до % місяця — назавжди`);"""
assert s.count(old) == 1; s = s.replace(old, new)

# відзнаки в хронологію — окремим видом подій
old = """      .forEach(a => ev.push({ t: fmtD(new Date(g_.ach[a.id])), icon: a.i, title: a.n,
        sub: 'рідкісне досягнення', kind: 'ach' }));
  }"""
new = """      .forEach(a => ev.push({ t: fmtD(new Date(g_.ach[a.id])), icon: a.i, title: a.n,
        sub: 'рідкісне досягнення', kind: 'ach' }));
  }
  (g_.pbonus || []).forEach(b => ev.push({ t: fmtD(new Date(b.ts)), icon: b.i,
    title: `${b.n} №${b.num}`, sub: `персональна відзнака · +${b.p}%`, kind: 'pbonus' }));"""
assert s.count(old) == 1; s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# ============ styles.css ============
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = """.tl-badge-start{border:3px solid #5b9bd5;background:radial-gradient(circle at 35% 30%,#eef6ff,#cfe2f5);
  box-shadow:0 3px 10px rgba(80,130,190,.3)}"""
new = """.tl-badge-start{border:3px solid #5b9bd5;background:radial-gradient(circle at 35% 30%,#eef6ff,#cfe2f5);
  box-shadow:0 3px 10px rgba(80,130,190,.3)}
.tl-badge-pbonus{border:3px solid #d4af37;border-radius:50%;width:42px;height:42px;
  background:radial-gradient(circle at 35% 30%,#fffbe6,#f3e2a0);
  box-shadow:0 0 14px rgba(212,175,55,.55)}"""
assert s.count(old) == 1; s = s.replace(old, new)
old = """.tl-ach .tl-card{background:linear-gradient(160deg,#fdf6e4,#f7ead0);border-color:#e2c88f}
.tl-ach .tl-card em{color:#9a7420}"""
new = """.tl-ach .tl-card{background:linear-gradient(160deg,#fdf6e4,#f7ead0);border-color:#e2c88f}
.tl-ach .tl-card em{color:#9a7420}
.tl-pbonus .tl-card{background:linear-gradient(160deg,#fffbdc,#f9edc0);border-color:#d4af37;
  box-shadow:0 0 14px rgba(212,175,55,.35)}
.tl-pbonus .tl-card em{color:#8a6d10}"""
assert s.count(old) == 1; s = s.replace(old, new)
old = """body.dark .tl-ach .tl-badge-ach{background:linear-gradient(160deg,#4a3f24,#3a3018)}"""
new = """body.dark .tl-ach .tl-badge-ach{background:linear-gradient(160deg,#4a3f24,#3a3018)}
body.dark .tl-pbonus .tl-card{background:linear-gradient(160deg,#332d15,#3a3319);border-color:#8a7525}
body.dark .tl-pbonus .tl-card b{color:#f5e9bf}
body.dark .tl-pbonus .tl-badge-pbonus{background:radial-gradient(circle at 35% 30%,#5a4d1e,#3e3413)}"""
assert s.count(old) == 1; s = s.replace(old, new)
# іконка і назва відзнаки у святковій модалці
old = """.g-lvl-r{font-size:20px;font-weight:700;margin:6px 0 26px;color:#e8c95c}"""
new = """.g-lvl-r{font-size:20px;font-weight:700;margin:6px 0 26px;color:#e8c95c}
.g-lvl-ico{font-size:84px;line-height:1;animation:gPop .5s cubic-bezier(.2,1.6,.4,1);
  filter:drop-shadow(0 0 26px rgba(232,201,92,.65))}
.g-lvl-award{font-size:38px;font-weight:800;color:#f6e8b0;line-height:1.15;
  text-shadow:0 0 34px rgba(232,201,92,.45);animation:gPop .55s cubic-bezier(.2,1.6,.4,1)}"""
assert s.count(old) == 1; s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
