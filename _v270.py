# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# ---- 1) місячна теплова мапа: великі клітинки, сітка по тижнях
anchor = 'function vCal() {'
assert s.count(anchor) == 1
hm_month = '''/* теплова мапа місяця: великі клітинки, читабельно на мобільному */
function heatmapMonthSVG(y, m) {
  const CW = 36, GAP = 5, ST = CW + GAP, PL = 8, PT = 22;
  const d0 = fmtD(today());
  const seg = (a, b, u) => a.map((c, i) => Math.round(c + (b[i] - c) * u)).join(',');
  const col = sc => {
    if (sc.pct <= 0) return '#f0b9ae';
    if (sc.pct > 100) return '#2fbf71';
    const t = sc.pct / 100;
    const C = t < .5 ? [[232,150,60],[213,242,78]] : [[213,242,78],[125,176,92]];
    return `rgb(${seg(C[0], C[1], t < .5 ? t * 2 : (t - .5) * 2)})`;
  };
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let dd = 1; dd <= dim; dd++) {
    const d = new Date(y, m, dd);
    const ds = fmtD(d), sc = score(ds);
    const day = S.log[ds];
    let fl = 0;
    if (day) for (const e of Object.values(day)) if (e.fail) fl++;
    let fill = '#e8eae2', txt = 'без завдань';
    if (_paused(ds)) { fill = '#c9d4e8'; txt = '⏸ пауза'; }
    else if (sc.n && ds <= d0) {
      if (!day) { txt = 'без відміток'; }
      else if (sc.pct <= 0 || (fl > 0 && fl >= sc.done)) { fill = '#f0b9ae'; txt = sc.pct + '%'; }
      else { fill = col(sc); txt = sc.pct + '%'; }
    } else if (sc.n) txt = 'попереду';
    const colX = dayIdx(d);                       // колонка = день тижня (пн..нд)
    const rowY = Math.floor((dd - 1 + dayIdx(new Date(y, m, 1))) / 7);
    const isT = ds === d0;
    cells.push(`<rect x="${PL + colX * ST}" y="${PT + rowY * ST}" width="${CW}" height="${CW}" rx="7"
      fill="${fill}"${isT ? ' stroke="#171c12" stroke-width="2.5"' : ''}><title>${ds.split('-').reverse().join('.')}: ${txt}</title></rect>
      <text x="${PL + colX * ST + CW / 2}" y="${PT + rowY * ST + CW / 2 + 4}" text-anchor="middle"
        font-size="12" font-weight="600" fill="rgba(20,26,16,.55)" pointer-events="none">${dd}</text>`);
  }
  const rows = Math.ceil((dim + dayIdx(new Date(y, m, 1))) / 7);
  const dlbl = DAYS.map((n, c) =>
    `<text class="hm-lab" x="${PL + c * ST + CW / 2}" y="${PT - 7}" text-anchor="middle">${n}</text>`).join('');
  const lg = ['#e8eae2', '#e8963c', '#d5f24e', '#7db05c', '#2fbf71'].map(c => `<i style="background:${c}"></i>`).join('');
  return `<svg class="chart-svg hm-svg hm-month" viewBox="0 0 ${PL * 2 + 7 * ST} ${PT + rows * ST + 4}">${dlbl}${cells.join('')}</svg>
    <div class="hm-legend"><span>менше</span>${lg}<span>більше</span></div>`;
}

function vCal() {'''
s = s.replace(anchor, hm_month)

# ---- 2) перемикач Рік/Місяць у шапці картки + місячна навігація
old = '''  <section class="card" style="margin-bottom:14px">
    <div class="card-head"><h3>Теплова мапа · ${y}</h3><span class="muted">продуктивність кожного дня року</span></div>
    ${heatmapSVG(y)}
  </section>'''
new = '''  <section class="card" style="margin-bottom:14px">
    <div class="card-head"><h3>Теплова мапа</h3>
      <div class="chip-row cal-seg">${[['year', 'Рік'], ['month', 'Місяць']]
        .map(([k, l]) => `<button class="chip${(S.ui.hmMode || 'year') === k ? ' sel' : ''}" data-action="hm-mode" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${(S.ui.hmMode || 'year') === 'month' ? (() => {
      const hm = S.ui.hmM != null ? S.ui.hmM : (y === cy ? cm : 0);
      return `<div class="pz-cal-head">
        <button class="nav-btn" data-action="hm-m-prev" title="попередній місяць">‹</button>
        <b>${MONTHS[hm]} ${y}</b>
        <button class="nav-btn" data-action="hm-m-next" title="наступний місяць" ${y >= cy && hm >= cm ? 'disabled style="opacity:.35"' : ''}>›</button>
      </div>` + heatmapMonthSVG(y, hm);
    })() : heatmapSVG(y)}
  </section>'''
assert s.count(old) == 1, 'hm card not found'
s = s.replace(old, new)

# ---- 3) обробники дій
old = "  else if (a === 'cal-view') { S.ui.calView = el.dataset.v; render(); }"
new = """  else if (a === 'cal-view') { S.ui.calView = el.dataset.v; render(); }
  else if (a === 'hm-mode') { S.ui.hmMode = el.dataset.v; render(); }
  else if (a === 'hm-m-prev' || a === 'hm-m-next') {
    const cy0 = new Date().getFullYear(), cm0 = new Date().getMonth();
    let hm = S.ui.hmM != null ? S.ui.hmM : ((S.ui.calY || cy0) === cy0 ? cm0 : 0);
    hm += a === 'hm-m-next' ? 1 : -1;
    if (hm < 0) { hm = 11; S.ui.calY = (S.ui.calY || cy0) - 1; }
    if (hm > 11) { hm = 0; S.ui.calY = (S.ui.calY || cy0) + 1; }
    S.ui.hmM = hm; render();
  }"""
assert s.count(old) == 1, 'action not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
