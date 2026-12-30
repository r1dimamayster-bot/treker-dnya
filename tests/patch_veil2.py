# Частина 2: форма + радар категорій — статичні порожні стани.
from pathlib import Path

p = Path('game.js')
s = p.read_text(encoding='utf-8')

old_form = '''    ${fpts.some(p => p.v != null) ? '' : emptyVeil('🫀', 'Форма — середній % за 3 дні: показує, чи ти в ресурсі, чи на межі вигорання. Зʼявиться після 2–3 заповнених днів.')}
    ${hot >= 5 ? `<div class="g-hot">🔥 ${hot} днів поспіль ≥75% — ризик вигорання: заплануй легкий день</div>` : ''}
    <div class="g-spark">${fpts.map(p =>
      `<i style="height:${Math.max(4, p.v ?? 4)}%;${p.v == null ? 'opacity:.3' : `background:${FORM_COL(p.v)}`}" title="${sparkDay(p.ds)} — ${p.v == null ? 'без даних' : p.v + ' · ' + FORM_LBL(p.v)}"></i>`).join('')}<em class="g-spark-line" style="bottom:80%" title="ціль: ≥80"></em></div>
    ${sparkXRow(fpts)}
    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота = середній % за 3 дні<br>
      <i style="background:#a9c83a"></i>≥80 пік &nbsp;<i style="background:#d5b24e"></i>55+ стабільна &nbsp;<i style="background:#e8963c"></i>35+ просідає &nbsp;<i style="background:#c05746"></i>&lt;35 відновлення &nbsp;<i></i>без даних</div></details></div>
  </div>`;'''
new_form = '''    ${fpts.some(p => p.v != null) ? `${hot >= 5 ? `<div class="g-hot">🔥 ${hot} днів поспіль ≥75% — ризик вигорання: заплануй легкий день</div>` : ''}
    <div class="g-spark">${fpts.map(p =>
      `<i style="height:${Math.max(4, p.v ?? 4)}%;${p.v == null ? 'opacity:.3' : `background:${FORM_COL(p.v)}`}" title="${sparkDay(p.ds)} — ${p.v == null ? 'без даних' : p.v + ' · ' + FORM_LBL(p.v)}"></i>`).join('')}<em class="g-spark-line" style="bottom:80%" title="ціль: ≥80"></em></div>
    ${sparkXRow(fpts)}
    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота = середній % за 3 дні<br>
      <i style="background:#a9c83a"></i>≥80 пік &nbsp;<i style="background:#d5b24e"></i>55+ стабільна &nbsp;<i style="background:#e8963c"></i>35+ просідає &nbsp;<i style="background:#c05746"></i>&lt;35 відновлення &nbsp;<i></i>без даних</div></details></div>`
      : emptyVeil('🫀', 'Середній % за 3 дні — покаже, чи ти в ресурсі. Зʼявиться після 2–3 заповнених днів.')}
  </div>`;'''
assert old_form in s, 'form'
s = s.replace(old_form, new_form)

old_radar = '''        return any ? '' : `<div class="empty-veil"><div class="ev-ico">🎯</div><b>${hasAnyDays ? 'Цей місяць — 0%' : '🌱 Перший день!'}</b>
          <span>Радар сфер життя — в яких категоріях ти набираєш %. Заповниться, щойно завдання зароблять перші бали.</span></div>`; })()}
      ${attrFlower(g)}
      <div class="g-fleg">${(() => {
        return Object.entries(CATS).filter(([k]) => g.catPot[k] || S.tasks.some(t => t.cat === k))
          .map(([k, c]) => { const p = g.catPot[k] ? Math.min(100, Math.round((g.catEarn[k] || 0) / g.catPot[k] * 100)) : 0;
            return `<span class="g-fleg-i" title="${Math.round(g.catEarn[k] || 0)} / ${Math.round(g.catPot[k] || 0)} балів"><i style="background:${CAT_DOT[k] || '#a0aa94'}"></i>${c.n} · ${p}%</span>`; }).join(''); })()}
      </div>'''
new_radar = '''        if (!any) return `<div class="empty-static"><div class="ev-ico">🎯</div><b>${hasAnyDays ? 'Цей місяць — 0%' : '🌱 Перший день!'}</b>
          <span>Радар сфер життя — в яких категоріях ти набираєш %. Заповниться, щойно завдання зароблять перші бали.</span></div>`;
        return `${attrFlower(g)}
      <div class="g-fleg">${(() => {
        return Object.entries(CATS).filter(([k]) => g.catPot[k] || S.tasks.some(t => t.cat === k))
          .map(([k, c]) => { const p = g.catPot[k] ? Math.min(100, Math.round((g.catEarn[k] || 0) / g.catPot[k] * 100)) : 0;
            return `<span class="g-fleg-i" title="${Math.round(g.catEarn[k] || 0)} / ${Math.round(g.catPot[k] || 0)} балів"><i style="background:${CAT_DOT[k] || '#a0aa94'}"></i>${c.n} · ${p}%</span>`; }).join(''); })()}
      </div>`; })()}'''
assert old_radar in s, 'radar'
s = s.replace(old_radar, new_radar)

p.write_text(s, encoding='utf-8')

# стиль статичного порожнього стану
p = Path('styles.css')
s = p.read_text(encoding='utf-8')
if '.empty-static' not in s:
    s += '''
/* порожній стан графіків: статичний, без накладання */
.empty-static{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
  text-align:center;padding:20px 16px;min-height:110px}
.empty-static .ev-ico{font-size:24px}
.empty-static b{font-size:13.5px}
.empty-static span{font-size:11.5px;color:var(--muted);max-width:270px;line-height:1.45;overflow-wrap:break-word}
'''
p.write_text(s, encoding='utf-8')
print('part 2 done')
