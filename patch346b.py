# -*- coding: utf-8 -*-
"""v346 пакет 2: hero-прогрес, чіпи днів, картка прогресу, реєстрація секціями"""
import io

def rd(p):
    with io.open(p, encoding='utf-8') as f: return f.read()
def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

log = []

# ============ game.js: текст прогресу звання — ПІД смугою, не всередині (обрізався) ============
g = rd('game.js')
old_xp = """          <div class="g-xpbar"><i style="width:${rk.ladderNeed ? Math.min(100, rk.cur / rk.ladderNeed * 100) : 100}%"></i>
            <span>${rk.ladderNeed
              ? `${rk.cur}% / ${rk.ladderNeed}% місяця до «${rankOf(rk.ladderNext)}»`
              : `${rk.cur}% · кап місяця · далі місяць ≥${rk.nextNeed}% → «${rankOf(rk.nextCap)}»`}</span></div>"""
new_xp = """          <div class="g-xpbar"><i style="width:${rk.ladderNeed ? Math.min(100, rk.cur / rk.ladderNeed * 100) : 100}%"></i></div>
          <div class="g-xpcap">${rk.ladderNeed
              ? `${rk.cur}% / ${rk.ladderNeed}% місяця до «${rankOf(rk.ladderNext)}»`
              : `${rk.cur}% · кап місяця · далі місяць ≥${rk.nextNeed}% → «${rankOf(rk.nextCap)}»`}</div>"""
assert old_xp in g, 'xpbar not found'
g = g.replace(old_xp, new_xp)
log.append('hero: progress caption below bar')
wr('game.js', g)

# ============ app.js ============
s = rd('app.js')

# ---------- 1. картка прогресу: прибрати зелене світіння ----------
old_glow = """  const rg = x.createRadialGradient(540, 640, 60, 540, 640, 800);
  rg.addColorStop(0, 'rgba(213,242,78,.22)'); rg.addColorStop(1, 'rgba(213,242,78,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 1080, 1920);"""
assert old_glow in s
s = s.replace(old_glow, '')
log.append('share: glow removed')

# ---------- 2. інсигнія — у кутку фото; підпис: звання, потім ім'я ----------
old_rank_block = """  // ім'я, звання
  x.textAlign = 'center';
  x.fillStyle = '#eef3e6'; x.font = '800 92px system-ui, sans-serif';
  x.fillText(p.name || 'Мій акаунт', 540, 950);
  const sd = accShareData();
  let rankY = 1030;
  if (rk) {
    const svg = accInsigniaSvg(rk.idx, 70, 96);
    if (svg) {
      try {
        const im = await new Promise((res, rej) => {
          const i2 = new Image();
          i2.onload = () => res(i2); i2.onerror = rej;
          i2.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        });
        x.drawImage(im, 540 - 46 - 170, rankY - 56, 92, 126);
      } catch {}
    }
    x.fillStyle = rcol; x.font = '800 68px system-ui, sans-serif';
    x.fillText((typeof rankOf === 'function' ? rankOf(rk.idx) : '').toUpperCase(), svg ? 540 + 60 : 540, rankY + 12);
  }
  if (sd.lv) {
    x.fillStyle = '#d5f24e'; x.font = '700 34px system-ui, sans-serif';
    x.fillText('РІВЕНЬ ' + sd.lv, 540, rankY + 58);
  }"""
new_rank_block = """  // інсигнія звання — у правому нижньому кутку кола фото
  if (rk) {
    const svg = accInsigniaSvg(rk.idx, 70, 96);
    if (svg) {
      try {
        const im = await new Promise((res, rej) => {
          const i2 = new Image();
          i2.onload = () => res(i2); i2.onerror = rej;
          i2.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        });
        x.drawImage(im, cx + r - 46, cy + r - 40, 92, 126);
      } catch {}
    }
  }
  // підпис: спочатку звання, потім ім'я — «Солдат Дмитро»
  x.textAlign = 'center';
  const sd = accShareData();
  let rankY = 980;
  if (rk) {
    x.fillStyle = rcol; x.font = '800 60px system-ui, sans-serif';
    x.fillText((typeof rankOf === 'function' ? rankOf(rk.idx) : '').toUpperCase(), 540, rankY);
  }
  x.fillStyle = '#eef3e6'; x.font = '800 84px system-ui, sans-serif';
  x.fillText(p.name || 'Мій акаунт', 540, rankY + 96);
  if (sd.lv) {
    x.fillStyle = '#d5f24e'; x.font = '700 34px system-ui, sans-serif';
    x.fillText('РІВЕНЬ ' + sd.lv, 540, rankY + 150);
  }"""
assert old_rank_block in s, 'rank block not found'
s = s.replace(old_rank_block, new_rank_block)
log.append('share: insignia at photo corner, rank-then-name')

# avg-планка й плитки трохи нижче через новий layout
s = s.replace('x.beginPath(); x.roundRect(140, 1150, 800, 74, 22); x.fill();',
              'x.beginPath(); x.roundRect(140, 1200, 800, 74, 22); x.fill();')
s = s.replace("x.fillText('СЕРЕДНІЙ РЕЗУЛЬТАТ: ' + avgP + '%', 540, 1200);",
              "x.fillText('СЕРЕДНІЙ РЕЗУЛЬТАТ: ' + avgP + '%', 540, 1250);")
s = s.replace('const bx = 170 + (i % 2) * 380, by = 1270 + Math.floor(i / 2) * 210;',
              'const bx = 170 + (i % 2) * 380, by = 1320 + Math.floor(i / 2) * 200;')
log.append('share: layout shifted')

# ---------- 3. реєстрація секціями ----------
old_reg1 = """    <div class="f-row"><label>Ім'я</label><input type="text" id="accName" class="acc-in" placeholder="напр. Дмитро" maxlength="30"></div>
    <div class="f-row"><label>День народження</label><input type="date" id="accBday" class="acc-in"></div>"""
new_reg1 = """    <div class="acc-sec-h">👤 Хто ти</div>
    <div class="f-row"><label>Ім'я</label><input type="text" id="accName" class="acc-in" placeholder="напр. Дмитро" maxlength="30"></div>
    <div class="f-row"><label>День народження</label><input type="date" id="accBday" class="acc-in"></div>
    <div class="acc-sec-h">📍 Звідки ти</div>"""
assert old_reg1 in s
s = s.replace(old_reg1, new_reg1)

old_reg2 = """    <div class="f-row"><label>Фото (не обов'язково)</label>"""
new_reg2 = """    <div class="acc-sec-h">🖼 Фото</div>
    <div class="f-row"><label>Фото профілю</label>"""
assert old_reg2 in s
s = s.replace(old_reg2, new_reg2)

old_reg3 = """    <div class="f-row"><label>Локальний пароль (необов’язково)</label>"""
new_reg3 = """    <div class="acc-sec-h">🔒 Безпека — не обов'язково</div>
    <div class="f-row"><label>Локальний пароль</label>"""
assert old_reg3 in s
s = s.replace(old_reg3, new_reg3)

old_reg4 = """    <div class="f-row"><label>Стартовий набір завдань</label>"""
new_reg4 = """    <div class="acc-sec-h">🚀 Старт</div>
    <div class="f-row"><label>Стартовий набір завдань</label>"""
assert old_reg4 in s
s = s.replace(old_reg4, new_reg4)
log.append('registration: sections')

wr('app.js', s)

# ============ styles.css ============
c = rd('styles.css')
c += """

/* ---------- v346: прогрес звання — підпис під смугою ---------- */
.g-xpcap { font-size: 11px; font-weight: 700; color: #6d7a52; margin-top: 4px; line-height: 1.3; }
body.dark .g-xpcap { color: #a8b48e; }

/* ---------- v346: чіпи днів — 7 у ряд без переносу ---------- */
#modal .wiz-step .day-chips:not(.mdays), .f-grid .day-chips:not(.mdays) {
  display: grid; grid-template-columns: repeat(7, minmax(0,1fr)); gap: 4px; width: 100%;
}
#modal .wiz-step .day-chips:not(.mdays) .day-chip span,
.f-grid .day-chips:not(.mdays) .day-chip span {
  width: auto; min-width: 0; padding: 0 2px; font-size: 11.5px; display: flex; align-items: center; justify-content: center;
}

/* ---------- v346: всі інпути в модалках — не ширші за контейнер ---------- */
#modal input, #modal select, #modal textarea { box-sizing: border-box; max-width: 100%; }
#accBox input, #accBox select { box-sizing: border-box; max-width: 100%; }
.acc-in { box-sizing: border-box; }

/* ---------- v346: секції реєстрації ---------- */
.acc-sec-h { font-size: 12px; font-weight: 800; letter-spacing: .05em; color: #6b8b23;
  margin: 16px 0 8px; padding-top: 12px; border-top: 1px solid rgba(120,130,100,.18); }
.acc-sec-h:first-of-type { border-top: none; padding-top: 0; margin-top: 8px; }
"""
wr('styles.css', c)
log.append('css: xpcap, day chips, inputs, sections')

print('\n'.join(log))
