/* ==========================================================================
   LIFE RPG — ігровий шар поверх трекера дня.
   Рівні атрибутів, HP, золото, досягнення,
   скарбниця (реальні грн → мрія), щогодинний пульс,
   рекорди, прогнози, цитата дня.
   Стан зберігається у S.game → data.json (поле "game").
   ========================================================================== */

const G = () => S.game || (S.game = {});
function gameDefaults() {
  const g = G();
  g.ach = g.ach || {};              // id -> ts розблокування
  g.frozen = g.frozen || {};
  if (!Array.isArray(g.awards)) g.awards = [];   // звання минулих років: [{year, rank, xp}]        // дата -> true (заморожений день)
  if (!Array.isArray(g.fusions)) g.fusions = []; // злиття карток нагород
  g.fund = g.fund || 0;             // грн переказано зі скарбниці в мрії
  g.name = g.name || '';
  g.avatar = g.avatar || '🛡️';
  g.photo = g.photo || null;        // attachments/... або dataURL
  if (g.lastLevel == null) g.lastLevel = -1;
  return g;
}

/* ---------------- атрибути ---------------- */
const ATTRS = {
  spirit: { n: 'Дух',     icon: '🕊️', c: '#7fae5e', cats: ['faith'] },
  body:   { n: 'Тіло',    icon: '⚔️', c: '#5b9bd5', cats: ['sport'] },
  will:   { n: 'Воля',    icon: '🛡️', c: '#b0865b', cats: ['discipline', 'morning'] },
  mind:   { n: 'Розум',   icon: '📖', c: '#9a7fd0', cats: ['work'] },
  life:   { n: 'Буття',   icon: '🌿', c: '#d5b24e', cats: ['food', 'rest', 'other', 'summary'] },
  coin:   { n: 'Фінанси', icon: '◈',  c: '#d9a441', money: true },
};
const ATTR_OF = {};
Object.entries(ATTRS).forEach(([k, a]) => (a.cats || []).forEach(c => ATTR_OF[c] = k));

/* звання ЗСУ: ростуть від % виконання за місяць.
   Кап за кількістю зарахованих місяців (≥80%; для генеральських ≥90%):
   1→Ст.солдат 2→Сержант 3→Штаб-сержант 4→ГМ-сержант 5→Лейтенант 6→Капітан
   7→Майор 8→Підполковник 9→Полковник 10→Бриг.генерал 11→Ген-лейтенант 12→Генерал */
const FULL_RANKS = ['Рекрут', 'Солдат', 'Старший солдат', 'Молодший сержант', 'Сержант',
  'Старший сержант', 'Головний сержант', 'Штаб-сержант', 'Майстер-сержант',
  'Старший майстер-сержант', 'Головний майстер-сержант', 'Молодший лейтенант', 'Лейтенант',
  'Старший лейтенант', 'Капітан', 'Майор', 'Підполковник', 'Полковник',
  'Бригадний генерал', 'Генерал-майор', 'Генерал-лейтенант', 'Генерал',
  'Генеральний хорунжий', 'Генеральний бунчужний', 'Генеральний осавул',
  'Генеральний суддя', 'Генеральний писар', 'Обозний', 'Гетьман', 'Король', 'Царь',
  'Імператор', 'Верховний Імператор', 'Імператор Світів', 'Архонт', 'Верховний Архонт',
  'Протектор', 'Лорд-Протектор', 'Володар Континентів', 'Володар Світу', 'Хранитель Світу',
  'Володар Планет', 'Архістратиг Зірок', 'Генералісимус', 'Генералісимус Галактики',
  'Володар Галактики', 'Володар Всесвіту', 'Хранитель Всесвіту', 'Верховний Володар',
  'Аватар', 'Аватара Воїна', 'Аватар Вічності', 'Страж Епох', 'Воїн Вічності',
  'Вічний Страж', 'Легенда', 'Нескорене Світло'];
const CAPS = [2, 4, 7, 10, 12, 14, 15, 16, 17, 18, 20, 21];
const RANK_G = i => i <= 2 ? 'r' : i <= 10 ? 's' : i <= 14 ? 'oj' : i <= 17 ? 'os' : i <= 21 ? 'og' : i <= 28 ? 'h' : i <= 33 ? 'k' : i <= 37 ? 'a' : i <= 41 ? 'w' : i <= 48 ? 'c' : i <= 51 ? 'n' : 'e';
const GROUP_N = { r: 'рядовий склад', s: 'сержантський склад', oj: 'молодший офіцерський склад',
                  os: 'старший офіцерський склад', og: 'вищий офіцерський склад', h: 'генеральна старшина', k: 'монархія', a: 'архонти', w: 'володарі світів', c: 'космічні сили', n: 'небесні сили', e: 'вічні' };
const RANK_C = { r: '#8a9678', s: '#b0865b', oj: '#5b9bd5', os: '#9a7fd0', og: '#d5a41e', h: '#e04f2c', k: '#8a2be2', a: '#c9a227', w: '#e8b800', c: '#6a5ae0', n: '#4fc3f7', e: '#ffdf6b' };
const rankOf = i => FULL_RANKS[Math.max(0, Math.min(56, i))];
const rankColor = i => RANK_C[RANK_G(Math.max(0, Math.min(56, i)))];

/* % виконання за місяць (got/tot по всіх днях з запланованими завданнями) */
/* ---------------- бонус 100% ----------------
   7 шт/міс, невикористані накопичуються; день закривається як 100% лише для рангу,
   статистика і графіки не змінюються (на графіку — зірочка) */
function bonusInit() {
  const g_ = G();
  if (typeof g_.bonus === 'number') { g_.bonusXp = g_.bonus; delete g_.bonus; }  // старе числове поле → перейменувати
  g_.bonus = (g_.bonus && typeof g_.bonus === 'object') ? g_.bonus : {};
  g_.bonus.pool = g_.bonus.pool ?? 7;
  g_.bonus.used = g_.bonus.used || {};
  g_.bonus.monthsUsed = g_.bonus.monthsUsed || {};
  const d = new Date(), ym = d.getFullYear() * 12 + d.getMonth();
  if (g_.bonus.lastYm == null) g_.bonus.lastYm = ym;                    // перший запуск — 7 уже нараховано
  else if (g_.bonus.lastYm < ym) {
    g_.bonus.pool += 7 * (ym - g_.bonus.lastYm);
    g_.bonus.lastYm = ym;
    save();
  }

  return g_.bonus;
}
const bonusUsed = ds => !!(G().bonus && typeof G().bonus === 'object' && G().bonus.used && G().bonus.used[ds]);
/* відпустка/хвороба: день «не існував» — не рахується в % місяця, не рве серію, не дає XP */
const pausedDay = ds => !!(G().paused && G().paused[ds]);
/* день народження з профілю — щороку, безкоштовно */
const isBday = ds => {
  try {
    const b = ACC.accounts[ACC.current].profile.bday;
    return !!b && ds.slice(5) === b.slice(5);
  } catch { return false; }
};
/* % дня з бонусом: виконані лишають свій внесок, провалені → 0,
   невиконані/пропущені закриваються як mult×100% (1 = Бонус 100%, 1.5 = день народження) */
function bonusDayPct(ds, mult = 1) {
  const ts = tasksFor(ds), day = S.log[ds] || {};
  if (!ts.length) return 0;
  let sum = 0, max = 0;
  for (const t of ts) {
    const tm = t.w * 10 + (t.prio || 3) * 10;
    max += tm;
    const e = day[t.id];
    // done → реальний рейтинг · fail → 0 (провал лишається провалом) · без відмітки → mult×
    const lb = typeof dreamOfTask === 'function' && dreamOfTask(t.id) ? 1.1 : 1;
    sum += e?.done ? tm * lb * (e.rating || 10) / 10 : e?.fail ? 0 : tm * lb * mult;
  }
  return max ? Math.min(mult * 100, Math.round(sum / max * 1000) / 10) : 0;
}

function _monthScoreCalc(y, m) {
  let pts = 0, n = 0, active = 0, elapsed = 0;
  const d1 = new Date(y, m + 1, 1), ds0 = fmtD(today());
  for (let d = new Date(y, m, 1); d < d1; d = addDays(d, 1)) {
    const ds = fmtD(d);
    if (ds > ds0) break;
    if (ds < gameStart()) continue;   // дні до початку гри — не існували для гравця: без штрафу
    if (pausedDay(ds)) {
      /* пауза не «нуль» і не пропуск: день зараховується мінімум на 50%,
         виконані завдання — за фактом (вище 50% — рахується реальний результат) */
      elapsed++; active++;
      const sc = score(ds);
      if (sc.n) { pts += Math.max(50, sc.pct) * Math.min(1, sc.n / 5) * sc.n; n += sc.n; }
      continue;
    }
    elapsed++;
    const bmul = Math.max(bonusUsed(ds) ? 1 : 0, isBday(ds) ? 1.5 : 0);   // Бонус 100% / день народження (150%)
    if (bmul) {
      const sc = score(ds);
      if (!sc.n) continue;
      active++; const bp = bonusDayPct(ds, bmul);
      pts += bp * Math.min(1, sc.n / 5) * sc.n; n += sc.n;
      continue;
    }
    const sc = score(ds);
    if (sc.n) { active++; pts += sc.pct * Math.min(1, sc.n / 5) * sc.n; n += sc.n; }
  }
  // бонуси досягнень — лише ті, що вже були зароблені на кінець цього місяця:
  // нове досягнення не підтягує ретроактивно попередні місяці (закрита історія не гуляє)
  const mEnd = new Date(y, m + 1, 1).getTime() - 1;
  const mEndCapped = Math.min(mEnd, Date.now());   // для поточного місяця — все зароблене досі
  // дні без завдань знижують результат, але м'яко (√): півмісяця заповненості ≠ -50%
  return n ? (pts / n + achBonus(null, mEndCapped)) * Math.sqrt(active / elapsed) : 0;
}

/* середній коеф. дебафу місяця (1 = без дебафу) */
function monthEff(y, m) {
  let e = 0, n = 0;
  const d1 = new Date(y, m + 1, 1), ds0 = fmtD(today());
  for (let d = new Date(y, m, 1); d < d1; d = addDays(d, 1)) {
    const ds = fmtD(d);
    if (ds > ds0) break;
    if (pausedDay(ds)) continue;
    const sc = score(ds);
    if (sc.n) { e += Math.min(1, sc.n / 5) * sc.n; n += sc.n; }
  }
  return n ? e / n : 1;
}

/* стан звання: q зарахованих місяців + інтерполяція поточним місяцем */
function _rankInfoCalc(y = new Date().getFullYear(), cm = new Date().getMonth()) {
  const cy = new Date().getFullYear();
  const isCur = y === cy;
  const lim = isCur ? cm : 12;
  // служба: місяць ≥50% → +1 міс.-екв; ≥90% → +1.5; ≥130% → +2; ≥150% → +3 (перепригнення)
  let me = 0;
  const mScores = [];
  let s105 = 0, s90 = 0, s80 = 0;   // серійні бонуси за стабільність
  for (let m = 0; m < lim; m++) {
    const p = monthScore(y, m);
    mScores.push(p);
    if (p >= 50) me += p >= 150 ? 3 : p >= 130 ? 2 : p >= 90 ? 1.5 : 1;
    s105 = p >= 105 ? s105 + 1 : 0;
    s90 = p >= 90 ? s90 + 1 : 0;
    s80 = p >= 80 ? s80 + 1 : 0;
    if (s105 === 2) { me += 1; s105 = 0; }   // ≥105% ×2 міс → +1 екстра
    if (s90 === 3) { me += 1; s90 = 0; }     // ≥90% ×3 міс → +1 екстра
    if (s80 === 5) { me += 1; s80 = 0; }     // ≥80% ×5 міс → +1 екстра
  }
  const meC = Math.min(56, me);
  let idx = meC, cur = 0;
  if (isCur) {
    cur = monthScore(y, cm);
    const pot0 = cur >= 150 ? 3 : cur >= 130 ? 2 : cur >= 90 ? 1.5 : cur >= 50 ? 1 : cur / 50;  // незакритий — частково
    // звання — це місяці служби: незакритий місяць дає лише пропорційну частину
    // за фактично прослуженими днями цього місяця — інакше новачок із кількома
    // ідеальними днями миттєво стрибав у сержанти
    const dim = new Date(y, cm + 1, 0).getDate();
    const mStart = new Date(y, cm, 1);
    const gs = new Date(gameStart() + 'T12:00:00');
    const servedFrom = mStart > gs ? mStart : gs;
    const servedDays = Math.max(1, Math.round((new Date() - servedFrom) / 86400000) + 1);
    const pot = pot0 * Math.min(1, servedDays / dim);
    idx = Math.min(56, Math.floor(me + pot));
  }
  // військове звання не відбирають: раз зароблене звання-досягнення — постійна підлога рангу,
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
  const needEq = ladderNext - me;                     // скільки міс.-екв. бракує цього місяця
  const ladderNeed = idx >= 56 ? null
    : needEq <= 1 ? 50 : needEq <= 1.5 ? 90 : needEq <= 2 ? 130 : needEq <= 3 ? 150 : null;
  return { idx, q: meC, cur: Math.round(cur), need: 50,
           baseIdx: meC, nextIdx: ladderNext, mScores,
           qualified: mScores.filter(s => s >= 50).length,
           eff: isCur ? monthEff(y, cm) : 1,
           ladderNext, ladderNeed,
           nextCap: ladderNext, nextNeed: 50 };
}


const xpLevel = xp => Math.floor(Math.sqrt(xp / 40));
const lvlBase = l => 40 * l * l;
const lvlSpan = l => 40 * (2 * l + 1);      // XP від рівня l до l+1

const FREEZE_COST = 150;
const mondayISO = d => { const x = new Date(d); x.setDate(x.getDate() - dayIdx(x)); return fmtD(x); };
const frozenDay = ds => !!G().frozen?.[ds];

/* ---------------- цитати дня ---------------- */
const QUOTES = (window.QUOTES_XL && window.QUOTES_XL.length) ? window.QUOTES_XL : [
  '«Дисципліна — це міст між цілями та результатами.»',
];

/* ефективний список: базові (з правками/вилученнями з S.game.q) + власні.
   id: 'b<індекс>' — базова, 'u<індекс>' — користувацька */
function quotesAll() {
  const q = (S.game && S.game.q) || {};
  const out = [];
  QUOTES.forEach((t, i) => {
    const id = 'b' + i;
    if (q.del && q.del[id]) return;
    out.push({ id, text: (q.fix && q.fix[id] != null) ? q.fix[id] : t });
  });
  (q.add || []).forEach((t, i) => out.push({ id: 'u' + i, text: t }));
  return out;
}

/* мішок без повторів: поки коло не пройде — одна й та сама цитата на день,
   потім нове перемішане коло */
const _qbagKey = 'tq_qbag_v1';
const quoteOfDay = () => {
  const all = quotesAll();
  if (!all.length) return '«Кожен день — новий шанс.»';
  let st = null;
  try { st = JSON.parse(localStorage.getItem(_qbagKey) || 'null'); } catch {}
  if (!st || !Array.isArray(st.bag)) st = { bag: [], day: '', cur: null };
  const dayKey = fmtD(today());
  if (st.day !== dayKey) {
    st.day = dayKey;
    let id = null;
    while (st.bag.length) { const c = st.bag.pop(); if (all.some(o => o.id === c)) { id = c; break; } }
    if (!id) {
      st.bag = all.map(o => o.id);
      for (let i = st.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const x = st.bag[i]; st.bag[i] = st.bag[j]; st.bag[j] = x; }
      id = st.bag.pop();
    }
    st.cur = id;
    try { localStorage.setItem(_qbagKey, JSON.stringify(st)); } catch {}
  }
  const cur = all.find(o => o.id === st.cur) || all[0];
  return cur.text;
};

/* ---------------- вигляд: ЦИТАТИ (список/правки/свої) ---------------- */
function vQuotes() {
  const all = quotesAll();
  const q = (S.game.q = S.game.q || {});
  const customN = (q.add || []).length;
  const rows = all.map(o => `
    <div class="qt-row" data-qt="${esc(o.text.toLowerCase())}">
      <div class="qt-txt">${esc(o.text)}${o.id[0] === 'u' ? ' <i class="qt-own">своя</i>' : ''}</div>
      <div class="qt-ops">
        <button class="btn ghost sm" data-action="q-edit" data-id="${o.id}" title="редагувати">✎</button>
        <button class="btn danger sm" data-action="q-del" data-id="${o.id}" title="видалити">✕</button>
      </div>
    </div>`).join('');
  return `<section class="card">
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
  </section>`;
}
function qFilter(s) {
  s = (s || '').trim().toLowerCase();
  document.querySelectorAll('.qt-row').forEach(r => {
    r.style.display = !s || (r.dataset.qt || '').includes(s) ? '' : 'none';
  });
}
async function qAct(a, el) {
  const q = (S.game.q = S.game.q || {});
  if (a === 'q-add') {
    const inp = document.getElementById('qAddTxt');
    const t = (inp && inp.value || '').trim().slice(0, 300);
    if (!t) return;
    (q.add = q.add || []).push(t);
    save(); render();
    setTimeout(() => { const n = document.querySelector('.qt-list'); if (n) n.scrollTop = n.scrollHeight; }, 30);
    return;
  }
  if (a === 'q-clear') {
    if (!(await uiConfirm('Видалити ВСІ цитати — і базові, і свої? Список стане порожнім. Повернути базові можна кнопкою «↺ Базові».', { danger: true, ok: 'Видалити все', title: '💬 Цитати' }))) return;
    for (const o of quotesAll()) if (o.id[0] === 'b') (q.del = q.del || {})[o.id] = 1;
    q.add = []; q.fix = {};
    save(); render(); return;
  }
  if (a === 'q-reset') {
    if (!(await uiConfirm('Повернути базові цитати? Вилучені відновляться, правки скинуться. Свої лишаться.', { ok: 'Повернути', title: '💬 Цитати' }))) return;
    q.del = {}; q.fix = {};
    save(); render(); return;
  }
  const id = el.dataset.id || '';
  if (a === 'q-del') {
    if (!(await uiConfirm('Видалити цю цитату з кола?', { danger: true, ok: 'Видалити', title: '💬 Цитати' }))) return;
    if (id[0] === 'u') (q.add || []).splice(+id.slice(1), 1);
    else (q.del = q.del || {})[id] = 1;
    save(); render(); return;
  }
  if (a === 'q-edit') {
    const all = quotesAll();
    const o = all.find(x => x.id === id);
    if (!o) return;
    const t = ((await uiPrompt('Цитата:', o.text, '💬 Редагування')) || '').trim();
    if (!t || t === o.text) return;
    if (id[0] === 'u') { if (q.add) q.add[+id.slice(1)] = t; }
    else (q.fix = q.fix || {})[id] = t;
    save(); render();
  }
}

/* ---------------- похідний стан гри ---------------- */
function _computeGameCalc(until) {
  _abG = null; _abVal = null;               // дані змінились → бонус перерахувати
  gameDefaults();
  const g = {
    xp: {}, catXp: {}, catPot: {}, catEarn: {}, taskDays: {}, taskSum: {}, taskDates: {}, units: {},
    fuelGrn: 0, rateBonus: 0, daysDone: 0, days80: 0,
    perfectDates: [],
    xpDays: {}, totalDone: 0, totalFails: 0, doneDates: [],
  };
  const days = Object.keys(S.log).sort();
  const tds = fmtD(today());
  const endDs = until && until < tds ? until : tds;
  for (let _d = days.length ? new Date(days[0] + 'T12:00:00') : null; _d && fmtD(_d) <= endDs; _d = addDays(_d, 1)) {
    const ds = fmtD(_d);
    if (pausedDay(ds)) continue;
    const entries = S.log[ds] || {};
    const ts = tasksFor(ds);
    const sc = score(ds);
    if (sc.n > 0 && sc.pct >= 80) g.days80++;
    if (sc.n > 0 && sc.pct < 20) g.lowDays = (g.lowDays || 0) + 1;
    if (sc.n > 0) g.maxDayPct = Math.max(g.maxDayPct || 0, Math.round(sc.pct));
    let allDone = ts.length > 0, didAny = false;

    for (const t of ts) {
      const e = entries[t.id];
      const tmCat = t.w * 10 + (t.prio || 3) * 10;
      g.catPot[t.cat] = (g.catPot[t.cat] || 0) + tmCat;
      if (e?.fail) g.totalFails++;
      else if (!e?.done && ds < tds) g.totalFails++;   // минулий день без відмітки — завдання не виконано
      if (!e?.done) { allDone = false; continue; }
      didAny = true; g.totalDone++;
      g.catEarn[t.cat] = (g.catEarn[t.cat] || 0) + tmCat * (e.rating || 10) / 10;
      if (e.ts) { const h = new Date(e.ts).getHours(); if (h < 8) g.earlyDone = (g.earlyDone || 0) + 1; if (h >= 23) g.lateDone = (g.lateDone || 0) + 1; }
      if (e.note) g.noteCount = (g.noteCount || 0) + 1;
      const a = ATTR_OF[t.cat] || 'life';
      const wxp = Math.round(t.w * (1 + ((t.prio || 3) - 1) * .075));   // пріоритет 1-5 -> x1.0-1.3
      g.xp[a] = (g.xp[a] || 0) + wxp;
      g.catXp[t.cat] = (g.catXp[t.cat] || 0) + wxp;
      g.xpDays[ds] = (g.xpDays[ds] || 0) + wxp;
      g.taskDays[t.id] = (g.taskDays[t.id] || 0) + 1;
      (g.taskDates[t.id] = g.taskDates[t.id] || []).push(ds);
      if (!g.doneDates.includes(ds)) g.doneDates.push(ds);
      if (e.value != null) {
        g.taskSum[t.id] = (g.taskSum[t.id] || 0) + (+e.value || 0);
        const m = t.metric;
        if (m) {
          g.units[m.unit] = (g.units[m.unit] || 0) + (+e.value || 0);
          if (m.conv?.type === 'fuel') g.fuelGrn += e.value * m.conv.rate / 100 * m.conv.price;
          if (m.conv?.type === 'coef' && m.conv.result === 'грн') g.fuelGrn += e.value * (m.conv.k || 1);
        }
      }
      if ((e.rating || 0) >= 7) {   // бонус якості: висока оцінка → додатковий XP у той самий атрибут
        const qxp = Math.max(1, Math.round(Math.ceil(t.w / 2) * ((e.rating || 10) / 10)));
        g.xp[a] = (g.xp[a] || 0) + qxp;
        g.catXp[t.cat] = (g.catXp[t.cat] || 0) + qxp;
        g.xpDays[ds] = (g.xpDays[ds] || 0) + qxp;
        g.rateBonus += qxp;
      }
    }
    if (allDone) g.perfectDates.push(ds);
    if (didAny) g.daysDone++;
  }

  g.dreamDone = (S.dreams || []).filter(d => d.done).length;
  g.xp.coin = Math.round(g.fuelGrn / 5) + g.dreamDone * 100;
  g.totalXP = Object.values(g.xp).reduce((a, b) => a + b, 0);
  g.level = xpLevel(g.totalXP);
  g.hp = computeHP();

  // стрік
  let cur = 0, max = 0;
  const okDay = ds => { const sc = score(ds); return sc.n > 0 && (sc.pct >= 80 || frozenDay(ds)); };
  const startD = days.length ? new Date(days[0] + 'T12:00:00') : today();
  const endD = until ? new Date(until + 'T12:00:00') : today();
  for (let d = new Date(startD); d <= endD; d = addDays(d, 1)) {
    if (okDay(fmtD(d))) { cur++; max = Math.max(max, cur); } else cur = 0;
  }
  g.maxStreak = max;

  // середня продуктивність і середній XP/день за 14 днів — для прогнозів
  let pctSum = 0, pctN = 0, xpSum = 0;
  for (let i = 0; i < 14; i++) {
    const ds = fmtD(addDays(today(), -i));
    const sc = score(ds);
    if (sc.n > 0) { pctSum += sc.pct; pctN++; xpSum += g.xpDays[ds] || 0; }
  }
  g.avgPct = pctN ? Math.round(pctSum / pctN) : 0;
  g.avgXP = pctN ? xpSum / pctN : 0;

  g.treasury = Math.max(0, Math.round(g.fuelGrn - G().fund));

  g.byName = (re, field) => S.tasks.filter(t => re.test(t.name))
    .reduce((a, t) => a + ((field === 'sum' ? g.taskSum : g.taskDays)[t.id] || 0), 0);
  g.streakOf = re => {
    let best = 0;
    for (const t of S.tasks.filter(t => re.test(t.name))) {
      let c = 0, prev = null;
      for (const ds of (g.taskDates[t.id] || []).slice().sort()) {
        const d = new Date(ds + 'T12:00:00');
        c = (prev && Math.round((d - prev) / 86400000) === 1) ? c + 1 : 1;
        best = Math.max(best, c); prev = d;
      }
    }
    return best;
  };
  const cy = String(new Date().getFullYear());
  g.yearXP = Math.round(Object.entries(g.xpDays)
    .filter(([ds]) => ds.startsWith(cy)).reduce((a, [, v]) => a + v, 0));
  g.attrs = Object.entries(ATTRS).map(([k, a]) => {
    const xp = Math.round(g.xp[k] || 0), l = xpLevel(xp);
    return { k, ...a, xp, lvl: l, cur: xp - lvlBase(l), need: lvlSpan(l) };
  });
  return g;
}

/* стан форми: порада + колір */
function formHint(hp) {
  if (hp >= 80) return { t: 'Пік форми — бери важкі завдання', c: '#5d8a1e' };
  if (hp >= 55) return { t: 'Стабільна форма — ритм тримається', c: '#8a6a12' };
  if (hp >= 35) return { t: 'Форма просідає — полегши день', c: '#b06030' };
  return { t: 'День відновлення — без насилля над собою', c: '#c05746' };
}

function computeHP() {
  let s = 0, n = 0;
  for (let i = 0; i < 3; i++) {
    const sc = score(fmtD(addDays(today(), -i)));
    if (sc.n > 0) { s += sc.pct; n++; }
  }
  return n ? Math.round(s / n) : 100;
}

/* ---------------- досягнення ---------------- */
/* допоміжні лічильники для досягнень */
const achDays = () => Object.keys(S.log).sort();
const achComeback = () => { let prev = null, n = 0;
  for (const ds of achDays()) { const sc = score(ds);
    if (sc.n <= 0) continue;
    if (prev !== null && prev < 20 && sc.pct >= 80) n++;
    prev = sc.pct; }
  return n; };
const achNoFailRun = () => { let c = 0, b = 0;
  const days = achDays(); if (!days.length) return 0;
  const tds = fmtD(today());
  for (let d = new Date(days[0] + 'T12:00:00'); fmtD(d) <= tds; d = addDays(d, 1)) {
    const ds = fmtD(d), sc = score(ds);
    if (sc.n <= 0) continue;                     // день без завдань — нейтральний: не рахує і не рве
    if (pausedDay(ds)) continue;                 // пауза — нейтральна
    const day = S.log[ds] || {};
    let bad = 0, doneN = 0;
    for (const t of tasksFor(ds)) {
      const e = day[t.id];
      if (e?.done) doneN++;
      else if (e?.fail) bad++;
      else if (ds < tds) bad++;                  // минулий день без відмітки — пропущено = провал
    }
    c = (doneN > 0 && !bad) ? c + 1 : 0;
    b = Math.max(b, c); }
  return b; };
const achPerfRun = g => { let c = 0, b = 0, prev = null;
  for (const ds of (g.perfectDates || []).slice().sort()) {
    const d = new Date(ds + 'T12:00:00');
    c = (prev && Math.round((d - prev) / 86400000) === 1) ? c + 1 : 1;
    b = Math.max(b, c); prev = d; }
  return b; };
const achSteelWeek = () => {
  const wk = {};
  for (const ds of achDays()) { const sc = score(ds); if (sc.n <= 0) continue;
    const k = fmtD(mondayOf(new Date(ds + 'T12:00:00')));
    (wk[k] = wk[k] || []).push(sc.pct); }
  return Object.values(wk).some(v => v.length >= 5 && v.every(p => p >= 80)); };
const achSundays = () => achDays().filter(ds => dayIdx(new Date(ds + 'T12:00:00')) === 6 && score(ds).pct >= 80).length;
const achQuestDone = () => { let n = 0;
  for (const ds of achDays()) { const q = questTaskOf(ds); if (q && entry(ds, q)?.done) n++; }
  return n; };
const achFocusMin = () => Object.values(G().focus || {}).reduce((a, b) => a + (+b || 0), 0);
const achRate9 = () => { let n = 0;
  for (const ds of achDays()) for (const e of Object.values(S.log[ds] || {}))
    if ((e.rating || 0) >= 9) n++;
  return n; };
const ACHS = [
  { id: 'first',   i: '👣', n: 'Перший крок',        d: 'виконати перше завдання',              c: g => g.daysDone >= 1 },
  { id: 'day80',   i: '🌤️', n: 'Хороший день',      d: 'закрити день на ≥80%',                 c: g => g.days80 >= 1 },
  { id: 'perf1',   i: '⭐', n: 'Ідеальний день',    d: '100% завдань за день',                 c: g => g.perfectDates.length >= 1 },
  { id: 'perf7',   i: '🌟', n: 'Ідеальна сімка',    d: '7 ідеальних днів',                     c: g => g.perfectDates.length >= 7, p: g => [g.perfectDates.length, 7] },
  { id: 'st7',     i: '🔥', n: 'Тиждень вогню',     d: 'серія 7 днів поспіль',                 c: g => g.maxStreak >= 7,  p: g => [g.maxStreak, 7] },
  { id: 'st30',    i: '☄️', n: 'Незламний',         d: 'серія 30 днів',                        c: g => g.maxStreak >= 30, p: g => [g.maxStreak, 30] },
  { id: 'st100',   i: '🏔️', n: 'Еверест',          d: 'серія 100 днів',                       c: g => g.maxStreak >= 100, p: g => [g.maxStreak, 100] },
  // Дух
  { id: 'bib1',    i: '📖', n: 'Перша глава',       d: 'прочитати главу Біблії',               c: g => (g.units['глав'] || 0) >= 1 },
  { id: 'bib50',   i: '✝️', n: 'Мандрівник Слова',  d: '50 глав Біблії',                       c: g => (g.units['глав'] || 0) >= 50,  p: g => [g.units['глав'] || 0, 50] },
  { id: 'bib365',  i: '👑', n: 'Рік у Слові',       d: '365 глав Біблії',                      c: g => (g.units['глав'] || 0) >= 365, p: g => [g.units['глав'] || 0, 365] },
  { id: 'serm4',   i: '🕊️', n: 'Слухач',           d: '4 конспекти проповідей',                c: g => g.byName(/проповід/i, 'days') >= 4, p: g => [g.byName(/проповід/i, 'days'), 4] },
  // Тіло
  { id: 'pull300', i: '💪', n: 'Силач',             d: '300 повторень сили',                   c: g => g.byName(/підтяг|віджим|присід/i, 'sum') >= 300,  p: g => [g.byName(/підтяг|віджим|присід/i, 'sum'), 300] },
  { id: 'pull1k',  i: '🏋️', n: 'Жалізо',           d: '1000 повторень сили',                  c: g => g.byName(/підтяг|віджим|присід/i, 'sum') >= 1000, p: g => [g.byName(/підтяг|віджим|присід/i, 'sum'), 1000] },
  { id: 'train10', i: '🏃', n: 'У ритмі',          d: '10 тренувань',                          c: g => g.byName(/^тренування/i, 'days') >= 10, p: g => [g.byName(/^тренування/i, 'days'), 10] },
  { id: 'water50', i: '💧', n: 'Гідратація',       d: '50 літрів води',                        c: g => (g.units['літри'] || 0) >= 50, p: g => [g.units['літри'] || 0, 50] },
  // Воля
  { id: 'wake7',   i: '🌅', n: 'Ранковий птах',    d: '7 ранкових підйомів',                   c: g => g.byName(/підйом/i, 'days') >= 7, p: g => [g.byName(/підйом/i, 'days'), 7] },
  { id: 'cof7',    i: '☕', n: 'Тверезий тиждень', d: '7 днів поспіль без куплиної кави',      c: g => g.streakOf(/кави/i) >= 7, p: g => [g.streakOf(/кави/i), 7] },
  { id: 'insta14', i: '📵', n: 'Цифрова тиша',     d: '14 днів у ліміті інстаграму',           c: g => g.byName(/інстаграм/i, 'days') >= 14, p: g => [g.byName(/інстаграм/i, 'days'), 14] },
  // Розум
  { id: 'word500', i: '🗣️', n: '500 слів',         d: '500 англійських слів',                  c: g => (g.units['слів'] || 0) >= 500,  p: g => [g.units['слів'] || 0, 500] },
  { id: 'word2k',  i: '🧠', n: 'Поліглот',         d: '2000 англійських слів',                 c: g => (g.units['слів'] || 0) >= 2000, p: g => [g.units['слів'] || 0, 2000] },
  { id: 'book300', i: '📚', n: 'Бібліофіл',        d: '300 сторінок книг',                     c: g => (g.units['стор.'] || 0) >= 300, p: g => [g.units['стор.'] || 0, 300] },
  { id: 'pdr',     i: '🚗', n: 'За кермом',        d: '10 занять з ПДР',                       c: g => g.byName(/пдр/i, 'days') >= 10, p: g => [g.byName(/пдр/i, 'days'), 10] },
  // Фінанси
  { id: 'fuel500', i: '⛽', n: 'Економ',            d: '500 грн зекономлено на пальному',        c: g => g.fuelGrn >= 500,  p: g => [Math.round(g.fuelGrn), 500] },
  { id: 'fuel3k',  i: '🏦', n: 'Скарбник',         d: '3000 грн зекономлено',                  c: g => g.fuelGrn >= 3000, p: g => [Math.round(g.fuelGrn), 3000] },
  { id: 'fund1',   i: '🎁', n: 'Інвестор мрії',    d: 'перший внесок у мрію зі скарбниці',     c: g => G().fund > 0 },
  { id: 'dreamok', i: '🏆', n: 'Здійснена мрія',   d: 'одну мрію виконано',                    c: g => g.dreamDone >= 1 },
  // Серії, обсяги, пульс, рівні
  { id: 'st14',    i: '🗓️', n: 'Два тижні вогню',  d: 'серія 14 днів поспіль',                 c: g => g.maxStreak >= 14, p: g => [g.maxStreak, 14] },
  { id: 'tasks50', i: '🥉', n: 'Півсотні',         d: '50 виконаних завдань',                  c: g => g.totalDone >= 50,  p: g => [g.totalDone, 50] },
  { id: 'tasks100',i: '✅', n: 'Сотня',            d: '100 виконаних завдань',                 c: g => g.totalDone >= 100, p: g => [g.totalDone, 100] },
  { id: 'tasks500',i: '🏅', n: 'П’ятисотий',      d: '500 виконаних завдань',                 c: g => g.totalDone >= 500, p: g => [g.totalDone, 500] },
  { id: 'mo1',     i: '📅', n: 'Місяць вогню',     d: 'закрити місяць на ≥80%',                  c: g => rankInfo().mScores.some(x => x >= 80) },
  { id: 'mo3',     i: '🗓️', n: 'Квартал',          d: '3 зараховані місяці',                     c: g => rankInfo().qualified >= 3, p: g => [rankInfo().qualified, 3] },
  { id: 'mo6',     i: '🏅', n: 'Пів року служби',  d: '6 зарахованих місяців',                   c: g => rankInfo().qualified >= 6, p: g => [rankInfo().qualified, 6] },
  { id: 'mo9',     i: '🏆', n: 'Три чверті',       d: '9 зарахованих місяців',                   c: g => rankInfo().qualified >= 9, p: g => [rankInfo().qualified, 9] },
  { id: 'perfm',   i: '💯', n: 'Бездоганний місяць', d: 'місяць закритий на 100%',               c: g => rankInfo().mScores.some(s => s >= 99.5) },
  { id: 'soldier', i: '🎖️', n: 'Перше звання',     d: 'отримати звання Солдат',                  c: g => rankInfo().idx >= 1 },
  { id: 'serg',    i: '🎗️', n: 'Сержант',          d: 'досягти звання Сержант',                  c: g => rankInfo().idx >= 4 },
  { id: 'officer', i: '⭐', n: 'Офіцер',           d: 'звання Молодший лейтенант',               c: g => rankInfo().idx >= 11 },
  { id: 'captain', i: '🌟', n: 'Капітан',          d: 'звання Капітан',                          c: g => rankInfo().idx >= 14 },
  { id: 'general', i: '👑', n: 'Генерал року',     d: 'досягти звання Генерал',                  c: g => rankInfo().idx >= 21 },
  { id: 'starshina', i: '⚔️', n: 'Генеральна старшина', d: 'вийти у козацьку старшину',         c: g => rankInfo().idx >= 22 },
  { id: 'obozny',  i: '🛡️', n: 'Обозний',          d: 'звання Обозний',                          c: g => rankInfo().idx >= 27 },
  { id: 'hetman',  i: '🏰', n: 'Гетьман України',  d: 'вершина — звання Гетьман',                c: g => rankInfo().idx >= 28 },
  { id: 'king',    i: '👑', n: 'Король',           d: 'звання Король',                             c: g => rankInfo().idx >= 29 },
  { id: 'tsar',    i: '🔱', n: 'Царь',             d: 'звання Царь',                               c: g => rankInfo().idx >= 30 },
  { id: 'emperor', i: '🦅', n: 'Імператор',        d: 'звання Імператор',                          c: g => rankInfo().idx >= 31 },
  { id: 'world',   i: '🌍', n: 'Володар Світу',    d: 'звання Володар Світу',                      c: g => rankInfo().idx >= 39 },
  { id: 'galaxy',  i: '🌌', n: 'Генералісимус',    d: 'Генералісимус Галактики',                   c: g => rankInfo().idx >= 44 },
  { id: 'eternal', i: '🔥', n: 'Вічний Страж',     d: 'звання Вічний Страж',                       c: g => rankInfo().idx >= 54 },
  { id: 'light',   i: '✨', n: 'Нескорене Світло', d: 'абсолютна вершина драбини',                 c: g => rankInfo().idx >= 56 },
  // кумедні
  { id: 'gamer1k',  i: '⏱️', n: 'Живе тут',           d: '1000 хв проведено в програмі',            c: g => (S.appTime || 0) >= 60000,  p: g => [Math.round((S.appTime || 0) / 60), 1000] },
  { id: 'gamer5k',  i: '🏠', n: 'Друга домівка',      d: '5000 хв проведено в програмі',            c: g => (S.appTime || 0) >= 300000, p: g => [Math.round((S.appTime || 0) / 60), 5000] },
  // антидосягнення (штрафи, сумарно не більше −0.3%)
  { id: 'low3',     i: '🌑', n: 'Темний період',      d: '3 дні з результатом нижче 20%',           c: g => (g.lowDays || 0) >= 3,  p: g => [g.lowDays || 0, 3] },
  { id: 'fail50',   i: '🕳️', n: 'Півсотні провалів',  d: '50 завдань не виконано',                  c: g => g.totalFails >= 50,  p: g => [g.totalFails, 50] },
  { id: 'fail200',  i: '💀', n: 'Кладовище планів',   d: '200 завдань не виконано',                 c: g => g.totalFails >= 200, p: g => [g.totalFails, 200] },
  { id: 'fail500',  i: '🙈', n: 'Борг перед собою',   d: '500 завдань не виконано',                 c: g => g.totalFails >= 500, p: g => [g.totalFails, 500] },
  // ще 10 нових
  { id: 'early10',  i: '🌄', n: 'Світанковий',        d: '10 завдань виконано до 8:00',              c: g => (g.earlyDone || 0) >= 10, p: g => [g.earlyDone || 0, 10] },
  { id: 'late10',   i: '🦉', n: 'Нічний вартовий',    d: '10 завдань виконано після 23:00',          c: g => (g.lateDone || 0) >= 10,  p: g => [g.lateDone || 0, 10] },
  { id: 'note50',   i: '✍️', n: 'Літописець',         d: '50 приміток до завдань',                   c: g => (g.noteCount || 0) >= 50, p: g => [g.noteCount || 0, 50] },
  { id: 'day150',   i: '🚀', n: 'Понад норму',        d: 'день 150%+ · щонайменше 15 виконаних і тиждень у грі', c: g => (g.maxDayPct || 0) >= 150 && (g.totalDone || 0) >= 15 && (g.daysDone || 0) >= 5 && achDays().length >= 7 },
  { id: 'tasks1k',  i: '🏵️', n: 'Тисячник',           d: '1000 виконаних завдань',                   c: g => g.totalDone >= 1000, p: g => [g.totalDone, 1000] },
  { id: 'train50',  i: '🤖', n: 'Машина',             d: '50 тренувань',                             c: g => g.byName(/^тренування/i, 'days') >= 50, p: g => [g.byName(/^тренування/i, 'days'), 50] },
  { id: 'bib100',   i: '📜', n: 'Богослов',           d: '100 глав Біблії',                          c: g => (g.units['глав'] || 0) >= 100, p: g => [g.units['глав'] || 0, 100] },
  { id: 'read1k',   i: '🧩', n: 'Енциклопедист',      d: '1000 сторінок книг',                       c: g => (g.units['стор.'] || 0) >= 1000, p: g => [g.units['стор.'] || 0, 1000] },
  { id: 'km500',    i: '🚶', n: 'Мандрівник',         d: '500 км пройдено/проїдено',                 c: g => (g.units['км'] || 0) >= 500, p: g => [g.units['км'] || 0, 500] },
  { id: 'st60',     i: '⛓️', n: 'Залізний марш',      d: 'серія 60 днів поспіль',                    c: g => g.maxStreak >= 60, p: g => [g.maxStreak, 60] },
  { id: 'onboard',  i: '🎓', n: 'Випускник',          d: 'пройшов вступний тур програми',            c: g => !!G().onboard, p: g => [G().onboard ? 1 : 0, 1] },  { id: 'tmr10',    i: '⏱️', n: 'Під таймером',      d: 'запустив таймер під задачу 10 разів',      c: g => (G().stat?.tmr || 0) >= 10, p: g => [G().stat?.tmr || 0, 10] },
  { id: 'tmr100',   i: '⌛', n: 'Хронометрист',      d: 'запустив таймер 100 разів',                c: g => (G().stat?.tmr || 0) >= 100, p: g => [G().stat?.tmr || 0, 100] },
  { id: 'btnall',   i: '🖱️', n: 'Клік-майстер',      d: 'натиснув 20 різних кнопок і дій',          c: g => Object.keys(G().stat?.seen || {}).length >= 20, p: g => [Object.keys(G().stat?.seen || {}).length, 20] },
  { id: 'taball',   i: '🗺️', n: 'Оглядальник',       d: 'побував у всіх розділах програми',          c: g => Object.keys(G().stat?.tabs || {}).length >= 7, p: g => [Object.keys(G().stat?.tabs || {}).length, 7] },  // камбеки, чисті серії, квести
  { id: 'qa30',    i: '⚡', n: 'Блискавичний',      d: '30 швидких справ додано з головної',            c: g => (G().stat?.qa || 0) >= 30, p: g => [G().stat?.qa || 0, 30] },
  { id: 'pz7',     i: '🏖️', n: 'Вмій відпочити',   d: '7 днів паузи без штрафу серії',                c: g => Object.keys(G().paused || {}).length >= 7, p: g => [Object.keys(G().paused || {}).length, 7] },
  { id: 'shield1', i: '🛡️', n: 'Щитоносець',       d: 'щит серії врятував день від провалу',           c: g => Object.keys(G().frozen || {}).length >= 1, p: g => [Object.keys(G().frozen || {}).length, 1] },
  { id: 'shield5', i: '🏰', n: 'Фортеця',          d: '5 днів врятовано щитами серії',                 c: g => Object.keys(G().frozen || {}).length >= 5, p: g => [Object.keys(G().frozen || {}).length, 5] },
  { id: 'drfull',  i: '💰', n: 'Повне фінансування', d: 'накопичити повну суму мрії',                  c: g => (S.dreams || []).some(d => d.price && (d.saved || 0) >= d.price), p: g => [(S.dreams || []).filter(d => d.price && (d.saved || 0) >= d.price).length, 1] },
  { id: 'quote1',  i: '💬', n: 'Своя мудрість',    d: 'додати власну цитату',                          c: g => ((G().q || {}).add || []).length >= 1, p: g => [((G().q || {}).add || []).length, 1] },
  { id: 'comeback', i: '🐣', n: 'Фенікс',            d: 'після дня <20% — наступний день ≥80%',      c: g => achComeback() >= 1 },
  { id: 'nofail7',  i: '🧤', n: 'Чистий тиждень',    d: '7 днів поспіль без жодного провалу',        c: g => achNoFailRun() >= 7,  p: g => [achNoFailRun(), 7] },
  { id: 'perfrun7', i: '💎', n: 'Нуль похибок',      d: '7 ідеальних днів поспіль',                  c: g => achPerfRun(g) >= 7,  p: g => [achPerfRun(g), 7] },
  { id: 'steelwk',  i: '🧱', n: 'Сталевий тиждень',  d: 'тиждень Пн–Нд: 5+ днів і всі ≥80%',         c: g => achSteelWeek() },
  { id: 'sun8',     i: '☀️', n: 'Недільний воїн',    d: '8 неділь із результатом ≥80%',               c: g => achSundays() >= 8,  p: g => [achSundays(), 8] },
  { id: 'quest10',  i: '🗡️', n: 'Мисливець за квестами', d: '10 виконаних квестів',                  c: g => achQuestDone() >= 10, p: g => [achQuestDone(), 10] },
  // обсяги
  { id: 'xp5k',     i: '⚡', n: 'Грозовий',          d: '5000 XP сумарно',                           c: g => g.totalXP >= 5000,  p: g => [g.totalXP, 5000] },
  { id: 'xp20k',    i: '🌩️', n: 'Буревій',          d: '20000 XP сумарно',                          c: g => g.totalXP >= 20000, p: g => [g.totalXP, 20000] },
  { id: 'days50',   i: '📆', n: 'Півсотня днів',     d: '50 днів з активністю',                      c: g => g.daysDone >= 50,   p: g => [g.daysDone, 50] },
  { id: 'days200',  i: '🗓️', n: 'Життя в грі',       d: '200 днів з активністю',                     c: g => g.daysDone >= 200,  p: g => [g.daysDone, 200] },
  { id: 'temp50',   i: '🧹', n: 'Розчистник',        d: '50 виконаних тимчасових справ',             c: g => (S.temp || []).filter(t => t.done).length >= 50,  p: g => [(S.temp || []).filter(t => t.done).length, 50] },
  { id: 'rate9',    i: '💍', n: 'Максималіст',       d: '100 оцінок «9+» за виконання',              c: g => achRate9() >= 100,  p: g => [achRate9(), 100] },
  // фінанси й мрії
  { id: 'treas1k',  i: '💰', n: 'Сейф',              d: '1000 грн у скарбниці',                      c: g => g.treasury >= 1000, p: g => [Math.round(g.treasury), 1000] },
  { id: 'fund1k',   i: '🏗️', n: 'Будівничий мрій',  d: 'внесено 1000 грн у мрії',                   c: g => (G().fund || 0) >= 1000, p: g => [Math.round(G().fund || 0), 1000] },
  { id: 'dream3',   i: '🌠', n: 'Колекціонер мрій',  d: '3 здійснені мрії',                          c: g => g.dreamDone >= 3,   p: g => [g.dreamDone, 3] },
  { id: 'dream5',   i: '🗺️', n: 'Мрійник',          d: '5 активних мрій у списку',                  c: g => (S.dreams || []).filter(d => !d.done).length >= 5, p: g => [(S.dreams || []).filter(d => !d.done).length, 5] },
  // звички й глибина
  { id: 'notes20',  i: '📓', n: 'Денникар',          d: '20 записів у блокноті',                     c: g => (S.notes || []).length >= 20, p: g => [(S.notes || []).length, 20] },
  { id: 'focus10h', i: '🎯', n: 'Лазер',             d: '600 хвилин фокус-таймера',                  c: g => achFocusMin() >= 600, p: g => [achFocusMin(), 600] },
  { id: 'catl5',    i: '🎓', n: 'Професор',          d: 'будь-яка категорія досягла 5 рівня',        c: g => Object.keys(CATS).some(k => catLevel(k).lvl >= 5) },
  { id: 'allcats',  i: '🧭', n: 'Універсал',         d: 'виконано завдання в кожній категорії',      c: g => Object.keys(CATS).every(k => (g.catXp[k] || 0) > 0) },
  { id: 'early50',  i: '🐓', n: 'Жайворонок',        d: '50 виконань до 8:00',                       c: g => (g.earlyDone || 0) >= 50, p: g => [g.earlyDone || 0, 50] },
  { id: 'late50',   i: '🌃', n: 'Північник',         d: '50 виконань після 23:00',                   c: g => (g.lateDone || 0) >= 50,  p: g => [g.lateDone || 0, 50] },
];

const ACH_GROUP = {
  first:'base', day80:'base', perf1:'base', perf7:'base', day150:'base', comeback:'base', temp50:'base',
  bib1:'spirit', bib50:'spirit', bib100:'spirit', bib365:'spirit', serm4:'spirit',
  pull300:'body', pull1k:'body', train10:'body', train50:'body', water50:'body', km500:'body',
  wake7:'will', cof7:'will', insta14:'will', focus10h:'will',
  word500:'mind', word2k:'mind', book300:'mind', pdr:'mind', read1k:'mind', notes20:'mind',
  fuel500:'fin', fuel3k:'fin', fund1:'fin', dreamok:'fin', treas1k:'fin', fund1k:'fin', dream3:'fin', dream5:'fin', drfull:'fin',
  gamer1k:'fun', gamer5k:'fun', early10:'fun', late10:'fun', early50:'fun', late50:'fun', note50:'fun',
  low3:'neg', fail50:'neg', fail200:'neg', fail500:'neg',
  st7:'meta', st14:'meta', st30:'meta', st60:'meta', st100:'meta',
  nofail7:'meta', perfrun7:'meta', steelwk:'meta', sun8:'meta',
  mo1:'meta', mo3:'meta', mo6:'meta', mo9:'meta', perfm:'meta',
  soldier:'meta', serg:'meta', officer:'meta', captain:'meta', general:'meta', starshina:'meta', obozny:'meta', hetman:'meta',
  king:'meta', tsar:'meta', emperor:'meta', world:'meta', galaxy:'meta', eternal:'meta', light:'meta',
  tasks50:'prog', tasks100:'prog', tasks500:'prog', tasks1k:'prog', days50:'prog', days200:'prog', xp5k:'prog', xp20k:'prog',
  rate9:'prog', quest10:'prog', catl5:'prog', allcats:'prog', onboard:'prog', tmr10:'prog', tmr100:'prog',
  btnall:'prog', taball:'prog', qa30:'prog', pz7:'prog', shield1:'prog', shield5:'prog', quote1:'prog'
};
const ACH_GN = { base:'Загальні', spirit:'Дух', body:'Тіло', will:'Воля',
                 mind:'Розум', fin:'Фінанси', meta:'Серії та рівні', prog:'Прогрес', fun:'Кумедні', neg:'Анти­досягнення' };

/* звання минулого року → «Нагороди» */
function checkYearAwards() {
  try {
    const g_ = G(); g_.awards = g_.awards || [];
    const cy = new Date().getFullYear();
    const years = new Set();
    for (const ds in S.log) { const y = +ds.slice(0, 4); if (y < cy) years.add(y); }
    for (const y of years) {
      if (g_.awards.find(a => a.year === y)) continue;
      const r = rankInfo(y, 12);
      const xp = Object.entries(computeGame(`${y}-12-31`).xpDays).reduce((a, [, v]) => a + v, 0);
      if (xp > 0) g_.awards.push({ year: y, rank: rankOf(r.idx), xp, months: r.q });
    }
    g_.awards.sort((a, b) => a.year - b.year);
  } catch (e) {}
}

/* бонуси досягнень до % місяця — 0.1–3% пожитєво */
const ACH_BONUS = { light: 3, eternal: 3, galaxy: 3, world: 3, emperor: 3, tsar: 3, king: 3, hetman: 3, obozny: 3, starshina: 3, general: 3, mo9: 2, captain: 1.5, officer: 1, perfm: 1, mo6: 1,
  mo3: 0.7, serg: 0.5, mo1: 0.5, soldier: 0.3, st30: 0.8, st14: 0.5, st7: 0.3,
  tasks500: 0.8, tasks100: 0.4, tasks50: 0.2, perf1: 0.2 };
ACH_BONUS.gamer1k = 0.1; ACH_BONUS.gamer5k = 0.2;
ACH_BONUS.early10 = 0.2; ACH_BONUS.late10 = 0.1; ACH_BONUS.note50 = 0.2; ACH_BONUS.day150 = 0.5;
ACH_BONUS.tasks1k = 1; ACH_BONUS.st60 = 1; ACH_BONUS.train50 = 0.5; ACH_BONUS.bib100 = 0.5;
ACH_BONUS.read1k = 0.5; ACH_BONUS.km500 = 0.4;
ACH_BONUS.low3 = -0.1; ACH_BONUS.fail50 = -0.1; ACH_BONUS.fail200 = -0.2; ACH_BONUS.fail500 = -0.3;
ACH_BONUS.onboard = 0.1; ACH_BONUS.qa30 = 0.2; ACH_BONUS.pz7 = 0.2; ACH_BONUS.shield1 = 0.3; ACH_BONUS.shield5 = 0.5;
ACH_BONUS.tmr10 = 0.1; ACH_BONUS.tmr100 = 0.2; ACH_BONUS.btnall = 0.2; ACH_BONUS.taball = 0.2;
ACH_BONUS.drfull = 0.4; ACH_BONUS.quote1 = 0.1;
ACH_BONUS.comeback = 0.3; ACH_BONUS.nofail7 = 0.4; ACH_BONUS.perfrun7 = 0.8; ACH_BONUS.steelwk = 0.5;
ACH_BONUS.sun8 = 0.4; ACH_BONUS.quest10 = 0.4; ACH_BONUS.xp5k = 0.5; ACH_BONUS.xp20k = 1;
ACH_BONUS.days50 = 0.4; ACH_BONUS.days200 = 0.8; ACH_BONUS.temp50 = 0.3; ACH_BONUS.rate9 = 0.4;
ACH_BONUS.treas1k = 0.4; ACH_BONUS.fund1k = 0.5; ACH_BONUS.dream3 = 0.5; ACH_BONUS.dream5 = 0.2;
ACH_BONUS.notes20 = 0.2; ACH_BONUS.focus10h = 0.4; ACH_BONUS.catl5 = 0.5; ACH_BONUS.allcats = 0.4;
ACH_BONUS.early50 = 0.3; ACH_BONUS.late50 = 0.3;
/* бонуси досягнень: позитивні додаються, негативні віднімаються, але кап штрафу −0.3%.
   Повтори: ×N на бейджі = floor(прогрес/ціль); кожні 10 повторів → +1 базовий бонус
   (×10 → бонус×2, ×20 → ×3, ×50 → ×6) */
const achLvl = (a, g) => {
  const prog = a.p ? a.p(g) : null;
  return prog ? Math.max(1, Math.floor(prog[0] / prog[1])) : 1;
};
const achMult = lvl => 1 + Math.floor(lvl / 10);
/* бонуси ростуть необмежено з роками (за ~3 роки ≈ +84% → місяці на автопілоті).
   Масштаб ÷~7: досягнення лишаються відчутними по одному, сума не ламає економіку.
   Мінімум +0.05% за позитивне — досягнення ніколи не «нульове» на відчуття. */
const ACH_SCALE = 0.15;
const achEff = (a, g) => {
  const v = Math.round((ACH_BONUS[a.id] ?? 0.1) * achMult(achLvl(a, g)) * ACH_SCALE * 100) / 100;
  return v > 0 ? Math.max(0.05, v) : v;
};
let _abG = null, _abVal = null, _abBusy = false;
const achBonus = (g, untilTs) => {
  if (_abBusy) return untilTs ? 0 : (_abVal ?? 0);   // рекурсія: p(g) → rankInfo → monthScore → achBonus
  g = g || (_abG = _abG || computeGame());
  if (!untilTs && g === _abG && _abVal != null) return _abVal + pbonusSum();
  _abBusy = true;
  try {
    let pos = 0, neg = 0;
    for (const a of ACHS) {
      const ts = G().ach[a.id];
      if (!ts || (untilTs && ts > untilTs)) continue;   // досягнення діє лише з місяця заробітку
      let v;
      try { v = achEff(a, g); } catch { v = ACH_BONUS[a.id] ?? 0.1; }
      if (v < 0) neg += v; else pos += v;
    }
    const r = Math.round((pos + Math.max(neg, -0.3)) * 100) / 100;
    if (!untilTs && g === _abG) _abVal = r;
    return Math.round((r + pbonusSum(untilTs)) * 100) / 100;   // персональні бонуси — поза кешем досягнень
  } finally { _abBusy = false; }
};

/* ---------------- персональні бонуси: погашення одноразових кодів ----------------
   Кожен активований бонус отримує порядковий номер №0001, №0002… — іменна відзнака.
   Зберігаються у g.pbonus; додаються до achBonus з дати активації (не заднім числом). */
const BONUS_CODES = {
  'TD-X7K4-P9M2': { i: '🧪', n: 'Першопрохідець', p: 3 },
  'TD-W3Q8-R6N5': { i: '💚', n: 'Відданий користувач навіть після помилок програми', p: 1.5 },
};
function redeemBonusCode(raw) {
  const code = (raw || '').trim().toUpperCase();
  const def = BONUS_CODES[code];
  const g_ = G();
  g_.pbonus = g_.pbonus || [];
  if (!def) return { ok: false, err: 'Такого коду немає — перевір написання' };
  if (g_.pbonus.some(b => b.code === code)) return { ok: false, err: 'Цей код уже активовано — бонус працює' };
  g_.pbonus.push({ code, i: def.i, n: def.n, p: def.p, ts: Date.now(),
                   num: String(g_.pbonus.length + 1).padStart(4, '0') });
  return { ok: true, b: g_.pbonus[g_.pbonus.length - 1] };
}
const pbonusSum = untilTs => (G().pbonus || [])
  .filter(b => !untilTs || b.ts <= untilTs)
  .reduce((a, b) => a + b.p, 0);

/* ---------------- звуки ---------------- */
let gActx = null;
function tone(f, dur = .12, when = 0, type = 'sine', vol = .22) {
  if (typeof sndOn !== 'undefined' && !sndOn) return;
  try {
    gActx = gActx || new (window.AudioContext || window.webkitAudioContext)();
    gActx.resume();
    const o = gActx.createOscillator(), gn = gActx.createGain();
    o.type = type; o.frequency.value = f;
    o.connect(gn); gn.connect(gActx.destination);
    const t0 = gActx.currentTime + when;
    gn.gain.setValueAtTime(.0001, t0);
    gn.gain.exponentialRampToValueAtTime(vol, t0 + .02);
    gn.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.start(t0); o.stop(t0 + dur + .05);
  } catch (e) {}
}
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .16, i * .09, 'triangle'));
const lvlSnd   = () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .2, i * .1, 'triangle', .25));
const failSnd  = () => tone(196, .3, 0, 'sawtooth', .14);
const tickSnd  = () => tone(520, .06, 0, 'sine', .12);
const hitSnd   = () => tone(320, .08, 0, 'square', .15);

/* ---------------- ефекти ---------------- */
function confetti(n = 16) {
  const box = document.createElement('div');
  box.className = 'g-conf';
  document.body.appendChild(box);
  const cols = ['#d5f24e', '#8fbf6f', '#5b9bd5', '#d9a441', '#c96a5b', '#9a7fd0'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = (8 + Math.random() * 84) + 'vw';
    p.style.background = cols[i % cols.length];
    p.style.animationDelay = (Math.random() * .35) + 's';
    p.style.animationDuration = (0.9 + Math.random() * .8) + 's';
    box.appendChild(p);
  }
  setTimeout(() => box.remove(), 2400);
}

function gToast(icon, title, sub, sticky) {
  let box = document.getElementById('gToasts');
  if (!box) {
    box = document.createElement('div'); box.id = 'gToasts';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = 'gtoast' + (sticky ? ' sticky' : '');
  el.innerHTML = `<span class="gtoast-i">${esc(icon)}</span><div><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div><button class="gtoast-x" aria-label="закрити">✕</button>`;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();   // стопка не росте безмежно
  if (!sticky) setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3800);
  el.addEventListener('click', () => el.remove());
  return el;
}

function showLevelUp(lvl) {
  lvlSnd(); confetti(34);
  let bd = document.getElementById('gLvlBackdrop');
  if (!bd) {
    bd = document.createElement('div'); bd.id = 'gLvlBackdrop'; bd.className = 'g-lvl-bd';
    document.body.appendChild(bd);
  }
  bd.innerHTML = `<div class="g-lvl"><div class="g-lvl-rays"></div>
    <div class="g-lvl-in">
      <div class="g-lvl-up">Нове звання</div>
      <div class="g-lvl-n">${rankOf(lvl)}</div>
      <div class="g-lvl-r">${GROUP_N[RANK_G(lvl)]}</div>
      <button class="btn lime" data-action="g-level-close">Я молодець</button>
    </div></div>`;
  bd.hidden = false;
}
const hideLevelUp = () => { const b = document.getElementById('gLvlBackdrop'); if (b) b.hidden = true; };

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
}

/* ---------------- ранкова цитата дня — золотий екран поверх вікна тижня ---------------- */
function showQuoteDay() {
  const raw = quoteOfDay();
  if (!raw) return;
  let bd = document.getElementById('qdayBackdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.id = 'qdayBackdrop';
    bd.className = 'qday-bd';
    bd.hidden = true;
    document.body.appendChild(bd);
  }
  // автор відділяється останнім тире, але лише коли це справді автор: короткий підпис (≤60 симв.)
  // і сама цитата вже закінчилась лапкою — інакше тире всередині тексту різало цитату навпіл
  const mm = raw.match(/^(.+)\s+—\s+([^—]+)$/);
  const isAuth = mm && mm[2].length <= 60 && /[».!?…]$/.test(mm[1].trim());
  const text = isAuth ? mm[1] : raw, author = isAuth ? mm[2] : '';
  const mon = mondayOf(today()), end = addDays(mon, 6);
  bd.innerHTML = `<div class="qday-in">
    <div class="qday-cap">✦ цитата дня ✦</div>
    <div class="qday-text">${esc(text)}</div>
    ${author ? `<div class="qday-auth">${esc(author)}</div>` : ''}
    <div class="qday-week-cap">Твій тиждень · ${mon.getDate()}.${pad(mon.getMonth() + 1)} – ${end.getDate()}.${pad(end.getMonth() + 1)}</div>
    <div class="qday-week">${weekCalHtml(mon)}</div>
    <button class="qday-btn" data-action="qday-close">Йти в день</button>
  </div>`;
  bd.hidden = false;
}

/* приблизна реальна дата досягнення: бінарний пошук першого дня, коли умова вже виконувалась.
   Потрібно лише при ретроактивному розблокуванні (імпорт/оновлення) — «сьогодні» тоді бреше. */
function achRealDate(a) {
  try {
    const days = Object.keys(S.log).sort();
    if (days.length < 30) return Date.now();
    const asMs = ds => new Date(ds + 'T12:00:00').getTime();
    if (a.c(computeGame(days[0]))) return asMs(days[0]);       // було правдою ще на старті логу
    let lo = 1, hi = days.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (a.c(computeGame(days[mid]))) hi = mid; else lo = mid + 1; }
    return asMs(days[lo]);
  } catch (e) { return Date.now(); }
}

/* ---------------- гук після кожного save() ---------------- */
function onChange() {
  gameDefaults();
  bonusInit();
  checkYearAwards();
  const g_ = G(), g = computeGame();
  let changed = false;
  const ri = rankInfo().idx;
  // разове виправлення: «Перше звання» помилково видано без Солдата — забираємо,
  // але лише якщо користувач СПРАВДІ ніколи не мав звання (ні поточного, ні рекорду, ні нагород років)
  const rbAny = typeof g_.rankBest === 'number' ? g_.rankBest > 0 : Object.values(g_.rankBest || {}).some(v => v > 0);
  if (g_.ach.soldier && ri === 0 && !rbAny && !(g_.maxLevel > 0) && !(g_.awards || []).length) { delete g_.ach.soldier; changed = true; }
  // щити серії: дні, поглинуті щитом у поточній серії, — фіксуємо (для звань/досягнень/теплової мапи)
  for (const ds of (streakInfo().absorbed || [])) if (!g_.frozen[ds]) { g_.frozen[ds] = 1; changed = true; }
  // разове виправлення v335: «Чистий тиждень» міг видатись через пропущені дні — забираємо нечесне
  if (!g_.achFix2) {
    g_.achFix2 = 1; changed = true;
    if (g_.ach.nofail7 && achNoFailRun() < 7) delete g_.ach.nofail7;
  }
  // «могильна плита»: досягнення, яке колись видано, ніколи не сповіщає повторно
  g_.achEver = g_.achEver || {};
  for (const k in g_.ach) g_.achEver[k] = 1;
  g_.achNew = g_.achNew || {};                    // розблоковані, але ще не переглянуті — бейдж у розділі
  const newAch = [];
  // звання-досягнення не відкликаються — військове звання, раз зароблене, лишається в історії
  const RANK_ACH = { soldier:1, serg:1, officer:1, captain:1, general:1, starshina:1, obozny:1, hetman:1, king:1, tsar:1, emperor:1, world:1, galaxy:1, eternal:1, light:1 };
  for (const a of ACHS) {
    if (!g_.ach[a.id] && a.c(g)) {
      g_.ach[a.id] = achRealDate(a); changed = true;
      if (!g_.achEver[a.id]) { g_.achEver[a.id] = 1; g_.achNew[a.id] = 1; newAch.push(a); }
    }
    else if (g_.ach[a.id] && !RANK_ACH[a.id] && !a.c(g)) {
      // античит: умова більше не виконується (напр. скасовано виконання) — бонус відкликається
      delete g_.ach[a.id]; changed = true;
    }
  }
  // ≤3 нових — окремі тости; більше — одне підсумкове (розділ позначить непереглянуті)
  if (newAch.length > 3) {
    gToast('🏅', `+${newAch.length} нових досягнень!`, 'відкрий «Героя» — нові позначені міткою');
    fanfare(); confetti(14);
  } else for (const a of newAch) { gToast('🏅', 'Досягнення: ' + a.n, a.d); fanfare(); confetti(14); }
  if (newAch.length && typeof render === 'function') render();   // бейджі/крапка — одразу, не чекаючи наступного рендера
  // мінімальне звання, доведене заробленими званнями-досягненнями
  const RANK_ACH_MIN = { soldier: 1, serg: 4, officer: 11, captain: 14, general: 21, obozny: 27, hetman: 28, king: 29, tsar: 30, emperor: 31, world: 39, eternal: 54 };
  let rankFloor = -1;
  for (const k in RANK_ACH_MIN) if (g_.ach[k]) rankFloor = Math.max(rankFloor, RANK_ACH_MIN[k]);
  const lastL = Math.max(g_.lastLevel, rankFloor, g_.maxLevel == null ? -1 : g_.maxLevel);
  if (lastL === -1) { g_.lastLevel = ri; changed = true; }
  else if (ri > lastL) {
    g_.lastLevel = ri; g_.maxLevel = ri; changed = true;
    showLevelUp(ri);
  }
  else if (g_.lastLevel < lastL) { g_.lastLevel = lastL; g_.maxLevel = lastL; changed = true; }
  if (changed) save();
}

/* ---------------- дії гравця ---------------- */
function fundDream(id) {
  const g_ = G(), g = computeGame();
  const d = (S.dreams || []).find(x => x.id === id);
  if (!d || g.treasury <= 0) return;
  d.saved = (d.saved || 0) + g.treasury;
  g_.fund += g.treasury;
  save(); fanfare(); confetti(18); render();
  gToast('💰', `+${fmtNum(g.treasury)} грн у мрію`, d.title);
}

/* ---------------- вигляд: стрічка героя (над «Сьогодні») ---------------- */
function stripTimerText() {
  const t = S.timer;
  if (!t) return '';
  const left = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : (t.left || 0);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(Math.floor(left % 60)).padStart(2, '0');
  const pre = t.mode === 'focus' ? '🍅 ' : t.mode === 'break' ? '☕ ' : '⏱ ';
  return t.running && left <= 0 ? '⏰ час!' : `${pre}${mm}:${ss}`;
}
function gameStrip() {
  const g = computeGame(), g_ = G();
  const _rk = rankInfo();
  const okPhoto = g_.photo && (/^(data:image|https?:)/.test(g_.photo) || (g_.photo.startsWith('attachments/') && hasPy()));
  const ava = okPhoto ? `<img class="gs-photo" src="${g_.photo}" onerror="this.onerror=null;this.outerHTML='<span class=&quot;gs-ava&quot;>${g_.avatar}</span>'">` : `<span class="gs-ava">${g_.avatar}</span>`;
  return `<div class="gstrip" data-action="tab" data-tab="hero" title="Профіль героя">
    ${ava}
    <span class="gs-lvl" title="Звання року">${rankOf(_rk.idx)}</span>
    <div class="gs-xp" title="${_rk.cur}% місяця${_rk.ladderNeed ? ` · до «${rankOf(_rk.ladderNext)}» ${_rk.ladderNeed}%` : ''}"><i style="width:${_rk.ladderNeed ? Math.min(100, _rk.cur / _rk.ladderNeed * 100) : 100}%"></i></div>
    <span class="gs-hp" title="Форма — середня продуктивність за 3 дні">Форма ${g.hp}</span>
    <span class="gs-timer" id="gsTimer" data-action="timer-open" title="Таймер — відкрити віджет">${stripTimerText()}</span>
  </div>`;
}
/* Фото і фон не залежать від балів, таймера чи вибраної вкладки. */
function refreshGStrip() {
  const host = document.getElementById('gsHost');
  if (!host) return;
  host.classList.toggle('off', S.ui.tab !== 'today');   // collapse, не display:none — шар і фон лишаються в пам'яті
  const strip = host.firstElementChild;
  const avatar = G().photo || G().avatar;
  if (strip && strip._avatar === avatar && strip._profile === ACC.current) {
    const g = computeGame(), _rk = rankInfo();
    const hp = host.querySelector('.gs-hp');
    if (hp && hp.textContent !== `Форма ${g.hp}`) hp.textContent = `Форма ${g.hp}`;
    const xp = host.querySelector('.gs-xp');
    if (xp) {
      xp.title = `${_rk.cur}% місяця${_rk.ladderNeed ? ` · до «${rankOf(_rk.ladderNext)}» ${_rk.ladderNeed}%` : ''}`;
      const i = xp.querySelector('i');
      if (i) i.style.width = `${_rk.ladderNeed ? Math.min(100, _rk.cur / _rk.ladderNeed * 100) : 100}%`;
    }
    const lv = host.querySelector('.gs-lvl');
    if (lv && lv.textContent !== rankOf(_rk.idx)) lv.textContent = rankOf(_rk.idx);
    const timer = host.querySelector('.gs-timer');
    const text = stripTimerText();
    if (timer.textContent !== text) timer.textContent = text;
    return;
  }
  host.innerHTML = gameStrip();
  host.firstElementChild._avatar = G().photo || G().avatar;
  host.firstElementChild._profile = ACC.current;
}

/* ---------------- вигляд: вкладка «Герой» ---------------- */
/* спільне для спарклайнів: колір/назва рівня форми, підпис дня, рядок чисел під графіком */
const FORM_COL = v => v >= 80 ? '#a9c83a' : v >= 55 ? '#d5b24e' : v >= 35 ? '#e8963c' : '#c05746';
const FORM_LBL = v => v >= 80 ? 'пік' : v >= 55 ? 'стабільна' : v >= 35 ? 'просідає' : 'відновлення';
const _WD = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const sparkDay = ds => { const d = new Date(ds + 'T12:00:00'); return `${_WD[d.getDay()]} ${+ds.slice(8)}.${ds.slice(5, 7)}`; };
const sparkXRow = pts => `<div class="g-spark-x">${pts.map((p, i) =>
  `<span${i === pts.length - 1 ? ' class="today"' : ''}>${i === pts.length - 1 ? 'сьог' : +p.ds.slice(8)}</span>`).join('')}</div>`;

/* спарклайн: продуктивність дня % за 14 днів — колір за рівнем, пунктир = ціль 80% */
function xpSpark(g) {
  const pts = [];
  for (let i = 13; i >= 0; i--) {
    const ds = fmtD(addDays(today(), -i));
    const sc = score(ds);
    pts.push({ ds, v: sc.n > 0 ? Math.min(100, sc.pct) : null });
  }
  return `<div class="g-spark">${pts.map(p =>
    `<i style="height:${Math.max(4, Math.round(p.v ?? 0))}%;${p.v == null ? 'opacity:.3' : `background:${FORM_COL(p.v)}`}" title="${sparkDay(p.ds)} — ${p.v == null ? 'без завдань' : p.v + '% · ' + FORM_LBL(p.v)}"></i>`
  ).join('')}<em class="g-spark-line" style="bottom:80%" title="ціль: ≥80%"></em></div>${sparkXRow(pts)}`;
}

/* радар категорій: сітка + полігон ∝ XP по категоріях задач, центр = % місяця */
const CAT_DOT = { morning:'#5b9bd5', faith:'#7fae5e', food:'#e8963c', work:'#8a927f', sport:'#3f8ecb',
                  discipline:'#b0865b', rest:'#9a7fd0', summary:'#d873b8', other:'#a0aa94' };
const _flGeom = n => {
  const CX = 210, CY = 160, R = 96;
  return { CX, CY, R,
           pt: (i, r) => { const rad = i * 2 * Math.PI / n - Math.PI / 2;
                           return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)]; } };
};
/* один кадр радара: дані + підписи + центр (dateStr — лише під час анімації) */
function _flFrameHTML(keys, pcts, centerPct, dateStr) {
  const n = keys.length, { CX, CY, R, pt } = _flGeom(n);
  const disp = pcts.map(p => Math.round(p));
  const avgPct = pcts.reduce((s, p) => s + p, 0) / n;
  const ringPts = f => keys.map((_, i) => pt(i, R * f).map(v => v.toFixed(1)).join(' ')).join(' ');
  const avgRing = `<polygon points="${ringPts(Math.max(.08, avgPct / 100))}" fill="none" stroke="#8a927f" stroke-width="1.2" stroke-dasharray="3 4"/>
    <text x="${CX + 3}" y="${CY - R * Math.max(.08, avgPct / 100) + 11}" font-size="9" fill="#8a927f">сер.</text>`;
  const dataPts = keys.map((k, i) => pt(i, Math.max(7, R * pcts[i] / 100)));
  const poly = `<polygon points="${dataPts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' ')}" fill="#d5f24e" fill-opacity=".5" stroke="#20271f" stroke-width="1.8" stroke-linejoin="round"/>`;
  const dots = dataPts.map((p, i) =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.2" fill="${CAT_DOT[keys[i]] || '#a0aa94'}" stroke="#fff" stroke-width="1.2">
       <title>${CATS[keys[i]]?.n || keys[i]}: ${disp[i]}% · ${disp[i] >= avgPct ? 'сильна сторона' : 'відстає'}</title></circle>`).join('');
  const labels = keys.map((k, i) => {
    const [x, y] = pt(i, R + 30);
    const anch = Math.abs(x - CX) < 16 ? 'middle' : x > CX ? 'start' : 'end';
    const strong = disp[i] >= avgPct;
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anch}" class="fl-name">${CATS[k]?.n || k}<tspan x="${x.toFixed(1)}" dy="13" font-weight="800" fill="${strong ? '#5d8a1e' : '#c05746'}">${disp[i]}%</tspan><tspan x="${x.toFixed(1)}" dy="11" font-size="8.5" fill="#8a927f">${strong ? '▲ сильна' : '▼ відстає'}</tspan></text>`;
  }).join('');
  const center = `<text x="${CX}" y="${CY + 6}" text-anchor="middle" class="fl-lvl">${centerPct}%</text>
    ${dateStr ? `<text x="${CX}" y="${CY + 21}" text-anchor="middle" font-size="9.5" fill="#8a927f">${dateStr}</text>` : ''}`;
  return `${avgRing}${poly}${dots}${center}${labels}`;
}
let _flKeys = [], _flTimer = null, _flState = null;
function attrFlower(g) {
  // ефективність категорії: зароблено / максимум за всі заплановані дні (якість, не об'єм)
  const keys = Object.keys(CATS).filter(k => g.catPot[k] || S.tasks.some(t => t.cat === k));
  if (!keys.length) return '';
  _flKeys = keys;
  const pcts = keys.map(k => g.catPot[k] ? Math.min(100, Math.round((g.catEarn[k] || 0) / g.catPot[k] * 100)) : 0);
  const n = keys.length, { CX, CY, R, pt } = _flGeom(n);
  const ringPts = f => keys.map((_, i) => pt(i, R * f).map(v => v.toFixed(1)).join(' ')).join(' ');
  const grid = [.25, .5, .75, 1].map(f =>
    `<polygon points="${ringPts(f)}" fill="none" stroke="#e4e8dc" stroke-width="1"/>`).join('');
  const axes = keys.map((k, i) => {
    const [x, y] = pt(i, R);
    return `<line x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e4e8dc" stroke-width="1"/>`;
  }).join('');
  const endDots = keys.map((k, i) => {
    const [x, y] = pt(i, R + 5);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="#c4cbb8"/>`;
  }).join('');
  return `<svg class="g-flower" viewBox="0 0 420 350" xmlns="http://www.w3.org/2000/svg">
    ${grid}${axes}${endDots}
    <g id="flAnim">${_flFrameHTML(keys, pcts, rankInfo().cur, null)}</g>
  </svg>`;
}
/* play/pause: анімація накопичення ефективності категорій по днях поточного місяця */
function flowerPlay(btn) {
  if (_flTimer) {                                   // пауза — кадр і позиція лишаються
    cancelAnimationFrame(_flTimer); _flTimer = null; if (btn) btn.textContent = '▶'; return;
  }
  const keys = _flKeys;
  if (!keys.length) return;
  if (_flState && (!_flState.frames || !isFinite(_flState.pos))) _flState = null;  // старий/битий стан
  if (!_flState || _flState.pos >= _flState.frames.length - 1) {   // кадри: cumulative по днях — останні 2 місяці
    const days = [], now = new Date();
    for (let d = new Date(now.getFullYear(), now.getMonth() - 1, 1); fmtD(d) <= fmtD(today()); d = addDays(d, 1)) {
      const sc = score(fmtD(d));
      if (sc.n > 0 && sc.pct >= 20) days.push(d);   // лише активні дні (≥20% дня)
    }
    if (days.length < 2) return;
    const cum = {}; keys.forEach(k => cum[k] = { e: 0, p: 0 });
    const frames = days.map(d => {
      const ds = fmtD(d);
      for (const k of keys) { const v = catDayVal(k, ds); if (v) { cum[k].e += v.earn; cum[k].p += v.pot; } }
      return { ds,
               pcts: keys.map(k => cum[k].p ? Math.min(100, cum[k].e / cum[k].p * 100) : 0),
               c: keys.reduce((s, k) => s + cum[k].e, 0), cp: keys.reduce((s, k) => s + cum[k].p, 0) };
    });
    _flState = { frames, pos: 0 };
  }
  if (btn) btn.textContent = '⏸';
  const STEP = 300;                                  // мс на один день — плавна інтерполяція між кадрами
  let last = performance.now();
  const tick = now => {
    try {
      const gEl = document.getElementById('flAnim');
      if (!gEl) { _flTimer = null; return; }           // вкладку змінено — стоп
      const st = _flState;
      if (!st || !st.frames || !st.frames.length) { _flTimer = null; if (btn) btn.textContent = '▶'; return; }
      if (!isFinite(st.pos)) st.pos = 0;
      st.pos = Math.min(st.pos + (now - last) / STEP, st.frames.length - 1);
      last = now;
      const i = Math.floor(st.pos), u = st.pos - i;
      const a = st.frames[i] || st.frames[st.frames.length - 1];
      const b = st.frames[Math.min(i + 1, st.frames.length - 1)] || a;
      const pcts = a.pcts.map((v, j) => v + (b.pcts[j] - v) * u);
      const cc = a.c + (b.c - a.c) * u, cp = a.cp + (b.cp - a.cp) * u;
      gEl.innerHTML = _flFrameHTML(keys, pcts,
        cp ? Math.round(cc / cp * 100) : 0,
        a.ds.slice(8) + '.' + a.ds.slice(5, 7));
      if (st.pos >= st.frames.length - 1) { _flTimer = null; if (btn) btn.textContent = '▶'; return; }
      _flTimer = requestAnimationFrame(tick);
    } catch (err) {
      _flTimer = null;
      uiAlert('Анімація: ' + (err && err.message));
    }
  };
  _flTimer = requestAnimationFrame(tick);
}

function vHero() {
  const g = computeGame(), g_ = G();
  const lvl = g.level, cur = g.totalXP - lvlBase(lvl), need = lvlSpan(lvl);
  const rk = rankInfo();
  const rc = rankColor(rk.idx);
  const eta = g.avgXP > 0 ? Math.ceil((need - cur) / g.avgXP) : null;

  // рекорди
  let bestDay = { pct: 0, ds: null }, bestXP = 0, bestXPds = null;
  for (const ds of g.doneDates) {
    const sc = score(ds);
    if (sc.n > 0 && sc.pct > bestDay.pct) bestDay = { pct: sc.pct, ds };
    if ((g.xpDays[ds] || 0) > bestXP) { bestXP = g.xpDays[ds]; bestXPds = ds; }
  }

  const photoOk = g_.photo && (/^(data:image|https?:)/.test(g_.photo) || (g_.photo.startsWith('attachments/') && hasPy()));
  const photoBlock = `<div class="g-photo" data-action="g-photo" title="натисни — змінити фото"
      style="box-shadow:0 0 0 3px ${rc}, 0 8px 20px rgba(0,0,0,.25)">
      ${photoOk ? `<span class="g-photo-clip"><img src="${g_.photo}" alt="" onerror="this.closest('.g-photo-clip').innerHTML='${g_.avatar}'"></span>` : `<span class="g-photo-ph">${g_.avatar}</span><span class="g-photo-hint">+ фото</span>`}
      <span class="g-photo-lvl" style="background:${rc}" title="номер звання">${rankInfo().idx}</span>
      ${photoOk ? `<span class="g-photo-del" data-action="g-photo-del" title="прибрати фото">✕</span>` : ''}
    </div>`;

  const kpi = (i, v, cap) => `<div class="card kpi"><div class="card-label">${i} ${cap.split('·')[0].trim()}</div>
    <div class="s-num" style="font-size:24px">${v}</div><div class="s-cap">${cap}</div></div>`;
  const records = `<div class="metric-cards g-recs" style="grid-column:1/-1;margin-bottom:0">
    ${kpi('🏆', bestDay.pct + '%', 'найкращий день' + (bestDay.ds ? ' · ' + bestDay.ds.split('-').reverse().join('.') : ''))}
    ${kpi('⚡', fmtNum(bestXP), 'макс. XP за день')}
    ${kpi('🔥', g.maxStreak, 'найдовша серія, дн.')}
    ${kpi('✅', fmtNum(g.totalDone), 'завдань виконано')}
    ${kpi('📊', g.avgPct + '%', 'середня за 14 днів')}
    ${kpi('⭐', g.perfectDates.length, 'ідеальних днів')}
    ${kpi('📅', g.daysDone, 'днів з активністю')}
  </div>`;

  /* вуаль «нема даних»: перший день або 14 днів без жодного запису */
  const hasAnyDays = (g.doneDates || []).length > 0;
  const emptyVeil = (ico, what) => `<div class="empty-static">
    <div class="ev-ico">${ico}</div><b>${hasAnyDays ? 'За 14 днів — тиша' : '🌱 Перший день!'}</b>
    <span>${what}</span></div>`;
  const sparkHasData = [...Array(14)].some((_, i) => score(fmtD(addDays(today(), -i))).n > 0);

  const spark = `<div class="card" style="position:relative">
    <div class="card-label">Продуктивність · % за день · 14 днів</div>
    ${sparkHasData ? xpSpark(g) + `<div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота стовпчика = % дня · середнє <b>${g.avgPct}%</b><br>
      <i style="background:#a9c83a"></i>≥80 зелений &nbsp;<i style="background:#d5b24e"></i>55+ жовтий &nbsp;<i style="background:#e8963c"></i>35+ оранжевий &nbsp;<i style="background:#c05746"></i>&lt;35 червоний &nbsp;<i></i>без завдань</div></details></div>`
      : emptyVeil('📈', 'Кожен стовпчик — % одного дня. Виконай сьогоднішні завдання — і тут зʼявиться перший результат.')}
  </div>`;

  /* форма за 14 днів: кожен день = середнє продуктивності за 3 дні до нього включно */
  const fpts = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(today(), -i), ds = fmtD(d);
    let s = 0, n = 0;
    for (let k = 0; k < 3; k++) {
      const sc = score(fmtD(addDays(d, -k)));
      if (sc.n > 0) { s += sc.pct; n++; }
    }
    fpts.push({ ds, v: n ? Math.round(s / n) : null });
  }
  // ризик вигорання: скільки днів поспіль продуктивність ≥75%
  let hot = 0;
  for (let i = 0; i < 14; i++) {
    const sc = score(fmtD(addDays(today(), -i)));
    if (sc.n > 0 && sc.pct >= 75) hot++; else break;
  }
  const formSpark = `<div class="card" style="position:relative">
    <div class="card-label">Форма · середнє за 3 дні · 14 днів <span class="form-score" style="float:right;color:${FORM_COL(g.hp)}">${g.hp} — ${formHint(g.hp).t}</span></div>
    ${fpts.some(p => p.v != null) ? `${hot >= 5 ? `<div class="g-hot">🔥 ${hot} днів поспіль ≥75% — ризик вигорання: заплануй легкий день</div>` : ''}
    <div class="g-spark">${fpts.map(p =>
      `<i style="height:${Math.max(4, p.v ?? 4)}%;${p.v == null ? 'opacity:.3' : `background:${FORM_COL(p.v)}`}" title="${sparkDay(p.ds)} — ${p.v == null ? 'без даних' : p.v + ' · ' + FORM_LBL(p.v)}"></i>`).join('')}<em class="g-spark-line" style="bottom:80%" title="ціль: ≥80"></em></div>
    ${sparkXRow(fpts)}
    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота = середній % за 3 дні<br>
      <i style="background:#a9c83a"></i>≥80 пік &nbsp;<i style="background:#d5b24e"></i>55+ стабільна &nbsp;<i style="background:#e8963c"></i>35+ просідає &nbsp;<i style="background:#c05746"></i>&lt;35 відновлення &nbsp;<i></i>без даних</div></details></div>`
      : emptyVeil('🫀', 'Середній % за 3 дні — покаже, чи ти в ресурсі. Зʼявиться після 2–3 заповнених днів.')}
  </div>`;

  return `
  <section class="grid-hero">
    <div class="card g-hero">
      <div class="g-hero-top">
        ${photoBlock}
        <input type="file" id="gPhotoFile" accept="image/*" hidden>
        <div class="g-hero-mid">
          <input class="g-name" id="gName" value="${esc(g_.name || '')}" placeholder="ім'я героя" maxlength="24">
          <div class="g-rank" style="color:${rc}">${rankOf(rk.idx)}${rk.idx < 21 ? ` · наступне: «${rankOf(rk.ladderNext)}»` : ''}</div>
          <div class="g-xpbar"><i style="width:${rk.ladderNeed ? Math.min(100, rk.cur / rk.ladderNeed * 100) : 100}%"></i></div>
          <div class="g-xpcap">${rk.ladderNeed
              ? `${rk.cur}% / ${rk.ladderNeed}% місяця до «${rankOf(rk.ladderNext)}»`
              : `${rk.cur}% · кап місяця · далі місяць ≥${rk.nextNeed}% → «${rankOf(rk.nextCap)}»`}</div>

        </div>
        <div class="g-hero-stats">
          <div class="g-streak" title="Серія днів ≥80%">🔥<b>${streakDays()}</b><span>дн.</span></div>
          <div class="g-streak g-avgp" title="Середній відсоток виконання за всі дні — основа майбутнього рейтингу">Ø<b>${g.avgPct || 0}</b><span>%</span></div>
        </div>
      </div>
      <div class="g-quote">${quoteOfDay()}</div>
    </div>
    <div class="card" style="grid-row:1/3;grid-column:2;position:relative;align-self:stretch">
      <div class="card-label">Твої категорії · % місяця у центрі
        <button class="nav-btn" data-action="flower-play" title="анімація графіка по днях — останні 2 місяці"
          style="float:right;width:24px;height:24px;font-size:10px">▶</button></div>
      ${(() => { const ks = Object.keys(CATS).filter(k => g.catPot[k] || S.tasks.some(t => t.cat === k));
        const any = ks.some(k => g.catPot[k] && (g.catEarn[k] || 0) > 0);
        if (!any) return `<div class="empty-static"><div class="ev-ico">🎯</div><b>${hasAnyDays ? 'Цей місяць — 0%' : '🌱 Перший день!'}</b>
          <span>Радар сфер життя — в яких категоріях ти набираєш %. Заповниться, щойно завдання зароблять перші бали.</span></div>`;
        return `${attrFlower(g)}
      <div class="g-fleg">${(() => {
        return Object.entries(CATS).filter(([k]) => g.catPot[k] || S.tasks.some(t => t.cat === k))
          .map(([k, c]) => { const p = g.catPot[k] ? Math.min(100, Math.round((g.catEarn[k] || 0) / g.catPot[k] * 100)) : 0;
            return `<span class="g-fleg-i" title="${Math.round(g.catEarn[k] || 0)} / ${Math.round(g.catPot[k] || 0)} балів"><i style="background:${CAT_DOT[k] || '#a0aa94'}"></i>${c.n} · ${p}%</span>`; }).join(''); })()}
      </div>`; })()}
    </div>
    <div class="g-side">
      ${spark}
      ${formSpark}
    </div>
    ${records}
  </section>
  <section class="card g-achsec">
    <div class="card-head"><h3>Досягнення</h3>
      ${(() => { const nn = Object.keys(g_.achNew || {}).length; return nn ? `<span class="ach-new-badge">+${nn} нових</span>` : ''; })()}
      <span class="muted">${Object.keys(g_.ach).length} / ${ACHS.length} · натисни категорію</span></div>
    ${(() => {
      const groups = ['personal', 'base', 'spirit', 'body', 'will', 'mind', 'fin', 'prog', 'meta', 'fun', 'neg'];
      const open = S.ui.achOpen;
      const achCard = a => {
        const got = !!g_.ach[a.id];
        const prog = a.p ? a.p(g) : null;
        const lvl = got && prog ? Math.max(1, Math.floor(prog[0] / prog[1])) : 1;
        const eb = achEff(a, g);
        const isNew = !!(g_.achNew && g_.achNew[a.id]);
        return `<div class="g-ach ${got ? 'got t' + Math.min(7, lvl) : ''} ${isNew ? 'new' : ''}" data-action="ach-info" data-id="${a.id}" title="${got ? a.d : 'умови приховані до виконання'}">
          ${isNew ? '<i class="g-ach-new">нове</i>' : ''}
          ${got && lvl >= 2 ? `<i class="g-ach-lv">×${lvl}</i>` : ''}
          <div class="g-ach-i">${a.i}</div>
          <div class="g-ach-t"><b>${a.n} <i class="g-ach-bn" ${lvl >= 10 ? `title="×${lvl} повторів → бонус ×${achMult(lvl)}"` : ''}>${eb > 0 ? '+' : ''}${eb}%</i></b>
            ${got ? `<span>${a.d}</span><i class="g-ach-date">${new Date(g_.ach[a.id]).toLocaleDateString('uk-UA')}</i>` : '<span class="muted">умови приховані 🔒</span>'}
          </div>
        </div>`;
      };
      const cats = groups.map(k => {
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
      }).join('');
      let panel = '';
      if (open === 'personal') {
        const pcard = b => `<div class="g-achp" data-action="ach-flip" title="натисни — перевернути картку">
          <div class="g-achp-in">
            <div class="g-achp-f g-ach got t4">
              <div class="g-ach-i">${b.i}</div>
              <div class="g-ach-t"><b>${esc(b.n)} <i class="g-ach-bn">+${b.p}%</i></b>
                <span>персональна відзнака</span><i class="g-ach-date">вручена за кодом · ${new Date(b.ts).toLocaleDateString('uk-UA')}</i></div>
            </div>
            <div class="g-achp-b g-ach got t4">
              <div class="g-achp-num">№${b.num}</div>
              <div class="g-achp-sub">персональна відзнака · ${new Date(b.ts).toLocaleDateString('uk-UA')}</div>
            </div>
          </div>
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
      }
      return `<div class="ach-cats">${cats}</div>${panel}`;
    })()}
  </section>`;
}

/* вкладка «Нагороди» — звання років + крафт */
function vAwards() {
  const g_ = G();
  const fused = g_.fusions || [];
  const used = y => fused.some(f => f.a.year === y || f.b.year === y);
  const cards = (g_.awards || []).filter(a => !used(a.year));
  const card = (name, sub, btn, cls) =>
    `<div class="g-award ${cls}"><div class="aw-rank">${name}</div><div class="aw-sub">${sub}</div>${btn}</div>`;
  return `<section class="card">
    <div class="card-head"><h3>Нагороди</h3><span class="muted">${cards.length + fused.length + 1} карток</span>
      <button class="btn ghost sm" data-action="timeline" title="стрічка подій: старт, звання, рідкісні досягнення">🧭 Хронологія</button></div>
    <div class="muted" style="font-size:10.5px;margin:4px 0 12px" title="різні склади → сума · однакові → сума/1.5">⚗ з'єднання карток</div>
    <div class="aw-grid">
      ${card('🌱 Старт', 'старт', '', 'g-fused')}
      ${fused.map((f, i) => card(`🧬 ${rankOf(f.res)}`,
        `${f.a.rank} + ${f.b.rank}`,
        `<button class="g-fuse-btn" data-action="fuse-split" data-i="${i}" title="розділити">↩ розділити</button>`, 'g-fused')).join('')}
      ${cards.map(a => {
        const r = FULL_RANKS.indexOf(a.rank);
        return card(`🎖 ${a.rank}`,
          `${a.year} рік · ${GROUP_N[RANK_G(r)]} · #${r}`,
          `<button class="g-fuse-btn" data-action="fuse-pick" data-y="${a.year}">${S.ui.fuseSel === a.year ? '✓ вибрано' : '⚗ з\'єднати'}</button>`,
          S.ui.fuseSel === a.year ? 'sel' : '');
      }).join('')}
    </div>
    ${S.ui.fuseSel != null ? `<div class="muted" style="margin-top:8px">→ обери другу картку</div>` : ''}
  </section>`;
}

/* вкладка «Довідник» */
function rankInsignia(idx) {
  const col = rankColor(idx);
  // кутники + дуга знизу — як у справжніх погонах ЗСУ
  const chev = (n, w) => [...Array(n)].map((_, i) =>
    `<path d="M${35 - w} ${66 - i * 11} L35 ${57 - i * 11} L${35 + w} ${66 - i * 11}" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`).join('') +
    `<path d="M${35 - w} 80 Q35 74 ${35 + w} 80" stroke="${col}" stroke-width="4" fill="none"/>`;
  // ромби офіцерів (+ смуга у старших)
  const dia = (n, bar) => [...Array(n)].map((_, i) =>
    `<path d="M35 ${26 + i * 15} l8 8 -8 8 -8 -8 z" fill="${col}"/>`).join('') +
    (bar ? `<rect x="20" y="78" width="30" height="7" rx="2" fill="${col}"/>` : '');
  // схрещені булави генералів + ромби зверху
  const maces = n => `<path d="M24 82 L46 46" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M46 82 L24 46" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="46" cy="42" r="5" fill="${col}"/><circle cx="24" cy="42" r="5" fill="${col}"/>` +
    [...Array(Math.min(4, n))].map((_, i) => `<path d="M${23 + i * 8} 14 l4 4 -4 4 -4 -4 z" fill="${col}"/>`).join('');
  const crown = () => `<path d="M17 50 L25 32 L35 43 L45 32 L53 50 z" fill="${col}"/>
    <rect x="17" y="53" width="36" height="8" rx="2.5" fill="${col}"/>`;
  const star = (r, cy) => `<path d="M35 ${cy - r} L${(35 + r * .3).toFixed(1)} ${(cy - r * .3).toFixed(1)} L${35 + r} ${(cy - r * .1).toFixed(1)} L${(35 + r * .45).toFixed(1)} ${(cy + r * .22).toFixed(1)} L${(35 + r * .58).toFixed(1)} ${(cy + r * .85).toFixed(1)} L35 ${(cy + r * .5).toFixed(1)} L${(35 - r * .58).toFixed(1)} ${(cy + r * .85).toFixed(1)} L${(35 - r * .45).toFixed(1)} ${(cy + r * .22).toFixed(1)} L${35 - r} ${(cy - r * .1).toFixed(1)} L${(35 - r * .3).toFixed(1)} ${(cy - r * .3).toFixed(1)} z" fill="${col}"/>`;

  if (idx === 0) return `<rect x="23" y="80" width="24" height="5" rx="2.5" fill="${col}" opacity=".6"/>`;  // Рекрут — тонка смужка, щоб погон не виглядав пустим
  if (idx === 1) return `<path d="M21 66 L35 57 L49 66" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;                               // Солдат
  if (idx === 2) return chev(1, 20);                               // Ст. солдат — широкий кутник
  if (idx <= 6) return chev(idx - 1, 17);                          // мол./ст. сержанти 2–5 кутників
  if (idx <= 10) return chev(idx - 6, 22);                         // вищий сержантський — широкі
  if (idx <= 14) return dia(idx - 10);                             // молодші офіцери: 1–4 ромби
  if (idx <= 17) return dia(idx - 14, true);                       // старші офіцери + смуга
  if (idx <= 21) return maces(idx - 17);                           // генерали: булава + ромби
  if (idx <= 27) return maces(Math.min(4, idx - 21)) + star(7, 32);// старшина: булава + зірка
  if (idx === 28) return maces(2) + `<circle cx="35" cy="16" r="5" fill="${col}"/>`;  // Гетьман
  if (idx <= 33) return crown() + dia(Math.min(4, idx - 28));      // монархи: корона + ромби
  // легенда 34–56: зірка росте + другий промінь + ореол на вершині
  const t = idx - 33;
  return star(16 + Math.min(10, t), 50) + (t >= 8 ? star(8, 24) : '') +
         (t >= 18 ? `<circle cx="35" cy="13" r="4" fill="${col}"/>` : '');
}
function vGuide() {
  const sec = S.ui.guideSec === 'ranks' ? 'ranks' : 'about';       // вкладка «Як рахується» видалена — відкат зі старих збережень
  const chip = k => `<button class="chip${sec === k ? ' sel' : ''}" data-action="guide-sec" data-s="${k}">${{ about: 'Про програму', ranks: 'Звання' }[k]}</button>`;
  if (sec === 'ranks') {
    const rows = FULL_RANKS.map((n, i) => {
      return `<tr class="gd-rank-row${rankInfo().idx === i ? ' cur' : ''}" data-action="rank-how" data-r="${i}"><td><svg width="24" height="33" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${rankColor(i)}" stroke-width="2"/>${rankInsignia(i)}</svg></td>
        <td><b>${n}</b></td><td class="muted">${rankInfo().idx === i ? '← ти тут' : ''}</td><td style="text-align:right;color:var(--muted)">›</td></tr>`;
    }).join('');
    return `<section class="card">
      <div class="card-head"><h3>Довідник</h3><div class="chip-row">${chip('about')}${chip('ranks')}<button class="chip" data-action="tour-start" title="ознайомчий тур">▶ Тур</button></div></div>
      <div class="muted" style="margin-bottom:10px">Натисни на звання — покаже, що робити, щоб його отримати.</div>
      <table class="task-table"><tbody>${rows}</tbody></table>
    </section>`;
  }
  const sec2 = (ic, t, b) => `<div class="gd-sec"><i class="gd-ic">${ic}</i><div><h4>${t}</h4><p>${b}</p></div></div>`;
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
        ${sec2('❄️', 'Сніг', 'У нас сніг іде, навіть коли надворі його немає! Чим довше сидиш — тим більше насипає знизу. Закрий і відкрий програму — розтане. Вимикається в налаштуваннях профілю.')}
      </div>
      <p class="muted" style="margin-top:14px">Головне правило: не обов'язково робити все. Роби хоч трохи, але щодня — і ти переміг.</p>
    </div>
  </section></section>`;
}

/* просте вікно «як отримати це звання» — мова як для дитини (v331) */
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
    /* персональна математика: скільки в користувача завдань на день у середньому */
    let perDay = 0;
    try {
      const wsum = (S.tasks || []).reduce((s, t) => s + ((t.days && t.days.length) || 7), 0);
      perDay = Math.max(1, Math.round(wsum / 7));
    } catch (e) { perDay = 0; }
    const half = Math.max(1, Math.ceil(perDay / 2));
    const calm = Math.ceil(left / 1), good = Math.ceil(left / 1.5), fast = Math.ceil(left / 3);
    const now = new Date();
    const monthsLeft = 12 - now.getMonth();              // включно з поточним
    const canThisYear = fast <= monthsLeft;
    const steps = [];
    steps.push(`<p>Зараз ти — <b>${esc(FULL_RANKS[rk.idx])}</b>. До цього звання — ще <b>${left} ${left === 1 ? 'крок' : left < 5 ? 'кроки' : 'кроків'}</b>.</p>`);
    if (perDay) steps.push(`<p>📅 У тебе приблизно <b>${perDay} завдань на день</b>. Звідси проста математика:</p>
      <ul style="margin:6px 0;padding-left:20px;line-height:1.7">
        <li>виконуєш хоча б <b>${half}</b> щодня (половину) — місяць заліковується: <b>+1 крок</b></li>
        <li>виконуєш майже все (90%+) — <b>+1,5 кроки</b> за місяць</li>
        <li>перевиконуєш з квестами й бонусами (150%+) — <b>+3 кроки</b> за місяць</li>
      </ul>`);
    steps.push(`<p>⏳ Орієнтовно твій шлях сюди: спокійний темп — <b>~${calm} міс</b>, хороший — <b>~${good} міс</b>, максимально швидко — <b>~${fast} міс</b>.</p>`);
    if (!canThisYear) steps.push(`<p>Цього року сюди вже не встигнути навіть на максимумі — і це нормально: такі звання для тих, хто живе в трекері весь рік без пропусків. Цілься поки в найближчі — вони реальні. 😉</p>`);
    steps.push(`<p><b>Як прискоритись — комбінуй:</b></p>
      <ul style="margin:6px 0;padding-left:20px;line-height:1.7">
        <li>⚔ <b>квест дня дає ×2 бали</b> — закривай його завжди, це найшвидший буст відсотка</li>
        <li>🔥 <b>стабільність дає екстра-кроки:</b> 2 місяці підряд на 105%+ = +1 крок; 3 місяці на 90%+ = +1; 5 місяців на 80%+ = +1</li>
        <li>🛡 щит серії рятує пропущений день — не розривай серію</li>
      </ul>`);
    steps.push(`<p class="muted" style="font-size:12.5px">Важливо: кожен новий рік усі починають з нуля — чесні умови для всіх. Але твоє найвище звання року лишається з тобою назавжди: воно ніколи не згорає.</p>`);
    how = steps.join('');
  }
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `<h3 style="color:${col}">${esc(n)}</h3>
    <div style="text-align:center;margin:14px 0">${ins}</div>
    <div style="font-size:14.5px;line-height:1.65">${how}</div>
    <div class="modal-actions"><button class="btn" data-action="close-modal">Зрозуміло!</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* вікно досягнення: графік шляху до мети за весь час */
function openAchChart(aid) {
  const a = ACHS.find(x => x.id === aid);
  if (!a) return;
  const g_ = G(), got = g_.ach[aid];
  const prog = a.p ? a.p(computeGame()) : null;
  const need = prog ? prog[1] : 1;
  const cur = prog ? Math.max(0, prog[0]) : (got ? 1 : 0);
  const lvl = got && prog ? Math.max(1, Math.floor(cur / need)) : (got ? 1 : 0);
  let body;
  if (prog) {
    const keys = Object.keys(S.log).sort();
    const days = [];
    for (let d = new Date((keys[0] || fmtD(today())) + 'T12:00:00'); fmtD(d) <= fmtD(today()); d = addDays(d, 1)) days.push(fmtD(d));
    const vals = days.map(ds => { const pp = a.p(computeGame(ds)); return pp ? Math.max(0, pp[0]) : 0; });
    const W = 620, H = 160, PL = 8, PR = 8, PT = 16, PB = 6;
    const iw = W - PL - PR, ih = H - PT - PB;
    const maxY = Math.max(need, ...vals, 1);
    const pts = vals.map((v, i) => `${(PL + iw * (days.length < 2 ? .5 : i / (days.length - 1))).toFixed(1)},${(PT + ih * (1 - Math.min(1, v / maxY))).toFixed(1)}`);
    const ty = +(PT + ih * (1 - Math.min(1, need / maxY))).toFixed(1);
    const area = pts.length > 1 ? `M ${PL} ${PT + ih} L ${pts.join(' L ')} L ${W - PR} ${PT + ih} Z` : '';
    body = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" style="width:100%">
      <defs><linearGradient id="agg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a9c83a" stop-opacity=".28"/><stop offset="1" stop-color="#a9c83a" stop-opacity="0"/></linearGradient></defs>
      <path d="${area}" fill="url(#agg)"/>
      <line x1="${PL}" y1="${ty}" x2="${W - PR}" y2="${ty}" stroke="#c05746" stroke-dasharray="5 4" stroke-width="1.2"/>
      <text x="${W - PR}" y="${ty - 5}" text-anchor="end" class="axis-lab">ціль: ${fmtNum(need)}</text>
      <polyline points="${pts.join(' ')}" fill="none" stroke="#a9c83a" stroke-width="2.2"/></svg>
      <div class="muted" style="margin-top:6px">прогрес за весь час · зараз: ${fmtNum(cur)}${lvl >= 2 ? ` · рівень ${lvl}` : ''}${got ? ' · отримано ' + new Date(got).toLocaleDateString('uk-UA') : ''}</div>`;
  } else {
    body = `<div class="muted">${got ? 'Отримано ' + new Date(got).toLocaleDateString('uk-UA') : 'Разове досягнення — відмітиться одразу після виконання умови.'}</div>`;
  }
  document.getElementById('modal').classList.remove('wide');
  document.getElementById('modal').innerHTML = `<h3>${got ? `${a.i} ${esc(a.n)}` : '❔ Таємне досягнення'}</h3>
    <div class="muted" style="margin-bottom:12px">${got ? a.d : 'Умови відкриються після виконання — без підказок.'}</div>${got ? body : ''}
    <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn" data-action="close-modal">Закрити</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* ---------------- скарбниця на вкладці «Мрія» ---------------- */
function treasuryCard(kpi) {
  const g = computeGame(), g_ = G();
  if (g.treasury <= 0 && !g_.fund) return '';
  const act = (S.dreams || []).filter(d => !d.done && d.price);
  const num = kpi
    ? `<div class="s-num">${fmtNum(g.treasury)} <span style="font-size:14px;font-weight:600;color:var(--muted)">грн</span></div>`
    : `<div class="g-treas-num">${fmtNum(g.treasury)} грн</div>`;
  const rows = act.map(d => `<div class="g-fund-row">
      <span>${esc(d.title)} — ${fmtNum(d.saved || 0)} / ${fmtNum(d.price)} грн</span>
      ${g.treasury > 0 ? `<button class="btn lime sm" data-action="g-fund" data-id="${d.id}">Влити все</button>` : ''}
    </div>`).join('') || (g.treasury ? '<div class="muted">Немає активних мрій з ціною</div>' : '');
  return `<div class="${kpi ? 'card kpi' : 'card g-treasury-card'}">
    <div class="card-label">Скарбниця · реальні гроші</div>
    ${num}
    <div class="${kpi ? 's-cap' : 'muted'}">зекономлено на пальному${g_.fund ? ` · переказано ${fmtNum(g_.fund)} грн` : ''}</div>
    ${rows}
  </div>`;
}

/* ---------------- обробник ігрових кліків ---------------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;
  if (a === 'g-fund') fundDream(el.dataset.id);
  else if (a === 'g-photo') { e.stopPropagation(); document.getElementById('gPhotoFile')?.click(); }
  else if (a === 'g-photo-del') {
    e.stopPropagation();
    if (await uiConfirm('Прибрати фото героя?', { ok: 'Прибрати', title: '📷 Фото героя' })) {
      const p = G().photo;
      if (p?.startsWith('attachments/') && hasPy()) {
        try { window.pywebview.api.del_attach(p.split('/').pop()); } catch {}
      }
      G().photo = null; syncAccProfile(true); save(); render();
    }
  }
  else if (a === 'g-level-close') hideLevelUp();
  else if (a === 'qday-close') document.getElementById('qdayBackdrop').hidden = true;
  else if (a === 'toggle') { tickSnd(); hitSnd(); }
  else if (a === 'fail') failSnd();
});

/* ім'я героя + фото */
document.addEventListener('change', e => {
  if (e.target.id === 'gName') { G().name = e.target.value.trim(); syncAccProfile(); save(); }
  if (e.target.id === 'gPhotoFile' && e.target.files[0]) {
    const f = e.target.files[0];
    e.target.value = '';
    (async () => {
      // ОБОВ'ЯЗКОВО стискаємо через кроппер: сире base64 фото з телефона (3-8 МБ)
      // миттєво переповнює квоту сховища — звідси помилка «не вдалося зберегти зміни»
      const dataUrl = (typeof openAvatarCropper === 'function') ? await openAvatarCropper(f) : null;
      if (!dataUrl) return;
      const b64 = dataUrl.split(',')[1];
      let att = null;
      if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
      const old = G().photo;
      if (old?.startsWith('attachments/') && hasPy() && att) {
        try { window.pywebview.api.del_attach(old.split('/').pop()); } catch {}
      }
      G().photo = att ? 'attachments/' + att.file : dataUrl;
      syncAccProfile(); save(); render();
      gToast('📷', 'Фото героя оновлено', 'Виглядаєш на всі 100!');
    })();
  }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'gName' && e.key === 'Enter') e.target.blur();
});

/* ---------------- серія ≥80%: пауза/заморозка не рвуть; щит прощає провал ----------------
   Щит серії: за кожні 7 днів серії — 1 прощений провалений день (спрацьовує автоматично,
   не додається в серію, але й не обнуляє її). Зменшує демотивацію від одного пропущеного дня. */
function streakInfo() {
  const ok = ds => {
    if (pausedDay(ds)) return 'pause';                  // пауза не рахується і не рве серію
    const sc = score(ds);
    return sc.n > 0 && (sc.pct >= 80 || frozenDay(ds));
  };
  let d = today(), count = 0, skips = 0, guard = 0;
  const absorbed = [];
  if (ok(fmtD(d)) !== true) d = addDays(d, -1);         // сьогодні ще не закритий — стартуємо з учора
  while (guard++ < 4000) {
    const ds = fmtD(d), r = ok(ds);
    if (r === true) count++;
    else if (r === 'pause') { /* пропускаємо день без наслідків */ }
    else if (Math.floor(count / 7) > skips) { skips++; absorbed.push(ds); }   // щит поглинає провалений день
    else break;
    d = addDays(d, -1);
  }
  return { n: count, shields: Math.max(0, Math.floor(count / 7) - skips), absorbed };
}
const _streakDays = streakDays;
streakDays = () => streakInfo().n;

/* ---------------- запуск ---------------- */
window.Game = { onChange, compute: computeGame, strip: gameStrip };



/* ---------- кеш продуктивності: перерахунок лише після зміни даних (_dRev з app.js) ---------- */
const _revGet = () => (typeof _dRev === 'number' ? _dRev : 0);

let _mcRev = -1; const _monthCache = new Map();
function monthScore(y, m) {
  const rv = _revGet();
  if (_mcRev !== rv) { _monthCache.clear(); _mcRev = rv; }
  const k = y + ':' + m;
  let v = _monthCache.get(k);
  if (v === undefined) { v = _monthScoreCalc(y, m); _monthCache.set(k, v); }
  return v;
}

let _rcRev = -1; const _rankCache = new Map();
function rankInfo(y, cm) {
  const rv = _revGet();
  if (_rcRev !== rv) { _rankCache.clear(); _rcRev = rv; }
  const yy = y === undefined ? new Date().getFullYear() : y;
  const mm = cm === undefined ? new Date().getMonth() : cm;
  const k = yy + ':' + mm;
  let v = _rankCache.get(k);
  if (v === undefined) { v = _rankInfoCalc(yy, mm); _rankCache.set(k, v); }
  return v;
}

let _gcRev = -1; const _gameCache = new Map();
function computeGame(until) {
  const rv = _revGet();
  if (_gcRev !== rv) { _gameCache.clear(); _gcRev = rv; }
  const k = until || '';
  let v = _gameCache.get(k);
  if (v === undefined) { v = _computeGameCalc(until); _gameCache.set(k, v); }
  return v;
}
