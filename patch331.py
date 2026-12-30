# -*- coding: utf-8 -*-
# v331 mega-patch: заокруглення квеста, час-інпут, простий довідник+звання, тур, сніг
import io

def rw(path):
    return io.open(path, encoding='utf-8').read()

def wr(path, s):
    io.open(path, 'w', encoding='utf-8', newline='\n').write(s)

# ==================== 1. styles.css ====================
css = rw('styles.css')

# 1a. заокруглення рядка квеста (як у row-done)
old = """tr.row-quest td{background:#fdf4d7}
tr.row-quest:hover td{background:#faefc5}"""
new = """tr.row-quest td{background:#fdf4d7}
tr.row-quest td:first-child{border-radius:12px 0 0 12px}
tr.row-quest td:last-child{border-radius:0 12px 12px 0}
tr.row-quest:hover td{background:#faefc5}"""
assert old in css, 'quest round light'
css = css.replace(old, new)

# 1b. час-інпут: текст завжди ліворуч (Chromium центрує/прагне вправо у вузьких полях)
old = ".t-in{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:12px;"
new = ".t-in{text-align:left;min-width:0}\n.t-in::-webkit-date-and-time-value{text-align:left}\n.t-in{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:12px;"
assert old in css, 'time align'
css = css.replace(old, new, 1)

# 1c. двоколонка форми не вичавлює час-інпут праворуч
old = ".f-2col{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}"
new = ".f-2col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 14px}"
assert old in css, 'f2col'
css = css.replace(old, new, 1)

# 1d. сніг поверх усього, кліки пропускає
css += """
/* ---------- сніг (v331) ---------- */
#snowCv{position:fixed;inset:0;z-index:9999;pointer-events:none}
/* клікабельні рядки звань у довіднику */
.gd-rank-row{cursor:pointer}
.gd-rank-row:hover td{background:#f2f6e6}
body.dark .gd-rank-row:hover td{background:#2e3626}
"""

wr('styles.css', css)
print('css ok')

# ==================== 2. game.js — простий довідник + звання ====================
g = rw('game.js')

# 2a. довідник «про програму» — просто, як для дитини
old_start = g.index("  const sec2 = (ic, t, b) => `<div class=\"gd-sec\">")
old_end = g.index("</section>`;\n}", old_start)
old_block = g[old_start:old_end]

new_block = '''  const sec2 = (ic, t, b) => `<div class="gd-sec"><i class="gd-ic">${ic}</i><div><h4>${t}</h4><p>${b}</p></div></div>`;
  return `<section class="card">
    <div class="card-head"><h3>Довідник</h3><div class="chip-row">${chip('about')}${chip('ranks')}<button class="chip" data-action="tour-start" title="ознайомчий тур">▶ Тур</button></div></div>
    <div class="guide-txt">
      <p style="font-size:14.5px"><b>Все просто:</b> виконуєш свої завдання — ростеш від Рекрута до Нескореного Світла. Ось головне, що варто знати:</p>
      <div class="gd-grid">
        ${sec2('✅', 'Виконуй завдання', 'Натисни квадратик біля завдання — і воно зараховане. За кожне дають бали. Чим важче завдання, тим більше балів.')}
        ${sec2('📊', 'Кільце дня', 'Кільце показує, скільки відсотків дня ти зробив. Зібрав <b>80% або більше</b> — день зараховано, серія росте.')}
        ${sec2('🔥', 'Серія', 'Скільки днів поспіль ти набираєш 80%. Не зламай її! Якщо один день не вийшло — щит врятує серію (дають 1 щит за кожні 7 днів).')}
        ${sec2('👉', 'Гортай вбік', 'На телефоні проведи пальцем уліво чи вправо — так переходиш між розділами: Герой, Статистика, Органайзер.')}
        ${sec2('🎖️', 'Звання', 'Виконуй завдання місяць за місяцем — і звання ростуть. Натисни на звання у списку «Звання» — там просто написано, що робити далі.')}
        ${sec2('⚔️', 'Квест дня', 'У деякі дні одне завдання — особливе: за нього дають удвічі більше балів. Воно підсвічене жовтим і має значок ⚔.')}
        ${sec2('⏸', 'Пауза — це нормально', 'Відпочиваєш чи хворієш? Постав день на паузу кнопкою ⏸ — серія не згорить.')}
        ${sec2('⭐', 'Бонус 100%', 'Не встигаєш, а день треба закрити? Витрать бонус — і день зараховано повністю. Їх дають 7 на місяць.')}
        ${sec2('🌟', 'Мрії й нагороди', 'Додай мрію — щось, чого хочеш досягти. А за гарну роботу отримуєш нагороди — вони чекають у розділі «Герой».')}
        ${sec2('❄️', 'Сніг', 'Бачиш сніг? Він падає, поки ти в програмі. Якщо насипало багато — просто потруси телефон!')}
      </div>
      <p class="muted" style="margin-top:14px">Головне правило: не обов'язково робити все. Роби хоч трохи, але щодня — і ти переміг.</p>
    </div>
  </section>'''
g = g[:old_start] + new_block + g[old_end:]
print('guide about ok')

# 2b. розділ «звання» — коротко, рядки клікабельні
old = '''    const rows = FULL_RANKS.map((n, i) => {
      const gr = GROUP_N[RANK_G(i)];
      return `<tr class="${rankInfo().idx === i ? 'cur' : ''}"><td>${i}</td><td>${`<svg width="24" height="33" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${rankColor(i)}" stroke-width="2"/>${rankInsignia(i)}</svg>`}</td>
        <td><b>${n}</b></td><td class="muted">${gr}</td><td title="${i} балів стажу — місяць приносить 1–3+ бали залежно від результату">${i === 0 ? 'одразу' : `${i} балів`}</td></tr>`;
    }).join('');
    return `<section class="card">
      <div class="card-head"><h3>Довідник</h3><div class="chip-row">${chip('about')}${chip('ranks')}<button class="chip" data-action="tour-start" title="ознайомчий тур">▶ Тур</button></div></div>
      <div class="muted" style="margin-bottom:10px">Звання = <b>бали стажу</b>, не реальні місяці. Місяць ≥50% → +1 бал · ≥90% → +1.5 · ≥130% → +2 · ≥150% → +3 · стабільні серії (≥105%×2, ≥90%×3, ≥80%×5) дають ще +1. Тож «26 балів» — це ~7–9 реальних місяців доброї роботи, а не 26 місяців.</div>
      <table class="task-table"><thead><tr><th>#</th><th>Ярлик</th><th>Звання</th><th>Склад</th><th>Умова</th></tr></thead><tbody>${rows}</tbody></table>
    </section>`;'''
new = '''    const rows = FULL_RANKS.map((n, i) => {
      return `<tr class="gd-rank-row${rankInfo().idx === i ? ' cur' : ''}" data-action="rank-how" data-r="${i}"><td><svg width="24" height="33" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${rankColor(i)}" stroke-width="2"/>${rankInsignia(i)}</svg></td>
        <td><b>${n}</b></td><td class="muted">${i === 0 ? 'є одразу' : `треба ${i} балів`}</td><td style="text-align:right;color:var(--muted)">›</td></tr>`;
    }).join('');
    return `<section class="card">
      <div class="card-head"><h3>Довідник</h3><div class="chip-row">${chip('about')}${chip('ranks')}<button class="chip" data-action="tour-start" title="ознайомчий тур">▶ Тур</button></div></div>
      <div class="muted" style="margin-bottom:10px">Натисни на звання — покаже, що робити, щоб його отримати.</div>
      <table class="task-table"><tbody>${rows}</tbody></table>
    </section>`;'''
assert old in g, 'ranks table'
g = g.replace(old, new)
print('ranks table ok')

# 2c. проста модалка «як отримати звання»
hook = '/* вікно досягнення: графік шляху до мети за весь час */'
rankhow = '''/* просте вікно «як отримати це звання» — мова як для дитини (v331) */
function openRankHow(i) {
  const rk = rankInfo();
  const n = FULL_RANKS[i];
  const col = rankColor(i);
  const ins = `<svg width="110" height="151" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${col}" stroke-width="2"/>${rankInsignia(i)}</svg>`;
  const mine = rk.idx >= i;
  let how;
  if (i === 0) {
    how = `<p>Це звання є одразу — ти вже Рекрут, просто почавши. Молодець, що почав! 🎉</p>`;
  } else if (mine) {
    how = `<p><b>Ти вже тут!</b> Це звання твоє — так тримати. 💪</p>`;
  } else {
    const left = i - rk.idx;
    how = `<p><b>Треба ще ${left} ${left === 1 ? 'бал' : left < 5 ? 'бали' : 'балів'}</b> (у тебе ${rk.idx} з ${i}).</p>
      <p>Бали дають так: <b>виконуй завдання щодня.</b> Наприкінці місяця дивимося, як пройшов місяць:</p>
      <ul style="margin:8px 0;padding-left:20px;line-height:1.7">
        <li>виконано хоча б половину всіх завдань — <b>+1 бал</b></li>
        <li>місяць дуже добрий — <b>+2 бали</b></li>
        <li>місяць просто супер — <b>+3 бали</b></li>
      </ul>
      <p>Тобто найпростіше правило: <b>не пропускай дні</b> — і звання прийде саме. Твій темп вирішує, як швидко.</p>`;
  }
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `<h3 style="color:${col}">${esc(n)}</h3>
    <div style="text-align:center;margin:14px 0">${ins}</div>
    <div style="font-size:14.5px;line-height:1.65">${how}</div>
    <div class="modal-actions"><button class="btn" data-action="close-modal">Зрозуміло!</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

'''
assert hook in g, 'hook ach'
g = g.replace(hook, rankhow + hook, 1)
print('rankhow ok')

wr('game.js', g)
print('game.js ok')
