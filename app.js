'use strict';

/* ================= константи ================= */
const LS_KEY = 'habitTracker.v1';
const DAYS = ['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];
const DAYS_FULL = ['Понеділок','Вівторок','Середа','Четвер',"П'ятниця",'Субота','Неділя'];
const MONTHS = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const CATS = {
  morning:    { n:'Ранок',      c:'#d7e6f5' },
  faith:      { n:'Духовне',    c:'#d9e9cd' },
  food:       { n:'Харчування', c:'#f6ddbe' },
  work:       { n:'Робота',     c:'#eceee8' },
  sport:      { n:'Спорт',      c:'#cfe4f2' },
  discipline: { n:'Дисципліна', c:'#e3e3e3' },
  rest:       { n:'Відпочинок', c:'#e8e1f2' },
  summary:    { n:'Підсумки',   c:'#f2cdee' },
  other:      { n:'Інше',       c:'#f1f3ee' },
};
const ALL = [0,1,2,3,4,5,6];
const WEEKDAYS = [0,1,2,3,4];

/* ================= стан ================= */
const uid = () => Math.random().toString(36).slice(2, 10);

function seedTasks() {
  return [];   // без стартових завдань — чужий список не має з'являтись у нових користувачів
}

let pendingPhotoId = null;
let S = { tasks: seedTasks(), log: {}, temp: [], notes: [], dreams: [], game: {},
          ui: { tab: 'today', range: 'week', noteId: null, dayOffset: 0 } };
let lastSaved = '';
const hasPy = () => !!(window.pywebview && window.pywebview.api);

/* ---------- акаунти: data.json = {__v:2, current, accounts:{id:{profile,data}}} ---------- */
let ACC = { current: null, accounts: {} };
/* стартові набори — тепер у packs.js (спільно з лендінгом) */
const BASE_CATS = { ...CATS };
const CAT_PALETTE = ['#ffd6e0', '#d0f0e0', '#e2d8f8', '#ffe8c2', '#c9e8f7', '#f4f0b8', '#d9dfd0'];
function syncCats() {
  Object.assign(CATS, BASE_CATS);
  const g = S.game || {};
  const del = g.delCats || {};
  for (const k of Object.keys(CATS)) if (!BASE_CATS[k] || del[k]) delete CATS[k];
  const custom = g.customCats || {};
  for (const [k, c] of Object.entries(custom)) if (!del[k]) CATS[k] = c;
}
/* версія даних + кеші: score()/monthScore()/rankInfo()/computeGame() рахуються
   один раз і перевикористовуються, доки дані не змінились (save/applyData) */
let _dRev = 0;
function bumpDataRev() { _dRev++; }
const _scoreCache = new Map();

function applyData(d) {
  d = d || {};
  S.tasks = d.tasks || []; S.log = d.log || {};
  S.temp = d.temp || []; S.notes = d.notes || [];
  S.dreams = d.dreams || []; S.game = d.game || {}; S.appTime = d.appTime || 0;
  S.timer = d.timer || null;
  lastTimerSnap = null;
  _scoreCache.clear();
  syncCats();
  bumpDataRev();
}
function packData() {
  return { tasks: S.tasks, log: S.log, temp: S.temp, notes: S.notes, dreams: S.dreams, game: S.game, appTime: S.appTime || 0, timer: S.timer || null };
}
function loadStore(raw) {
  try { const d = raw && JSON.parse(raw); if (d) {
    if (d.accounts) {
      ACC = d;
      if (ACC.accounts.guest) {   // демо-акаунт «Гість» видалено з програми — чистимо спадщину
        delete ACC.accounts.guest;
        if (ACC.current === 'guest') ACC.current = null;
      }
      return true;
    }
    if (d.tasks || d.log) {   // міграція старого формату → акаунт 'main'
      ACC = { current: 'main', accounts: { main: { profile: { name: (d.game && d.game.name) || 'Мій акаунт', bday: '', photo: (d.game && d.game.photo) || null, pw: '' }, data: d } } };
      return true;
    }
  } } catch {}
  return false;
}

async function readRaw() {
  if (hasPy()) { try { return await window.pywebview.api.read(); } catch { return null; } }
  return localStorage.getItem(LS_KEY);
}
let _saveTimer = null, localSaveFailed = false, appReady = false;
function storeSnapshot(json, importing = false) {
  try {
    const disk = localStorage.getItem(LS_KEY);
    if (disk && disk !== lastSaved && JSON.parse(disk).updatedAt !== (lastSaved && JSON.parse(lastSaved).updatedAt)) {
      if (importing) return false;
      localSaveFailed = true;
      syncBadge('storage');
      alert('Інша вкладка зберегла зміни. Щоб не перезаписати їх, запис зупинено. Експортуй свою версію через кнопку «Не збережено», потім онови сторінку.');
      return false;
    }
    localStorage.setItem(LS_KEY, json);
    lastSaved = json;
    localSaveFailed = false;
    return true;
  } catch {
    if (importing) return false;
    localSaveFailed = true;
    syncBadge('storage');
    alert('Не вдалося зберегти зміни. Не закривай вкладку. Експортуй резервну копію та звільни місце у браузері.');
    return false;
  }
}
function _saveNow() {
  clearTimeout(_saveTimer);
  if (!ACC.current || !ACC.accounts[ACC.current]) { _saveTimer = null; return; }
  _saveTimer = null;
  ACC.accounts[ACC.current].data = packData();
  ACC.updatedAt = Math.max(Date.now(), (ACC.updatedAt || 0) + 1);
  const json = JSON.stringify(ACC);
  if (hasPy()) {
    lastSaved = json;
    try {
      window.pywebview.api.save(json)
        .then(() => window.pywebview.api.stat && window.pywebview.api.stat())
        .then(st => { if (st) sync._sig = `${st.m}:${st.s}`; })
        .catch(() => {});
    } catch {}
  }
  else if (!storeSnapshot(json)) return;
  syncBadge('saved');
  if (typeof cloudPush === 'function') cloudPush();   // хмарна синхронізація (якщо увійшли)
  if (window.Game && Game.onChange) { try { Game.onChange(); } catch (e) {} }
}
function save() {
  if (!ACC.current) return;
  bumpDataRev();                   // дані змінились → кеші обчислень недійсні
  syncBadge('saving');
  if (_saveTimer) return;          // зміни коалесуються — запис раз на ~1.2 с
  _saveTimer = setTimeout(_saveNow, 1200);
}
window.addEventListener('pagehide', () => { if (_saveTimer) _saveNow(); if (_cloudDirty) cloudPushNow(); });

/* індикатор стану збереження у хедері: зелена крапка — все збережено, оранжева — процес/помилка */
function syncBadge(state) {
  if (localSaveFailed) state = 'storage';
  else if (syncConflict) state = 'conflict';
  const el = document.getElementById('syncBadge');
  if (!el) return;
  const cloud = typeof cloudOn === 'function' && cloudOn();
  if (state === 'saved' && cloud) return syncBadge('syncing');   // хмарний юзер — локальний save це лише половина справи
  const ok = state === 'saved' || state === 'synced';
  el.hidden = false;
  el.classList.toggle('ok', ok);
  el.classList.toggle('pend', !ok);
  el.title = {
    saving:  'Зберігаю…',
    saved:   'Збережено на цьому пристрої',
    syncing: 'Синхронізую з хмарою…',
    synced:  'Синхронізовано з хмарою — прогрес доступний з будь-якого пристрою',
    error: 'Синхронізація призупинена. Натисни для повтору',
    storage: 'Не збережено! Експортуй дані',
    conflict: 'Дві версії даних. Натисни, щоб вибрати',
  }[state] || '';
  el.dataset.state = state;
  el.setAttribute('aria-label', el.title);
}

/* свайп навігація: горизонтальний жест по основному контенту перемикає розділи
   у порядку TABS. Ігнорує жести, що почались на інтерактивних/прокручуваних елементах. */
(function () {
  let x0 = 0, y0 = 0, t0 = 0, ok = false;
  const LOCK = 'input,textarea,select,dialog,.modal,.sheet,.rank-scroll,[data-swipe-lock]';
  document.addEventListener('touchstart', e => {
    if (!e.touches || e.touches.length !== 1) { ok = false; return; }
    if (e.target.closest(LOCK)) { ok = false; return; }
    if (e.target.closest('#mainNav,.bottom-nav,nav')) { ok = false; return; }  // не чіпаємо навпанель
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); ok = true;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!ok) { ok = false; return; }
    ok = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    if (Date.now() - t0 > 600) return;                        // повільний рух — не свайп
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    if (typeof S === 'undefined' || !S.ui) return;
    const prim = primaryTabs();
    const order = [...prim, ...TABS.map(x => x[0]).filter(id => !prim.includes(id))];
    let i = order.indexOf(S.ui.tab);
    if (i === -1) return;
    i += dx < 0 ? 1 : -1;                                     // свайп уліво — наступний розділ
    if (i < 0 || i >= order.length) return;
    S.ui.tab = order[i];
    if (S.ui.tab === 'misc' && !S.ui.miscSec) S.ui.miscSec = 'home';
    if (S.ui.tab === 'today') S.ui.dayOffset = 0;
    if (!PANEL && !hasPy()) history.replaceState(null, '', '#' + S.ui.tab);
    render();
    window.scrollTo(0, 0);
  }, { passive: true });
})();

document.addEventListener('visibilitychange', () => { if (document.hidden && _saveTimer) _saveNow(); });

/* ================= зображення: стиснення + кадрування =================
   фото з телефона важить 3-13 МБ — сирий base64 одразу вбиває квоту localStorage,
   тому ВСІ зображення проходять через canvas-стиснення перед збереженням */
function imgFromFile(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img decode')); };
    img.src = url;
  });
}
function imgFromURL(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('img decode'));
    img.src = src;
  });
}
/* aspect-preserve ресайз у JPEG dataURL; якщо вже менше maxDim — все одно перепаковує в jpeg */
function imgToJpeg(img, maxDim, q) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
  cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', q == null ? 0.82 : q);
}
async function imgCompressFile(file, maxDim, q) {
  return imgToJpeg(await imgFromFile(file), maxDim, q);
}

/* кроппер аватарки: квадратний вьюпорт, панорама pointer-жестом, масштаб слайдером.
   повертає Promise<dataURL|null> — null якщо скасовано чи файл не читається */
function openAvatarCropper(file) {
  return new Promise(async res => {
    let img;
    try { img = await imgFromFile(file); }
    catch { res(null); return; }
    const ov = document.createElement('div');
    ov.className = 'crop-ov';
    ov.innerHTML = `<div class="crop-box" role="dialog" aria-label="Кадрування фото">
      <h3>Кадрування фото</h3>
      <div class="crop-vp"><img draggable="false" alt=""><div class="crop-lines"><i></i><i></i><i></i><i></i></div></div>
      <div class="crop-zoom"><b>−</b><input type="range" min="0" max="100" value="0" aria-label="Масштаб"><b>+</b></div>
      <div class="muted" style="font-size:11.5px;text-align:center">тягни фото та масштабуй — так виглядатиме аватарка</div>
      <div class="modal-actions"><button class="btn ghost" data-x="0">Скасувати</button><button class="btn lime" data-x="1">✓ Готово</button></div>
    </div>`;
    document.body.appendChild(ov);
    const vp = ov.querySelector('.crop-vp'), im = ov.querySelector('img'), zr = ov.querySelector('input');
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const pvURL = URL.createObjectURL(file);   // окремий URL для прев'ю — живе до закриття кроппера
    im.src = pvURL;
    let zoom = 1, cx = iw / 2, cy = ih / 2;
    const VP = () => vp.clientWidth || 280;
    const fit = () => Math.max(VP() / iw, VP() / ih);
    const clamp = () => {
      const s = fit() * zoom, hw = VP() / (2 * s), hh = VP() / (2 * s);
      cx = iw * s > VP() ? Math.min(Math.max(cx, hw), iw - hw) : iw / 2;
      cy = ih * s > VP() ? Math.min(Math.max(cy, hh), ih - hh) : ih / 2;
    };
    const apply = () => {
      clamp();
      const s = fit() * zoom;
      im.style.width = (iw * s) + 'px';
      im.style.left = (VP() / 2 - cx * s) + 'px';
      im.style.top = (VP() / 2 - cy * s) + 'px';
    };
    apply();
    zr.oninput = () => { zoom = 1 + (zr.value / 100) * 3; apply(); };
    let drag = null;
    vp.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, cx, cy };
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', e => {
      if (!drag) return;
      const s = fit() * zoom;
      cx = drag.cx - (e.clientX - drag.x) / s;
      cy = drag.cy - (e.clientY - drag.y) / s;
      apply();
    });
    vp.addEventListener('pointerup', () => { drag = null; });
    vp.addEventListener('pointercancel', () => { drag = null; });
    const done = ok => {
      ov.remove();
      URL.revokeObjectURL(pvURL);
      if (!ok) { res(null); return; }
      const s = fit() * zoom, hw = VP() / (2 * s), hh = VP() / (2 * s);
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      cv.getContext('2d').drawImage(img, cx - hw, cy - hh, hw * 2, hh * 2, 0, 0, 256, 256);
      res(cv.toDataURL('image/jpeg', 0.85));
    };
    ov.querySelector('[data-x="1"]').onclick = () => done(true);
    ov.querySelector('[data-x="0"]').onclick = () => done(false);
    ov.addEventListener('click', e => { if (e.target === ov) done(false); });
  });
}

/* міграція-пронос: старі фото/фони збережені сирими base64 і роздувають сховище
   понад квоту — стискаємо їх на місці при старті, інакше save() падає постійно */
async function migratePhotos() {
  if (typeof ACC === 'undefined' || !ACC.accounts) return;
  let dirty = false;
  for (const id of Object.keys(ACC.accounts)) {
    const p = ACC.accounts[id] && ACC.accounts[id].profile;
    if (!p) continue;
    try {
      if (p.photo && p.photo.startsWith('data:image') && p.photo.length > 120000) {
        p.photo = imgToJpeg(await imgFromURL(p.photo), 512, 0.82);
        dirty = true;
      }
      if (p.bg && p.bg.startsWith('data:image') && p.bg.length > 700000) {
        p.bg = imgToJpeg(await imgFromURL(p.bg), 1600, 0.8);
        dirty = true;
      }
    } catch (e) { /* пошкоджене фото — не блокуємо запуск */ }
  }
  if (dirty && typeof persistAcc === 'function') persistAcc(ACC);
}

/* ================= утиліти ================= */
const pad = n => String(n).padStart(2, '0');
const fmtD = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const dayIdx = d => (d.getDay() + 6) % 7;            // 0 = Пн
const mondayOf = d => { const x = new Date(d); x.setDate(x.getDate() - dayIdx(x)); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const calendarOffset = ds => (Date.parse(ds) - Date.parse(fmtD(today()))) / 86400000;
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmtDateLong = d => `${DAYS_FULL[dayIdx(d)]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/* чи заплановане завдання на дату: t.mdays (числа місяця) має пріоритет над t.days (дні тижня) */
function taskOn(t, dateStr) {
  if (dateStr < gameStart()) return false;            // до початку гри — завдань немає
  if (t.until && dateStr >= t.until) return false;    // архівне — лише в минулих днях
  if (t.date) return t.date === dateStr;              // разове завдання — лише у свою дату
  if (t.from && t.from > dateStr) return false;
  if (t.mdays && t.mdays.length) return t.mdays.includes(+dateStr.slice(8, 10));
  return t.days.includes(dayIdx(new Date(dateStr + 'T12:00:00')));
}
/* завдання, прив'язане до мрії → фіолетова позначка + ×1.1 ваги при виконанні */
const dreamOfTask = id => (S.dreams || []).find(d => d.taskId === id);
function tasksFor(dateStr) {
  const ts = S.tasks.filter(t => taskOn(t, dateStr));
  // ручний порядок (drag&drop): якщо всі завдання дня мають order — сортуємо за ним
  if (ts.length && ts.every(t => t.order != null))
    return ts.sort((a, b) => a.order - b.order);
  return ts.sort((a, b) => (a.time ? 0 : 1) - (b.time ? 0 : 1) || (a.time || '').localeCompare(b.time || '')
      || (b.prio || 3) - (a.prio || 3) || b.w - a.w);
}
function entry(dateStr, id) {
  return (S.log[dateStr] || {})[id];
}
function score(dateStr) {
  if (_scoreCache._r !== _dRev) { _scoreCache.clear(); _scoreCache._r = _dRev; }
  let v = _scoreCache.get(dateStr);
  if (v === undefined) { v = _scoreCalc(dateStr); _scoreCache.set(dateStr, v); }
  return v;
}
function _scoreCalc(dateStr) {
  // max завдання = тяжкість×10 + пріоритет×10 (% його здачі)
  // виконано з оцінкою r → max × r/10; оцінка ≥7 → +0.7 бонус; провал → −1
  const ts = tasksFor(dateStr);
  const n = ts.length;
  const qid = recordedQuest(dateStr);
  // база = середнє % завдань; бонуси/штрафи — плоскі % дня поверх
  let sum = 0, bonus = 0, maxSum = 0, potSum = 0, potBonus = 0, done = 0, failN = 0, r10n = 0, nAvg = 0;
  let smallDone = 0, smallPot = 0;
  const blist = [], plist = [];
  const failPen = () => Math.min(3, 0.5 + ++failN * 0.5);   // 1й −1 · 2й −1.5 · 3й −2 · 5й+ −3
  // комбо десяток: 1-3 → +1 · 4 → +1.5 · 5 → +2 · далі +0.2
  let potentialTens = 0;
  const tenBonus = n => n === 4 ? 1.5 : n >= 5 ? 2 + (n - 5) * 0.2 : 1;
  const tmOf = t => t.w * 10 + (t.prio || 3) * 10;
  // дрібне завдання (max < 50) не тягне середнє дня вниз — виконане дає натомість маленький плоский бонус.
  // правило працює лише коли в дні є хоч одна велика справа — інакше всі завдання рахуються звичайно
  const hasBig = ts.some(t => tmOf(t) >= 50);
  for (const t of ts) {
    const tm = tmOf(t);
    const small = hasBig && tm < 50;
    const lb = dreamOfTask(t.id) ? 1.1 : 1;          // завдання прив'язане до мрії → +10% ваги
    if (!small) maxSum += tm;
    const e = entry(dateStr, t.id);
    if (e?.done) {
      done++;
      const r = e.rating || 10;
      const c = tm * r / 10 * lb * (t.id === qid ? 2 : 1);
      if (small) { smallDone++; smallPot++; }        // дрібні — поза середнім, бонус нижче
      else {
        sum += c; potSum += c; nAvg++;
        if (r >= 7) {
          blist.push({ id: t.id, std: r === 10 ? tenBonus(++r10n) : r / 10 });
          plist.push(r === 10 ? tenBonus(++potentialTens) : r / 10);
        }
      }
    }
    else if (e?.fail) { const p = failPen(); bonus -= p; potBonus -= p; if (!small) nAvg++; }
    else {
      if (!small) { nAvg++; plist.push(tenBonus(++potentialTens)); potSum += tm * lb * (t.id === qid ? 2 : 1); }
      else smallPot++;
    }
  }
  // виконані дрібні справи — маленький плоский бонус, максимум +3 за день
  const smallBonus = Math.min(3, smallDone);
  bonus += smallBonus;
  potBonus += Math.min(3, smallPot);
  // >20 завдань: 5 найменших бонусів (21–25) → ×3…×3.4; поза 25 — без бонусу
  const bmap = {};
  blist.sort((a, b) => b.std - a.std);
  blist.forEach((b, i) => {
    b.fin = n > 20 ? (i < 20 ? b.std : i < 25 ? b.std * (3 + (i - 20) * 0.1) : 0) : b.std;
    bmap[b.id] = Math.round(b.fin * 100) / 100;
  });
  bonus += blist.reduce((a, b) => a + b.fin, 0);
  if (n > 20) {
    plist.sort((a, b) => b - a);
    plist.forEach((x, i) => { plist[i] = i < 20 ? x : i < 25 ? x * (3 + (i - 20) * 0.1) : 0; });
  }
  potBonus += plist.reduce((a, x) => a + x, 0);
  return { n, done, pct: nAvg ? Math.round(sum / nAvg + bonus) : 0,
           maxPct: nAvg ? Math.round(maxSum / nAvg) : 0,
           potPct: nAvg ? Math.round(potSum / nAvg + potBonus) : 0,
           got: Math.round(sum * 10) / 10, tot: maxSum, bmap };
}
/* квест: 3 рази на тиждень у випадкові дні (стабільні протягом тижня — seed від ISO-тижня),
   завдання квеста — випадкове за seed від дати. Виконання дає ×2 у score().
   Зберігається у S.game.quest = {date, taskId}. */
function weekKey(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = (t.getUTCDay() + 6) % 7;                    // Пн=0
  t.setUTCDate(t.getUTCDate() - day + 3);                 // четвер ISO-тижня
  const f = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  f.setUTCDate(f.getUTCDate() - ((f.getUTCDay() + 6) % 7) + 3);
  return t.getUTCFullYear() * 100 + Math.round((t - f) / 6048e5) + 1;
}
function sRng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function questDays(d) {                                    // 3 випадкові дні тижня, Пн=0..Нд=6
  const r = sRng(weekKey(d)), pool = [0, 1, 2, 3, 4, 5, 6], out = [];
  while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
function recordedQuest(ds) {
  return S.game.quests?.[ds] || (S.game.quest?.date === ds ? S.game.quest.taskId : null);
}
function questPool(ds) {
  // квест не дістається завданням, створеним цього ж дня — лише тим, що вже «живуть» з учора чи раніше.
  // якщо таких немає взагалі (перший день гри) — беремо всі, інакше механіка ніколи б не стартувала
  const ts = tasksFor(ds);
  const ripe = ts.filter(t => t.from && t.from < ds);
  return ripe.length ? ripe : ts;
}
function questPick(ds) {
  const ts = questPool(ds);
  const h = [...ds].reduce((a, c) => ((a * 31 + c.charCodeAt(0)) | 0), 7);
  return ts.length ? ts[Math.abs(h) % ts.length].id : null;
}
function questTaskOf(ds) {
  if (recordedQuest(ds)) return recordedQuest(ds);
  const d = new Date(ds + 'T12:00:00');
  if (!questDays(d).includes((d.getDay() + 6) % 7)) return null;
  return questPick(ds);
}
function questTaskId(pick) {
  const ds = fmtD(today());
  const g = S.game || {};
  if (!questDays(today()).includes((today().getDay() + 6) % 7)) return null;   // сьогодні не квестовий день
  const valid = id => id && S.tasks.some(t => t.id === id && taskOn(t, ds));
  if (g.quest && g.quest.date === ds) {
    if (valid(g.quest.taskId)) return g.quest.taskId;
    if (!pick) return null;
    // завдання було видалене або з'явились нові — переобираємо нижче
  } else if (!pick) return null;
  const nid = questPick(ds);
  if (g.quest && g.quest.date === ds && g.quest.taskId === nid) return nid;  // без змін — без save
  g.quests ||= {};
  if (g.quest?.taskId) g.quests[g.quest.date] = g.quest.taskId;
  g.quest = { date: ds, taskId: nid };
  g.quests[ds] = nid;
  save();
  return nid;
}

/* теми: 'light' | 'dark' | 'sand' — вибір зберігається у S.game.theme,
   кнопка 🎨 у хедері циклить по трьох */
const THEMES = ['light', 'dark', 'sand'];
/* захист від змішаних версій: якщо game.js старий/не довантажився — паузи нема, а не падіння */
const _paused = ds => (typeof pausedDay === "function") && pausedDay(ds);

const THEME_META = { light: ['🎨', 'світла', '#9aa79c'], dark: ['🌙', 'темна', '#161a1d'], sand: ['🏜', 'пісочна', '#c4b291'] };
function applyTheme() {
  const t = (S.game || {}).theme || 'light';
  document.body.classList.toggle('dark', t === 'dark');
  document.body.classList.toggle('sand', t === 'sand');
  const mc = document.querySelector('meta[name="theme-color"]');
  if (mc) mc.content = (THEME_META[t] || THEME_META.light)[2];
}

/* рівні категорій: XP = зароблені бали категорії за весь час (computeGame.catEarn).
   lvl = floor(√(xp/500)): р1 за 500, р2 за 2000, р3 за 4500… Кеш — на один рендер. */
let catLvCache = null;
function catLevel(cat) {
  if (!catLvCache) {
    const cg = typeof computeGame === 'function' ? computeGame() : { catEarn: {} };
    catLvCache = {};
    for (const k of Object.keys(CATS)) {
      const xp = Math.round(cg.catEarn[k] || 0);
      const lvl = Math.floor(Math.sqrt(xp / 500));
      catLvCache[k] = { lvl, xp, next: (lvl + 1) * (lvl + 1) * 500 };
    }
  }
  return catLvCache[cat] || { lvl: 0, xp: 0, next: 500 };
}

/* античит-вікна: редагувати можна лише останні 10 днів, дивитись назад — 30 днів,
   але не раніше дати початку гри (Нова гра / новий акаунт = відлік із сьогодні) */
const EDIT_BACK = 10, VIEW_BACK = 30;
const gameStart = () => (S.game && S.game.started) || Object.keys(S.log).sort()[0] || fmtD(today());
const backLimit = () => Math.min(VIEW_BACK, Math.max(0, -calendarOffset(gameStart())));
const canEditDay = ds => ds >= gameStart() && ds >= fmtD(addDays(today(), -EDIT_BACK));
const futureDay = ds => ds > fmtD(today());
function lockedDay(ds) {
  if (futureDay(ds)) {
    const msg = 'майбутні дні ще не настали — відмічати можна лише сьогодні й минулі дні';
    if (typeof gToast === 'function') gToast('⏳', 'День у майбутньому', msg); else uiAlert(msg);
    return true;
  }
  if (canEditDay(ds)) return false;
  const msg = `записи старші за ${EDIT_BACK} днів не редагуються`;
  if (typeof gToast === 'function') gToast('🔒', 'Заблоковано', msg); else uiAlert(msg);
  return true;
}
/* ---------- підбадьорюючі повідомлення ---------- */
const CHEER_EARLY = [
  ['😏', 'О, дивіться хто тут', 'хтось сьогодні трохи краща версія себе, ніж учора. Скролери тік-току нервово курять у кутку'],
  ['📝', 'Записано в протокол', '«громадянин/ка — молодець». Печатка поставлена, оскарженню не підлягає'],
  ['🙏', 'Твій майбутній я', 'щойно написав тобі листа з подякою. Одне слово: «дякую що тоді не забив»'],
  ['🤫', 'Тихенько, без фанфар', 'ти щойно став трохи сильнішим. Нікому не кажи — нехай буде сюрприз для всіх'],
  ['🥊', 'Раунд за тобою', 'звички не народжуються — їх виграють у бою. Лень програла цей раунд нокаутом'],
  ['🍀', '+1 до всього хорошого', 'до дисципліни, до самоповаги, до відчуття що день прожитий не дарма'],
  ['🎯', 'А міг же і не зробити', 'ніхто б не помітив. Але ти зробив — у цьому і вся різниця між «хочу» і «роблю»'],
  ['⚡', 'Маховик розкручується', 'перші оберти найважчі. Далі він крутитиме тебе сам — перевірено поколіннями'],
  ['🗳', 'Голос зараховано', 'кожне виконане завдання — це голос за людину, якою ти хочеш стати. Рахунок поки на твою користь'],
  ['🌊', 'Ефект хвилі', 'одна галочка здається дрібницею. Але хвилі складаються саме з таких дрібниць'],
  ['🐢', 'Повільно — це нормально', 'головне що вперед. Черепаха перемогла зайця не швидкістю, а тим що не зупинялась'],
  ['🎬', 'Монтажна склейка успіху', 'у фільмах це показують під музику за 30 секунд. У житті — ось так, по одній галочці. Ти в процесі'],
];
const CHEER_FULL = [
  'ВСЕ?! Серйозно — все?! Знімаю капелюха. А тепер марш відпочивати: навіть супергерої знімають плащ на ніч і нікого це не дивує',
  'День закритий як швейцарський годинник — цок, і все. Вечір офіційно твій: чай, диван, нуль докорів сумління. Заслужив',
  'Сто відсотків. Питань не маю. Одна вимога: не вигоріти, командоре. Марафонці не спринтують щодня — відпочинь сьогодні, щоб виграти завтра',
  'Ідеальне коло замкнулось. Але пам’ятай: м’язи ростуть не на тренуванні, а у сні. Так само і ти — відпочинок зараз продуктивніший за ще одне завдання',
  'Ти сьогодні зробив більше, ніж більшість людей за тиждень. Серйозно. Тепер найважливіше завдання дня: нічого не робити. Виконай його так само якісно',
];
let _cheeredFull = {};
function cheerOnDone(ds) {
  if (typeof gToast !== 'function') return;
  const g_ = typeof G === 'function' ? G() : null;              // втіха — не частіше разу на тиждень
  if (g_ && g_.cheerTs && Date.now() - g_.cheerTs < 7 * 864e5) return;
  if (g_) { g_.cheerTs = Date.now(); save(); }
  const todays = S.tasks.filter(t => taskOn(t, ds) && !t.until);
  const left = todays.filter(t => !(entry(ds, t.id) || {}).done).length;
  if (!left && todays.length) {
    if (_cheeredFull[ds]) return;
    _cheeredFull[ds] = 1;
    gToast('🏆', 'День закритий повністю!', CHEER_FULL[(Math.random() * CHEER_FULL.length) | 0]);
    return;
  }
  // перші 7 днів користування — випадкові підбадьорення (не на кожне, щоб не набридало)
  const dayN = -calendarOffset(gameStart());
  if (dayN <= 6 && Math.random() < 0.4) {
    const m = CHEER_EARLY[(Math.random() * CHEER_EARLY.length) | 0];
    gToast(m[0], m[1], m[2]);
  }
}

function toggleTask(dateStr, id, result) {
  if (lockedDay(dateStr)) return;
  const day = S.log[dateStr] || (S.log[dateStr] = {});
  const e = day[id] || (day[id] = {});
  e.done = !e.done;
  if (e.done) Object.assign(e, result, {fail:false});
  else { delete e.rating; delete e.diff; delete e.value; }
  e.ts = e.done ? Date.now() : null;
  save(); render();
  if (e.done && dateStr === fmtD(today())) cheerOnDone(dateStr);
}
/* серія послідовних ✕-провалів завдання на запланованих днях (до 15 днів назад від ds) */
function failRun(t, ds) {
  let n = 0;
  for (let i = 0; i < 15; i++) {
    const d2 = fmtD(addDays(new Date(ds + 'T12:00:00'), -i));
    if (!taskOn(t, d2)) continue;
    const e = entry(d2, t.id);
    if (e && e.fail) n++;
    else break;
  }
  return n;
}
/* серія запланованих днів поспіль з виконанням; незаплановані дні і паузи пропускаються */
function taskStreak(t, ds) {
  let n = 0;
  for (let i = 0; i < 366; i++) {
    const d2 = fmtD(addDays(new Date(ds + 'T12:00:00'), -i));
    if (!taskOn(t, d2)) continue;
    if (typeof pausedDay === 'function' && _paused(d2)) continue;
    const e = entry(d2, t.id);
    if (e && e.done) n++;
    else break;
  }
  return n;
}
function toggleFail(dateStr, id) {
  if (lockedDay(dateStr)) return;
  const day = S.log[dateStr] || (S.log[dateStr] = {});
  const e = day[id] || (day[id] = {});
  e.fail = !e.fail;
  if (e.fail) {
    Object.assign(e, {done:false, ts:Date.now(), rating:1, diff:10});
    delete e.value;
  } else { e.ts = null; delete e.rating; delete e.diff; }
  save(); render();
}
function setMetric(dateStr, id, val) {
  if (lockedDay(dateStr)) return;
  const day = S.log[dateStr] || (S.log[dateStr] = {});
  const e = day[id] || (day[id] = {});
  e.value = val === '' ? null : Math.max(0, Number(val) || 0);
  if (e.value > 0 && !e.done) { e.done = true; e.fail = false; e.ts = Date.now(); }
  save();
}
const fmtDur = m => { const h = Math.floor(m / 60), mm = m % 60; return h ? `${h}г ${mm}хв` : `${mm}хв`; };
function daysLabel(t) {
  if (t.date) return 'разово · ' + t.date.split('-').reverse().join('.');
  if (t.mdays && t.mdays.length) return 'щомісяця: ' + t.mdays.slice().sort((a, b) => a - b).join(', ');
  return t.days.length === 7 ? 'щодня' : t.days.map(i => DAYS[i]).join(', ');
}
function catStyle(c) { return `background:${CATS[c]?.c || '#eee'}`; }
const fmtNum = x => (+x).toLocaleString('uk-UA', { maximumFractionDigits: 1 });
const fmtSize = s => s > 1048576 ? (s / 1048576).toFixed(1) + ' МБ' : s > 1024 ? Math.round(s / 1024) + ' КБ' : s + ' Б';
function metricCalc(t, total) {
  const c = t.metric?.conv;
  if (!c) return [];
  if (c.type === 'fuel') {
    const l = total * c.rate / 100;
    return [`≈ ${fmtNum(l)} л палива`, `≈ ${fmtNum(l * c.price)} грн витрачено`];
  }
  if (c.type === 'coef') return [`≈ ${fmtNum(total * c.k)} ${c.result || ''}`];
  return [];
}

/* ================= навігація ================= */
const TABS = [
  ['today','Сьогодні','M4 5h16v15H4z M8 3v4m8-4v4M8 13l3 3 5-5'],
  ['cal','Календар','M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 14h1m5 0h1m-7 3h1'],
  ['stats','Статистика','M4 4v16h16M9 16v-5m5 5V5m5 11V9'],
  ['misc','Органайзер','M3 6h7l2 2h9v12H3zM3 11h18'],
  ['hero','Герой','M12 3l8 3v6q0 5-8 9-8-4-8-9V6zM8 13l4-4 4 4'],
  ['awards','Нагороди','M7 4h10v6a5 5 0 0 1-10 0zM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 0h8'],
  ['quotes','Цитати','M3 5h18v12H10l-5 4v-4H3zM8 10h8m-8 3h5'],
  ['guide','Довідник','M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14'],
  ['support','Підтримка','M12 21C7 16.5 3 13 3 8.8 3 6 5 4 7.5 4c1.7 0 3.3.9 4.5 2.6C13.2 4.9 14.8 4 16.5 4 19 4 21 6 21 8.8c0 4.2-4 7.7-9 12.2z']
];
const mobileNav = matchMedia('(max-width:760px)');
const defaultTabs = ['today','hero','stats','misc'];
function primaryTabs() {
  const ids = S.game.mobileTabs;
  return Array.isArray(ids) && ids.length === 4 && new Set(ids).size === 4 &&
    ids.every(id => TABS.some(([k]) => k === id)) ? ids : defaultTabs;
}
function navSettings() {
  const ids = primaryTabs();
  return `<p class="muted">Обери чотири вкладки зліва направо. Якщо вкладка вже на панелі, вони поміняються місцями.</p>
    ${ids.map((id, i) => `<label class="nav-slot"><b>${i+1}</b><select data-slot="${i}" aria-label="Вкладка ${i+1}">
      ${TABS.map(([k, name]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${name}</option>`).join('')}
    </select></label>`).join('')}
    <p class="muted">У «Ще»: ${TABS.filter(([k]) => !ids.includes(k)).map(t => t[1]).join(', ')}.</p>`;
}
document.addEventListener('change', e => {
  if (e.target.matches('#qNotifTime')) {
    const qn = (S.game.qNotif = S.game.qNotif || {});
    qn.time = e.target.value || '09:00';
    if (!qn.on) { qn.on = true; }   // встановив час — логічно одразу вмикаємо
    if (typeof Notification !== 'undefined' && Notification.permission === 'default')
      Notification.requestPermission();
    save();
    return;
  }
  if (!e.target.matches('#accNavBody select[data-slot]')) return;
  const ids = [...primaryTabs()], slot = +e.target.dataset.slot, next = e.target.value;
  const old = ids.indexOf(next);
  if (old !== -1) ids[old] = ids[slot];
  ids[slot] = next;
  S.game.mobileTabs = ids;
  save();
  renderSections();
  const body = document.getElementById('accNavBody');
  body.innerHTML = navSettings();
  body.querySelector(`[data-slot="${slot}"]`).focus({preventScroll:true});
});
mobileNav.addEventListener('change', () => { if (ACC.current && appReady) renderSections(); });
function renderSections() {
  const nav = document.getElementById('mainNav');
  const ids = mobileNav.matches ? primaryTabs() : TABS.slice(0,4).map(t => t[0]);
  const tabs = [...ids.map(id => TABS.find(([k]) => k === id)), ...TABS.filter(([k]) => !ids.includes(k))];
  /* «Ще» світиться лише коли активної вкладки справді немає на панелі — на десктопі видно всі */
  const secondary = mobileNav.matches && !ids.includes(S.ui.tab);
  const buttons = tabs.map(([id, label, path], i) => {
    const active = S.ui.tab === id;
    const news = id === 'hero' && Object.keys(S.game.achNew || {}).length;
    if (active) document.querySelector('.hero-title').textContent = id === 'today' ? 'Огляд дня' : label;
    return `<button class="pill${active ? ' active' : ''}${i > 3 ? ' secondary' : ''}" data-action="tab" data-tab="${id}" ${active ? 'aria-current="page"' : ''}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}${news ? '<i class="nav-dot"></i>' : ''}</button>`;
  });
  const html = buttons.join('') + `<button class="pill more${secondary ? ' active' : ''}" data-action="more" aria-haspopup="dialog" aria-controls="moreDialog">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.1m6.9 0h.1m6.9 0h.1" stroke-width="4"/></svg>Ще</button>`;
  if (nav._h === html) return;
  const focused = nav.contains(document.activeElement);
  nav.innerHTML = nav._h = html;
  /* дублювати вкладки в «Ще» треба лише на мобільному, де вони не влазять на панель;
     на десктопі/планшеті всі видно — меню лишає тільки профіль, тему, синхронізацію тощо */
  document.getElementById('moreTabs').innerHTML = mobileNav.matches ? buttons.slice(4).join('') : '';
  if (focused) nav.querySelector('.active:not(.secondary), .active.secondary')?.focus({preventScroll:true});
}

/* звання не знижується: найвище досягнуте у кожному році зберігається у S.game.rankBest
   у форматі мапи { рік: idx } — тоді новий рік чесно починає з нуля, а не наслідує
   довічний максимум. Обгортаємо rankInfo() з game.js — усі вигляди (бейдж, стрічка,
   герой, досягнення) автоматично бачать не нижче досягнутого. */
function rankBestOf(y) {
  const rb = G().rankBest;
  return typeof rb === 'number' ? rb : (rb && rb[y]) || 0;
}
function ensureRankPatch() {
  if (typeof rankInfo !== 'function' || rankInfo._best) return;
  const orig = rankInfo;
  const patched = function (y, cm) {
    const r = orig.apply(this, arguments);
    try {
      const yNow = new Date().getFullYear();
      if (y == null || y === yNow) {
        const g = G();
        if (typeof g.rankBest === 'number') {           // міграція зі старого довічного числа:
          const n = g.rankBest; g.rankBest = {};        // усередині року me лише росте, тож значення
          g.rankBest[yNow] = Math.min(n, r.idx);        // вище поточного перерахунку — застаріле
        } else g.rankBest = g.rankBest || {};
        const best = g.rankBest[yNow] || 0;
        if (r.idx > best) g.rankBest[yNow] = r.idx;
        else if (r.idx < best) r.idx = best;
      }
    } catch (e) {}
    return r;
  };
  patched._best = true;
  rankInfo = patched;
}
/* дзеркало профілю: фото/ім'я героя з S.game → ACC.profile (екран входу й «Акаунт» читають profile.*).
   clearPhoto=true — при явному видаленні фото героя чистимо і в профілі */
const syncAccProfile = (clearPhoto = false) => {
  const a = ACC.accounts[ACC.current];
  if (!a || !a.profile) return;
  a.profile.name = (S.game && S.game.name) || a.profile.name;
  if ((S.game && S.game.photo) || clearPhoto) a.profile.photo = (S.game && S.game.photo) || null;
};
/* ================= програмні діалоги — замість нативних confirm/alert/prompt ================= */
let _dlgRes = null;
const _dlgShow = (html, focusId) => new Promise(res => {
  _dlgRes = res;
  document.getElementById('dlgBox').innerHTML = html;
  document.getElementById('dlgBackdrop').hidden = false;
  const f = (focusId && document.getElementById(focusId)) ||
            document.querySelector('#dlgBox input') || document.querySelector('#dlgBox .btn:not(.ghost)');
  if (f) f.focus();
});
const _dlgDone = v => {
  document.getElementById('dlgBackdrop').hidden = true;
  const r = _dlgRes; _dlgRes = null;
  if (r) r(v);
};
const uiAlert = (msg, title = 'Увага') =>
  _dlgShow(`<h3>${esc(title)}</h3><div class="dlg-msg">${esc(msg)}</div>
    <div class="modal-actions"><button class="btn" data-dlg="ok">OK</button></div>`).then(() => true);
const uiConfirm = (msg, { ok = 'Так', cancel = 'Скасувати', danger = false, title = 'Підтвердження' } = {}) =>
  _dlgShow(`<h3>${esc(title)}</h3><div class="dlg-msg">${esc(msg)}</div>
    <div class="modal-actions"><button class="btn ghost" data-dlg="no">${esc(cancel)}</button>
      <button class="btn ${danger ? 'danger' : ''}" data-dlg="ok">${esc(ok)}</button></div>`)
    .then(v => v === true);
const uiPrompt = (msg, def = '', title = 'Введення') =>
  _dlgShow(`<h3>${esc(title)}</h3><div class="dlg-msg" style="margin-bottom:12px">${esc(msg)}</div>
    <input type="text" id="dlgIn" class="acc-in" value="${esc(def)}" autocomplete="off" spellcheck="false">
    <div class="modal-actions"><button class="btn ghost" data-dlg="no">Скасувати</button>
      <button class="btn" data-dlg="ok">OK</button></div>`, 'dlgIn').then(v => v);

const persistAcc = (candidate = ACC) => {
  if (_saveTimer) _saveNow();
  const importing = candidate !== ACC;
  if (importing && localSaveFailed) return false;
  candidate.updatedAt = Math.max(Date.now(), (ACC.updatedAt || 0) + 1);
  const json = JSON.stringify(candidate);
  if (hasPy()) { lastSaved = json; try { window.pywebview.api.save(json); } catch {} }
  else if (!storeSnapshot(json, importing)) return false;
  ACC = candidate;
  if (typeof cloudPush === 'function') cloudPush();
  return true;
};

function renderNav() {
  ensureRankPatch();
  applyTheme();
  if (typeof bonusInit === 'function') bonusInit();   // нараховує 7 бонусів на місяць
  questTaskId(true);                                // квест дня — до score() нижче
  const tb = document.getElementById('themeBtn');
  if (tb) {
    const tm = THEME_META[S.game.theme] || THEME_META.light;
    tb.innerHTML = `<span class="mr-ic">${tm[0]}</span><span class="mr-t">Тема: ${tm[1]}</span>`;
    tb.title = `Тема: ${tm[1]} — натисни для наступної`;
  }
  const rb = document.getElementById('rankBadge');
  if (rb && typeof rankInfo === 'function') {
    const rk = rankInfo(), col = rankColor(rk.idx);
    if (!rb.firstElementChild || rb._rank !== rk.idx || rb._color !== col) {
      rb._rank = rk.idx;
      rb._color = col;
      const chev = rankInsignia(rk.idx);
      rb.innerHTML = `<svg width="70" height="96" viewBox="0 0 70 96">
        <rect x="3" y="3" width="64" height="90" rx="9" fill="#232b1e" stroke="${col}" stroke-width="2"/>${chev}</svg>
      <span class="rank-name" style="color:${col}">${rankOf(rk.idx)}</span>
      <span class="rank-grp">${GROUP_N[RANK_G(rk.idx)]}</span>`;
    }
  }
  renderSections();
  const d = today();
  document.getElementById('heroDate').textContent = fmtDateLong(d);
  const ds = fmtD(d);
  const sc = score(ds);
  const fails = tasksFor(ds).filter(t => entry(ds, t.id)?.fail).length;
  document.getElementById('heroSub').textContent = sc.n
    ? `Виконано ${sc.done}/${sc.n} · ${sc.pct}%${fails ? ` · Пропущено ${fails}` : ''}`
    : 'На сьогодні завдань немає';
}

/* ================= вигляд: СЬОГОДНІ ================= */
function ringSVG(pct) {
  const r = 64, C = 2 * Math.PI * r;
  const off = C * (1 - Math.max(0, Math.min(pct, 100)) / 100);
  return `<div class="ring">
    <svg width="150" height="150" viewBox="0 0 150 150">
      <circle cx="75" cy="75" r="${r}" fill="none" style="stroke:var(--ring-trk,#e8ebe2)" stroke-width="13"/>
      <circle cx="75" cy="75" r="${r}" fill="none" style="stroke:${pct >= 80 ? '#a9c83a' : 'var(--ring-ink,#1b2018)'}"
        stroke-width="13" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off}"/>
    </svg>
    <div class="ring-val"><div><b>${pct}%</b><br><span>продуктивність</span></div></div>
  </div>`;
}

function relDay(d) {
  const off = calendarOffset(fmtD(d));
  if (off === 0) return 'сьогодні';
  if (off === -1) return 'вчора';
  if (off === 1) return 'завтра';
  return `${DAYS_FULL[dayIdx(d)].toLowerCase()}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function vToday() {
  const sel = addDays(today(), S.ui.dayOffset || 0);
  const ds = fmtD(sel);
  const ts = tasksFor(ds);
  const sc = score(ds);
  const qid = recordedQuest(ds);
  const qTask = qid ? S.tasks.find(t => t.id === qid) : null;

  const timeline = ts
    .map(t => ({ t, e: entry(ds, t.id) }))
    .filter(x => (x.e?.done || x.e?.fail) && x.e.ts)
    .sort((a, b) => a.e.ts - b.e.ts)
    .map(({ t, e }) => {
      const d = new Date(e.ts);
      return `<li class="t-item ${e.fail ? 'failed' : ''}"><i class="t-dot"></i>
        <div class="t-time">${pad(d.getHours())}:${pad(d.getMinutes())}</div>
        <div class="t-name">${esc(t.name)}</div>
        <div class="t-sub">${e.fail
          ? `<span style="color:#b04030;font-weight:600">не виконано</span>`
          : `+<span class="t-pts">${t.w}</span> балів${e.value != null ? ` · ${e.value} ${esc(t.metric?.unit || '')}` : ''}`}</div>
      </li>`;
    }).join('') ||
    `<li class="t-item dim"><i class="t-dot"></i><div class="t-name" style="color:var(--muted)">Поки що нічого не відмічено</div></li>`;

  const estTot = ts.reduce((a, t) => a + (t.est || 0), 0);
  const PRION = ['', 'низький', 'середній', 'важливий', 'дуже важливий', 'критичний'];
  const pastDay = ds < fmtD(today());
  const futDay = futureDay(ds);
  const rows = ts.filter(t => !(hideDone && entry(ds, t.id)?.done)).map(t => {
    const e = entry(ds, t.id);
    const done = !!e?.done;
    const fail = !!e?.fail;
    const pzMiss = pastDay && !done && !fail && _paused(ds);   // на паузі — не «пропущено», а ніжна пауза
    const missed = pastDay && !done && !fail && !pzMiss;
    const dl = dreamOfTask(t.id);
    const isQ = qid === t.id;
    const cl = catLevel(t.cat);
    const fr = failRun(t, ds);
    const tsk = taskStreak(t, ds);
    return `<tr class="${done ? 'row-done' : ''} ${fail ? 'row-fail' : ''} ${missed ? 'row-missed' : ''}${e?.done && (!e.rating || !e.diff) ? ' row-nr' : ''}${dl ? ' row-dream' : ''}${isQ ? ' row-quest' : ''}${t.until ? ' row-arch' : ''}" data-drag="${t.id}">
      <td class="grip-td"><span class="grip" draggable="true" data-drag="${t.id}" title="тягни, щоб змінити порядок">⋮⋮</span></td>
      <td><div class="cell-btns">
        <button class="check ${done ? 'on' : ''}${futDay ? ' fut' : ''}" data-action="toggle" aria-pressed="${!!done}" aria-label="Виконано: ${esc(t.name)}" data-date="${ds}" data-id="${t.id}" title="${futDay ? 'день ще не настав' : 'виконано'}">✓</button>
        <button class="check x ${fail ? 'fail-on' : ''}${futDay ? ' fut' : ''}" data-action="fail" data-date="${ds}" data-id="${t.id}" title="${futDay ? 'день ще не настав' : 'не виконано'}">✕</button>
        <button class="check tmr" data-action="timer-start" data-id="${t.id}" title="таймер / помодоро під задачу">⏱</button>
      </div></td>
      <td class="task-name"><span class="nm-click" data-action="task-menu" data-date="${ds}" data-id="${t.id}">${(t.prio || 3) !== 3 ? `<i class="p-chip p${t.prio || 3}" title="${PRION[t.prio || 3]} пріоритет">${t.prio || 3}</i>` : ''}<span class="nm-text">${esc(t.name)}</span>${dl ? `<i class="dl-chip" title="пов'язано з мрією «${esc(dl.title)}» — виконання дає +10% ваги">🔗 мрія</i>` : ''}${isQ ? '<i class="q-chip" title="квест дня — виконання дає ×2 бали">⚔ квест ×2</i>' : ''}${e?.note ? '<i class="note-ind">🗒</i>' : ''}${t.time ? ` <i class="tm-chip">${t.time}</i>` : ''}${t.est ? ` <i class="est-chip">~${fmtDur(t.est)}</i>` : ''}${missed ? ' <i class="miss-chip">пропущено</i>' : ''}${pzMiss ? ' <i class="pz-chip" title="день на паузі — не страшно, такі завдання дають день мінімум на 50%">⏸ пауза</i>' : ''}${t.until ? ' <i class="miss-chip" title="архівне — більше не планується">архів</i>' : ''}${e?.done && (!e.rating || !e.diff) ? ` <i class="warn-chip" title="немає ${!e.rating ? 'оцінки' : ''}${!e.rating && !e.diff ? ' і ' : ''}${!e.diff ? 'складності' : ''} — натисни ✓ і дозаповни">!</i>` : ''}${fr >= 3 ? ` <i class="warn-chip" title="✕ провалено ${fr} разів поспіль — зверни увагу">⚠</i>` : ''}${tsk >= 2 ? ` <i class="st-chip" title="серія: ${tsk} запланованих днів поспіль виконано">🔥${tsk}</i>` : ''}</span></td>
      <td><span class="cat-chip" style="${catStyle(t.cat)}">${CATS[t.cat]?.n || 'Інше'}</span><i class="clvl" title="рівень категорії · ${fmtNum(cl.xp)} XP">р${cl.lvl}</i></td>
      <td>${done ? (() => { const r = e.rating || 10, tm = t.w * 10 + (t.prio || 3) * 10, earned = tm * r / 10 * (dl ? 1.1 : 1) * (isQ ? 2 : 1);
            const bonus = (sc.bmap && sc.bmap[t.id]) || 0;
               return `<span class="w-badge xp" title="принесло +${Math.round(earned)}% дня${bonus ? ` +${bonus}% бонус` : ''}${isQ ? ' · квест ×2' : ''}">+${Math.round(earned)}%${bonus ? `<i class="bn">+${bonus}</i>` : ''}</span>`; })()
            : fail ? `<span class="w-badge fb" title="штраф за ${ts.slice(0, ts.indexOf(t) + 1).filter(x => entry(ds, x.id)?.fail).length}-й провал">−${Math.min(3, 0.5 + ts.slice(0, ts.indexOf(t) + 1).filter(x => entry(ds, x.id)?.fail).length * 0.5)}%</span>`
                 : `<span class="w-badge" title="максимум завдання">${t.w * 10 + (t.prio || 3) * 10}%</span>`}</td>
      <td>${t.metric && e?.value != null ? `<span class="muted" title="результат">${e.value} ${esc(t.metric.unit)}</span>` : ''}
        ${S.timer && S.timer.taskId === t.id ? `<span class="tmr-row" title="таймер цієї задачі — ✕ щоб зупинити"><i class="tmr-cnt" data-tmrrow>--:--</i><b data-action="timer-stop" title="зупинити таймер">✕</b></span>` : ''}</td>
    </tr>`;
  }).join('');

  /* тимчасові справи: свої (ds) — блакитні; невиконані минулі — фіолетові «прострочено».
     Без балів і оцінок — лише ✓/✕ */
  const tempRows = (S.temp || [])
    .filter(t => (t.date || ds) === ds || (!t.done && !t.fail && (t.date || ds) < ds))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    .map(t => {
      const overdue = !t.done && !t.fail && (t.date || ds) < ds;
      return `<tr class="row-temp${overdue ? ' row-overdue' : ''}${t.done ? ' row-done' : ''}">
      <td class="grip-td"></td>
      <td><div class="cell-btns">
        <button class="check ${t.done ? 'on' : ''}" data-action="temp-done" data-id="${t.id}" title="виконано">✓</button>
        <button class="check x ${t.fail ? 'fail-on' : ''}" data-action="temp-fail" data-id="${t.id}" title="не виконано">✕</button>
      </div></td>
      <td class="task-name">${t.time ? `<i class="tm-chip">${t.time}</i>` : ''}${esc(t.text)} <i class="tmp-chip" title="тимчасова справа — не впливає на статистику продуктивності">⏰ справа</i></td>
      <td><span class="cat-chip" style="${overdue ? 'background:#e2d8f8' : 'background:#c9e8f7'}">${overdue ? 'Прострочено' : 'Справа'}</span></td>
      <td>${t.done ? '<span class="w-badge xp" title="справа виконана">✓</span>'
            : t.fail ? '<span class="w-badge fb" title="справа не виконана">✕</span>'
            : overdue ? '<span class="w-badge fb" title="перенесено з минулого дня">простроч.</span>'
            : `<span class="w-badge" style="background:#c9e8f7;color:#1a4a63" title="заплановано на сьогодні">${t.time || '—'}</span>`}</td>
      <td></td>
    </tr>`;
    }).join('');

  return `<section class="grid-today">
    <div class="today-col">
      <div class="act-split">
        <div class="add-wrap">
          <button class="btn lime act-btn" data-action="add-menu" aria-controls="addMenu" aria-haspopup="dialog">＋ Додати</button>
        </div>
        <button class="btn ghost act-btn" data-action="tmgr-open">Мої завдання</button>
      </div>
      <div class="card card-prod">
        <div class="card-label">Продуктивність дня</div>
      <div class="progress-wrap">
        ${ringSVG(sc.pct)}
        <div class="stat-row">
          <div class="s-item"><div class="s-num">${sc.done} / ${sc.n}</div><div class="s-cap">завдань виконано</div></div>
          <div class="s-item"><div class="s-num">${Math.round(sc.got)} / ${Math.round(sc.tot)}</div><div class="s-cap">балів зібрано</div></div>
          <div class="s-item"><div class="s-num">${(() => { const si = (typeof streakInfo === 'function') ? streakInfo() : { n: streakDays(), shields: 0 };
            return `${si.n}${si.shields ? ` <i class="sh-n" title="щит серії: прощає провалений день — 1 за кожні 7 днів серії">🛡${si.shields}</i>` : ''}`; })()}</div><div class="s-cap">днів поспіль ≥ 80%</div></div>
          <div class="s-item"><div class="s-num">${estTot ? fmtDur(estTot) : '—'}</div><div class="s-cap">план дня, хв</div></div>
        </div>
      </div>
      <div class="muted" style="text-align:center;font-size:11px;margin-top:2px">база ${sc.maxPct}% · з бонусами до ${sc.potPct}%</div>
    </div>
    </div>
    <div class="card card-tasks">
      <div class="card-head"><h3>Завдання · ${relDay(sel)}${_paused(ds) ? ' <i class="pz-tag">⏸ пауза</i>' : ''}</h3>
        <div class="week-nav">
          <button class="btn ghost sm${_paused(ds) ? ' on' : ''}" data-action="pause" title="відпустка / хвороба — день не рахується"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg></button>
          <button class="btn ghost sm${hideDone ? ' on' : ''}" data-action="hide-done" title="${hideDone ? 'показати виконані' : 'сховати виконані'}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-3px"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg></button>
          <button class="nav-btn" data-action="day-prev" title="${(S.ui.dayOffset || 0) <= -backLimit() ? 'дальше — початок гри' : 'попередній день'}" ${(S.ui.dayOffset || 0) <= -backLimit() ? 'disabled style="opacity:.35;cursor:default"' : ''}>‹</button>
          <span class="dp-wrap"><input type="date" class="date-in" id="dayPicker" value="${ds}" min="${fmtD(addDays(today(), -backLimit()))}"><span class="dp-label">${+ds.slice(8)} ${MONTHS_S[+ds.slice(5, 7) - 1].toLowerCase()}.</span></span>
          <button class="btn ghost sm" data-action="day-now" title="повернутись на сьогодні">◎</button>
          <button class="nav-btn" data-action="day-next" title="наступний день">›</button>
        </div></div>
      <table class="task-table">
        <thead><tr><th></th><th></th><th>Завдання</th><th>Категорія</th><th>Вага</th><th></th></tr></thead>
        <tbody>${(rows + tempRows) || ((S.tasks.length || matchMedia('(max-width:760px)').matches || (typeof G === 'function' && G().onboard))
          ? `<tr><td colspan="6" class="empty-td"><div class="empty-tasks">
            <div class="et-t">${hideDone && ts.length ? 'Виконані завдання приховано' : 'На цей день завдань немає'}</div>
            <button class="btn lime" data-action="add">✅ Додати завдання</button>
            <div class="et-hint">Завдання дають бали, а разові справи працюють як нагадування.</div>
          </div></td></tr>`
          : `<tr><td colspan="6" class="demo-td"><div class="demo-box" id="demoBox">
              <div class="demo-tag">приклад — так виглядатиме твій день</div>
              <div class="demo-input"><span id="demoType"></span><i class="demo-caret"></i><span class="demo-plus">＋</span></div>
              <div class="demo-row" id="demoRow" hidden>
                <span class="demo-grip">⠿</span>
                <span class="demo-acts"><i class="demo-act" id="demoCheck">✓</i><i class="demo-act no">✕</i><i class="demo-act">⏱</i></span>
                <span class="demo-name" id="demoName"></span>
                <span class="demo-chip">Дисципліна</span>
                <span class="demo-w">80%</span>
              </div>
            </div></td></tr>`)}</tbody>
      </table>
      <div class="quick-temp">
        <input type="text" id="qtText" maxlength="140" placeholder="разова справа на ${relDay(sel).toLowerCase()}…">
        <input type="time" id="qtTime" title="час (необов'язково — з часом справа спрацює будильником)">
        <button class="btn sm" data-action="qt-add">Додати справу</button>
      </div>
    </div>
    <div class="card card-flow">
      <div class="card-head"><h3>Хід дня</h3><span class="muted">${relDay(sel)}</span></div>
      ${qTask ? `<div class="quest-line">⚔ <b>Квест дня:</b> ${esc(qTask.name)} <span class="muted">— ×2 бали за виконання</span></div>`
        : (S.ui.tab === 'today' && !S.ui.dayOffset ? `<div class="muted" style="font-size:11.5px;margin-bottom:8px">⚔ квести цього тижня: ${questDays(today()).sort().map(d => ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'][d]).join(' · ')}</div>` : '')}
      ${(() => { const fm = (S.game?.focus || {})[ds] || 0, fn = (S.game?.focusSes || {})[ds] || 0;
        return fm ? `<div class="focus-line">🍅 <b>Фокус${ds === fmtD(today()) ? ' сьогодні' : ''}:</b> ${fmtDur(fm)} <span class="muted">(${fn} сесій)</span></div>` : ''; })()}
      <ul class="timeline">${timeline}</ul>
    </div>
  </section>`;
}

/* ---------------- привітання дня + підсумок тижня (нд) ---------------- */
function dayBrief(sel) {
  if (fmtD(sel) !== fmtD(today()) || S.ui.dayOffset) return '';
  const now = new Date(), h = now.getHours();
  const greet = h < 5 ? '🌙 Доброї ночі' : h < 12 ? '🌅 Доброго ранку' : h < 18 ? '☀️ Доброго дня' : '🌆 Доброго вечора';
  const ds = fmtD(today());
  const left = tasksFor(ds).filter(t => { const e = entry(ds, t.id); return !e?.done && !e?.fail; }).length;
  const tLeft = (S.temp || []).filter(t => (t.date || ds) === ds && !t.done && !t.fail).length;
  const si = (typeof streakInfo === 'function') ? streakInfo() : { n: streakDays(), shields: 0 };
  const fm = (S.game?.focus || {})[ds] || 0;
  const parts = [greet + '!',
    left ? `${left} завдань попереду` : (tasksFor(ds).length ? 'усі завдання закриті 💪' : 'плануй день'),
    tLeft ? `${tLeft} справ` : null,
    si.n ? `серія ${si.n} дн.${si.shields ? ` · 🛡${si.shields}` : ''}` : null,
    fm ? `фокус ${fmtDur(fm)}` : null].filter(Boolean);
  /* у неділю — рядок підсумку тижня (клік відкриває повне рев'ю) */
  let wk = '';
  if (now.getDay() === 0 && typeof weekReviewData === 'function') {
    try {
      const w = weekReviewData(mondayOf(today()));
      if (w.avg != null) wk = `<span class="db-wk" data-action="wr-open" title="відкрити підсумок тижня">📅 тиждень: <b>${w.avg}%</b> сер. · <b>${w.stB}</b> дн. ≥80%${w.best ? ` · найкращий — ${DAYS_FULL[dayIdx(w.best.d)].toLowerCase()}` : ''} →</span>`;
    } catch (e) {}
  }
  return `<div class="day-brief"><span class="db-main"><b>${esc(parts[0])}</b> ${esc(parts.slice(1).join(' · '))}</span>${wk}</div>`;
}


/* ---------------- сповіщення браузера для справ з часом ---------------- */
function maybeAskNotif(time) {
  try {
    if (!time) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'default')
      Notification.requestPermission();
  } catch (e) {}
}
function fireNotif(t) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
    new Notification(`⏰ ${t.time} — ${t.text}`, { body: 'Трекер дня · настав час справи' });
  } catch (e) {}
}

/* ---------------- календар-дашборд: тиждень/місяць + деталі дня ---------------- */
function dayCalCell(ds, mini) {
  const sc = score(ds), d = new Date(ds + 'T12:00:00');
  const isT = ds === fmtD(today()), pz = _paused(ds);
  const fut0 = ds > fmtD(today()) && !sc.done;   // майбутній день ще не початий — нейтральний, не «провалений»
  const st = pz ? ' pz' : !sc.n || fut0 ? '' : sc.pct >= 80 ? ' good' : sc.pct >= 50 ? ' mid' : ' bad';
  const tempN = (S.temp || []).filter(t => (t.date || ds) === ds).length;
  return `<div class="dc-day${st}${isT ? ' today' : ''}${mini ? ' mini' : ''}"
    title="${relDay(d)}${sc.n ? ` — ${sc.pct}% · ${sc.done}/${sc.n} завдань` : ' — без завдань'}${pz ? ' · пауза' : ''}">
    <div class="dc-dow">${DAYS[dayIdx(d)]}</div>
    <div class="dc-num">${+ds.slice(8)}</div>
    <div class="dc-info">${pz ? '⏸' : fut0 ? '—' : sc.n ? sc.pct + '%' : '—'}</div>
    ${mini ? '' : `<div class="dc-sub">${sc.n ? `${sc.done}/${sc.n} завд.` : ''}${tempN ? ` ⏰${tempN}` : ''}</div>`}
    <div class="dc-bar"><i style="width:${pz || !sc.n ? 0 : sc.pct}%"></i></div>
  </div>`;
}
function weekCalHtml(monday) {
  return `<div class="dc-week">${Array.from({ length: 7 }, (_, i) => dayCalCell(fmtD(addDays(monday, i)))).join('')}</div>`;
}
function monthCalHtml(y, m) {
  const dim = new Date(y, m + 1, 0).getDate();
  const off = dayIdx(new Date(y, m, 1));
  const cells = [];
  for (let i = 0; i < off; i++) cells.push('<span class="dc-gap"></span>');
  for (let d = 1; d <= dim; d++) cells.push(dayCalCell(fmtD(new Date(y, m, d)), true));
  return `<div class="dc-dow-row">${DAYS.map(w => `<span class="dc-dow-h">${w}</span>`).join('')}</div>
    <div class="dc-month">${cells.join('')}</div>`;
}
/* спливаючий тижневий календар — раз на запуск програми */
function openWeekCal() {
  const mon = mondayOf(today()), end = addDays(mon, 6);
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  m.innerHTML = `<h3>📅 Твій тиждень · ${mon.getDate()}.${pad(mon.getMonth() + 1)} – ${end.getDate()}.${pad(end.getMonth() + 1)}</h3>
    <div class="muted" style="margin:-6px 0 12px">% = продуктивність дня · клік по дню — деталі і планування</div>
    ${weekCalHtml(mon)}
    <div class="modal-actions"><button class="btn" data-action="close-modal">Готово</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}
let dayCalShown = false;   // раз на запуск програми
function maybeDayCal() {
  try {
    if (!ACC.current || dayCalShown) return;
    if (window.innerWidth <= 760) return;                          // на мобільному — лише через вкладку «Календар»
    if (!document.getElementById('modalBackdrop').hidden) return;   // перечекає закриття іншої модалки
    const g_ = typeof G === 'function' ? G() : null;
    if (g_ && g_.qdayDay === fmtD(today())) { dayCalShown = true; return; }   // сьогодні вже бачили — не блимати при кожному перезавантаженні
    dayCalShown = true;
    if (g_) { g_.qdayDay = fmtD(today()); save(); }
    setTimeout(() => {
      if (S.game !== g_ || S.ui.tab !== 'today' || document.querySelector('.modal-backdrop:not([hidden]),dialog[open],.acc-backdrop:not([hidden])')) return;
      if (typeof showQuoteDay === 'function') showQuoteDay(); else openWeekCal();
    }, 700);
  } catch (e) {}
}

/* ---------------- ознайомчий тур: авто на першому запуску, повтор — чип «▶ Тур» у Довіднику ---------------- */
const TOUR = [
  ['＋', 'Почни з однієї звички', 'Вибери <b>Додати → Завдання</b>. Наприклад, «Читати 10 хвилин». Задай дні повторення й збережи.', '[data-action="add-menu"]'],
  ['👉', 'Гортай убік!', 'Дуже важливо: розділи перемикаються <b>свайпом уліво-вправо</b> по екрану — так переходиш між Сьогодні, Героєм, Статистикою й Органайзером, не вдаючись до кнопок унизу.', '#mainNav'],
  ['✓', 'Відмічай виконане', 'Натисни квадрат біля завдання й оціни результат. Виконаний рядок стане зеленим. Натисни <b>назву завдання</b>, щоб відкрити інші дії.', '.card-tasks tbody tr:first-child'],
  ['⠿', 'Зміни порядок', 'Відкрий <b>Мої завдання</b>. Затисни ⠿ і перетягни рядок. Олівець відкриває назву, категорію та розклад.', '[data-action="tmgr-open"]'],
  ['📅', 'Керуй днем', 'Стрілки змінюють дату, <b>◎</b> повертає на сьогодні. Око ховає виконане, а <b>⏸</b> ставить дні на паузу без втрати серії.', '.card-tasks .week-nav'],
  ['🎯', 'Збирай серію', 'Кільце показує продуктивність дня. Набирай <b>80% або більше</b>, щоб продовжити серію. Кожні сім днів серії дають щит від одного пропуску. Тричі на тиждень буває <b>квест</b> — випадкове завдання дня з подвійними балами ⚔️.', '.card-prod .ring'],
  ['🎖', 'Стеж за героєм', 'Смуга показує звання, прогрес до наступного звання та форму за три дні. Натисни її, щоб побачити <b>рекорди й досягнення</b>.', '.gstrip'],
  ['🗂', 'Зазирни в органайзер', 'У <b>Справах</b> плануй разові нагадування без балів, у <b>Блокноті</b> записуй ідеї, а в <b>Мріях</b> відстежуй цілі. Усе це можна створити через «Додати».', '#mainNav'],
  ['☁', 'Де зберігається прогрес?', 'У меню <b>«Ще»</b> живе індикатор синхронізації: сіра крапка — дані на пристрої, зелена — у хмарі. Натисни її, щоб увійти через Google або повторити синхронізацію.', '[data-action="more"]'],
  ['❄', 'Маленький секрет', 'У нас сніг іде, навіть коли надворі його немає! Чим довше сидиш у програмі — тим більше насипає, а за годину може замести весь екран. Закрий і відкрий програму — і сніг розтане. Не подобається — вимкни в налаштуваннях профілю.', '#mainNav'],
  ['⚙', 'Налаштуй під себе', 'У меню <b>«Ще»</b> відкрий <b>Профіль і налаштування</b>: там фон верхньої панелі з готовими варіантами, тема, вкладки для телефона, час цитати дня, резервна копія й повтор цього навчання.', '[data-action="more"]'],
];
let _tourStep = 0;
/* модалка туру не повинна закривати підсвічений елемент — ставимо поруч: під ним, над ним чи збоку */
function tourModalPos(r) {
  const m = document.getElementById('modal');
  m.style.position = m.style.left = m.style.top = m.style.margin = '';
  if (!r) return;
  const M = 12;
  const mw = Math.min(430, innerWidth - 2 * M);
  const mh = Math.min(m.offsetHeight || 340, innerHeight - 2 * M);
  const fitsR = innerWidth - r.right >= mw + 2 * M;
  const fitsL = r.left >= mw + 2 * M;
  const fitsB = innerHeight - r.bottom >= mh + 2 * M;
  const fitsT = r.top >= mh + 2 * M;
  let left, top;
  if (fitsR) {                       // справа — найкраще для високих карток
    left = r.right + M;
    top = Math.min(Math.max(M, r.top + r.height / 2 - mh / 2), innerHeight - mh - M);
  } else if (fitsL) {                // зліва
    left = r.left - mw - M;
    top = Math.min(Math.max(M, r.top + r.height / 2 - mh / 2), innerHeight - mh - M);
  } else if (fitsB) {                // під елементом, притиснуте до його краю а не по центру екрана
    left = Math.min(Math.max(M, r.left), innerWidth - mw - M);
    top = r.bottom + M;
  } else if (fitsT) {                // над елементом
    left = Math.min(Math.max(M, r.left), innerWidth - mw - M);
    top = r.top - mh - M;
  } else {                           // елемент за великий — лівий нижній кут, щоб не закривати центр
    left = M;
    top = innerHeight - mh - M;
  }
  m.style.position = 'fixed';
  m.style.width = mw + 'px';   /* без явної ширини модалка лишалась min(480px,100%) — ширшою за розрахунок, вилазила за край і створювала горизонтальний скрол всієї апки */
  m.style.left = left + 'px'; m.style.top = Math.max(M, top) + 'px'; m.style.margin = '0';
}
let _tourEl = null;
function placeTour() {
  const el = _tourEl;
  if (!el || !document.contains(el)) return;
  let r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return;
  let d = document.querySelector('.tour-spot');
  if (!d) { d = document.createElement('div'); d.className = 'tour-spot'; document.body.appendChild(d); }
  d.style.cssText = `top:${r.top - 6}px;left:${r.left - 6}px;width:${r.width + 12}px;height:${r.height + 12}px`;
  tourModalPos(r);
}
/* скрол/ресайз під час туру — підсвітка й модалка їздять за елементом */
addEventListener('scroll', () => { if (_tourEl) placeTour(); }, { passive: true, capture: true });
addEventListener('resize', () => { if (_tourEl) placeTour(); });
function tourSpot(sel) {
  document.querySelectorAll('.tour-spot').forEach(e => e.remove());
  _tourEl = null;
  if (!sel) { tourModalPos(null); return; }
  const el = document.querySelector(sel);
  if (!el) { tourModalPos(null); return; }
  _tourEl = el;
  // вертикальний-єдиний скрол: scrollIntoView зміщував сторінку і ГОРИЗОНТАЛЬНО — після туру лишався зсув
  const r0 = el.getBoundingClientRect();
  if (getComputedStyle(el).position !== 'fixed') {
    window.scrollTo({ top: scrollY + r0.top - innerHeight * .24, behavior: 'instant' });
  }
  placeTour();
}
function tourEnd() {
  if (scrollX) window.scrollTo({ left: 0 });            // повернути горизонтальний зсув, якщо тур його встиг зробити
  _tourEl = null;
  document.querySelectorAll('.tour-spot').forEach(e => e.remove());
  document.getElementById('modalBackdrop').classList.remove('touring');
  const m = document.getElementById('modal');
  if (m) m.style.position = m.style.left = m.style.top = m.style.margin = m.style.width = '';
}
/* будь-яке закриття модалки (клік по бекдропу, інша модалка тощо) — прибирає підсвітку туру */
new MutationObserver(() => {
  const bd = document.getElementById('modalBackdrop');
  if (bd && bd.hidden) tourEnd();
}).observe(document.getElementById('modalBackdrop'), { attributes: true, attributeFilter: ['hidden'] });
function maybeTour() {
  try {
    const g = G();
    if (!ACC.current || g.tourDone) return;
    if (!document.getElementById('modalBackdrop').hidden) return;   // не перебивати відкриту модалку
    g.tourDone = 1; save();                                       // показ один раз — повтор із Довідника
    if (S.ui.tab !== 'today') { S.ui.tab = 'today'; render(); }   // кроки туру прив'язані до елементів «Сьогодні»
    openTour(0);
  } catch (e) {}
}
function openTour(i) {
  if (S.ui.tab !== 'today') { S.ui.tab = 'today'; render(); }   // усі кроки підсвічують елементи «Сьогодні» — перемикаємось з будь-якого розділу
  _tourStep = i = Math.max(0, Math.min(TOUR.length - 1, i));
  const [ic, tt, tx, sel] = TOUR[i], last = i === TOUR.length - 1;
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `<div class="tour-head"><span>Крок ${i+1} із ${TOUR.length}</span>
      <button data-action="tour-skip">Пропустити</button></div>
    <div class="tour-ttl"><span class="tour-ico" aria-hidden="true">${ic}</span>${tt}</div>
    <div class="tour-txt">${tx}</div>
    <div class="tour-dots">${TOUR.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="tour-actions">
        ${i ? '<button class="btn ghost" data-action="tour-prev">← Назад</button>' : ''}
        <button class="btn lime" data-action="tour-next">${last ? 'Готово' : 'Далі →'}</button>
    </div>`;
  const bd = document.getElementById('modalBackdrop');
  bd.hidden = false;
  bd.classList.add('touring');
  m.scrollTop = 0;
  m.querySelector('[data-action="tour-next"]').focus({preventScroll:true});
  tourSpot(sel);
}

/* ================= статистика ================= */
function rangeDates() {
  if (S.ui.range === 'all') {
    let d0 = Object.keys(S.log).sort()[0] || fmtD(today());
    S.tasks.forEach(t => {
      if (t.from && t.from < d0) d0 = t.from;
      if (t.date && t.date < d0) d0 = t.date;         // разові завдання минулого теж входять у «весь час»
    });
    const out = [];
    for (let d = new Date(d0 + 'T12:00:00'); fmtD(d) <= fmtD(today()); d = addDays(d, 1)) out.push(d);
    return out;
  }
  if (S.ui.range === 'week') {
    const m = mondayOf(today());
    return Array.from({ length: 7 }, (_, i) => addDays(m, i));
  }
  return Array.from({ length: 30 }, (_, i) => addDays(today(), i - 29));
}

function streakDays() {
  let d = today(), count = 0;
  if (score(fmtD(d)).pct < 80) d = addDays(d, -1);
  while (score(fmtD(d)).pct >= 80 && score(fmtD(d)).n > 0) { count++; d = addDays(d, -1); }
  return count;
}

function bestWeekday() {
  const sums = Array.from({ length: 7 }, () => ({ s: 0, n: 0 }));
  for (let i = 0; i < 84; i++) {
    const d = addDays(today(), -i);
    const sc = score(fmtD(d));
    if (sc.n > 0 && S.log[fmtD(d)]) { sums[dayIdx(d)].s += sc.pct; sums[dayIdx(d)].n++; }
  }
  let best = -1, bi = 0;
  sums.forEach((x, i) => { if (x.n >= 2 && x.s / x.n > best) { best = x.s / x.n; bi = i; } });
  return best < 0 ? null : { name: DAYS_FULL[bi], pct: Math.round(best) };
}

function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length < 3) return 'M' + pts.map(p => `${p.x} ${p.y}`).join(' L ');
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i-1] || pts[i], p1 = pts[i], p2 = pts[i+1], p3 = pts[i+2] || p2;
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6},` +
         ` ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function segGroups(pts) {
  const segs = []; let cur = [];
  for (const p of pts) {
    if (p.v == null) { if (cur.length) { segs.push(cur); cur = []; } }
    else cur.push(p);
  }
  if (cur.length) segs.push(cur);
  return segs;
}

function chartSVG(dates) {
  const W = 640, H = 190, PL = 8, PR = 8, PT = 18, PB = 24;
  const iw = W - PL - PR, ih = H - PT - PB;
  const ds0 = fmtD(today());
  const data = dates.map(d => {
    const ds = fmtD(d);
    const s = score(ds);
    return { d, v: (s.n && ds <= ds0) ? Math.min(100, s.pct) : null, logged: !!S.log[ds] };
  });
  // середня оцінка складності за день (шкала ×10 для спільної осі)
  const rdata = dates.map(d => {
    const ds = fmtD(d);
    const day = S.log[ds];
    const rs = day ? Object.values(day).map(e => e.diff ?? e.rating).filter(Boolean) : [];
    return { d, v: (rs.length && ds <= ds0) ? rs.reduce((a, b) => a + b, 0) / rs.length * 10 : null };
  });
  // середня оцінка виконання за день (×10 для спільної осі)
  const odata = dates.map(d => {
    const ds = fmtD(d);
    const day = S.log[ds];
    const rs = day ? Object.values(day).map(e => e.rating).filter(Boolean) : [];
    return { d, v: (rs.length && ds <= ds0) ? rs.reduce((a, b) => a + b, 0) / rs.length * 10 : null };
  });
  const mk = arr => (x, i) => ({
    x: +(PL + iw * (arr.length === 1 ? .5 : i / (arr.length - 1))).toFixed(1),
    y: +(PT + ih * (1 - (x.v ?? 0) / 100)).toFixed(1),
    ...x
  });
  // «весь час»: багато днів → середнє по тижнях (Пн–Нд), щоб лінія читалась
  let gdata = data, grdata = rdata, godata = odata;
  if (dates.length > 60) {
    const wk = arr => {
      const buckets = new Map();
      for (const x of arr) {
        const m = mondayOf(x.d), k = fmtD(m);
        const b = buckets.get(k) || { d: m, vs: [], logged: false };
        if (x.v != null) b.vs.push(x.v);
        if (x.logged) b.logged = true;
        buckets.set(k, b);
      }
      return [...buckets.values()].map(b => ({
        d: b.d, v: b.vs.length ? Math.round(b.vs.reduce((a, c) => a + c, 0) / b.vs.length) : null,
        logged: b.logged, weekly: true, nd: b.vs.length
      }));
    };
    gdata = wk(data); grdata = wk(rdata); godata = wk(odata);
  }
  const pts = gdata.map(mk(gdata));
  const rpts = grdata.map(mk(grdata));
  const opts = godata.map(mk(godata));
  const segs = segGroups(pts);
  const rsegs = segGroups(rpts);
  const osegs = segGroups(opts);
  const line = segs.map(s => smoothPath(s)).join(' ');
  const rline = rsegs.map(s => smoothPath(s)).join(' ');
  const oline = osegs.map(s => smoothPath(s)).join(' ');
  const area = segs.map(s => {
    const d = smoothPath(s);
    return `${d} L ${s[s.length - 1].x} ${PT + ih} L ${s[0].x} ${PT + ih} Z`;
  }).join(' ');
  const rdots = rpts.filter(p => p.v != null).map(p =>
    `<circle cx="${p.x}" cy="${p.y}" r="2.5" fill="#a9c83a" opacity=".8">
      <title>${p.d.getDate()} ${MONTHS[p.d.getMonth()]}: складність ${(p.v / 10).toFixed(1)}/10</title>
    </circle>`).join('');
  const odots = opts.filter(p => p.v != null).map(p =>
    `<circle cx="${p.x}" cy="${p.y}" r="2.5" fill="#e8963c" opacity=".85">
      <title>${p.d.getDate()} ${MONTHS[p.d.getMonth()]}: оцінка ${(p.v / 10).toFixed(1)}/10</title>
    </circle>`).join('');
  const ticks = pts.filter(p => p.v != null).map(p =>
    `<line x1="${p.x}" y1="${PT + ih}" x2="${p.x}" y2="${p.y}" stroke="#c4ccba" stroke-width="1" opacity="${p.logged ? .8 : .3}"/>`).join('');
  const dots = pts.filter(p => p.v != null).map(p => {
    const ds = fmtD(p.d);
    if (p.weekly) return `<circle cx="${p.x}" cy="${p.y}" r="4" fill="#1b2018">
      <title>тиждень ${p.d.getDate()} ${MONTHS[p.d.getMonth()]}: ${p.v}% (сер., ${p.nd || 0} дн.)</title>
    </circle>`;
    if (isBday(ds)) return `<text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-size="11">🎂</text>`;
    if (bonusUsed(ds)) return `<text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-size="11" fill="#d5a800">★</text>`;
    return `<circle cx="${p.x}" cy="${p.y}" r="${p.logged ? 3.4 : 2.2}" fill="${p.logged ? '#1b2018' : '#b7bfb0'}">
      <title>${p.d.getDate()} ${MONTHS[p.d.getMonth()]}: ${p.v}%</title>
    </circle>`;
  }).join('');
  const labels = pts.map((p, i) => {
    const step = Math.ceil(pts.length / 16);
    if (i % step !== 0 && i !== pts.length - 1) return '';
    return `<text class="axis-lab" x="${p.x}" y="${H - 6}" text-anchor="middle">${p.d.getDate()}</text>`;
  }).join('');
  const grid = [0, 25, 50, 75, 100].map(v => {
    const y = PT + ih * (1 - v / 100);
    return `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="#eef0e8" stroke-width="1" ${v === 0 ? 'stroke="#dfe3d6"' : 'stroke-dasharray="3 4"'}/>`;
  }).join('');
  const n = Math.max(1, pts.length);
  const zones = pts.map((p, i) => {
    const lines = [p.weekly
      ? `тиждень ${p.d.getDate()} ${MONTHS[p.d.getMonth()]} · ${p.nd || 0} дн.`
      : `${p.d.getDate()} ${MONTHS[p.d.getMonth()]}`];
    if (p.v != null) lines.push(`продуктивність ${p.v}%${p.weekly ? ' (сер. за тиждень)' : ''}`);
    if (!p.weekly && isBday(fmtD(p.d))) lines.push('🎂 день народження — пропущені як 150% (для рангу)');
    else if (!p.weekly && bonusUsed(fmtD(p.d))) lines.push('⭐ бонус 100% (для рангу)');
    const rp = rpts[i], op = opts[i];
    if (rp?.v != null) lines.push(`складність ${(rp.v / 10).toFixed(1)}/10`);
    if (op?.v != null) lines.push(`оцінка ${(op.v / 10).toFixed(1)}/10`);
    if (lines.length < 2) return '';
    return `<rect x="${(p.x - iw / (2 * n)).toFixed(1)}" y="${PT}" width="${(iw / n).toFixed(1)}" height="${ih}" fill="transparent" data-tip="${lines.join('|')}"/>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1b2018" stop-opacity=".14"/><stop offset="1" stop-color="#1b2018" stop-opacity="0"/>
    </linearGradient></defs>
    ${grid}${ticks}<path d="${area}" fill="url(#ag)"/><path d="${line}" fill="none" stroke="#1b2018" stroke-width="1.8"/>
    <path d="${rline}" fill="none" stroke="#a9c83a" stroke-width="1.5" opacity=".55" stroke-dasharray="7 4"/>
    <path d="${oline}" fill="none" stroke="#e8963c" stroke-width="1.5" opacity=".6" stroke-dasharray="2 4"/>${dots}${rdots}${odots}${labels}${zones}
  </svg>`;
}

function vStats() {
  const dates = rangeDates();
  const ds0 = fmtD(today());
  const past = dates.filter(d => fmtD(d) <= ds0);
  const scored = past.map(d => ({ d, s: score(fmtD(d)) })).filter(x => x.s.n > 0);
  const avg = scored.length ? Math.round(scored.reduce((a, x) => a + x.s.pct, 0) / scored.length) : 0;
  const bestDay = scored.length ? scored.reduce((a, x) => x.s.pct > a.s.pct ? x : a) : null;
  const bw = bestWeekday();

  let failCount = 0, doneCount = 0;
  const ratingsAll = [];
  for (const d of past) {
    const day = S.log[fmtD(d)];
    if (day) for (const e of Object.values(day)) {
      if (e.fail) failCount++;
      if (e.done) doneCount++;
      const rv = e.diff ?? e.rating;
      if (rv) ratingsAll.push(rv);
    }
  }
  const avgR = ratingsAll.length ? (ratingsAll.reduce((a, b) => a + b, 0) / ratingsAll.length).toFixed(1) : null;

  // підсумки метрик
  const metricSums = {};
  for (const d of past) {
    const day = S.log[fmtD(d)];
    if (!day) continue;
    for (const [id, e] of Object.entries(day)) {
      if (e.value != null && e.value > 0) {
        const t = S.tasks.find(t => t.id === id);
        if (t?.metric) (metricSums[id] = metricSums[id] || { t, v: 0 }).v += e.value;
      }
    }
  }
  const nowD = new Date(), cy = nowD.getFullYear(), cm = nowD.getMonth();
  const metricCards = Object.values(metricSums).map(({ t, v }) => {
    const extra = metricCalc(t, v);
    const k = 'm:' + t.id;
    const cur = statMonthSum(k, cy, cm).s, best = statBest(k);
    return statCard(k, esc(t.name),
      `${fmtNum(v)} <span style="font-size:14px;font-weight:600;color:var(--muted)">${esc(t.metric.unit)}</span>`,
      'за період', best ? Math.min(1, cur / best) : 0, '#a9c83a',
      `дуга: ${fmtNum(cur)} за поточний місяць|рекорд місяця ${fmtNum(best)}`,
      extra.length ? `<div class="m-extra">${extra.map(s => `<div>${s}</div>`).join('')}</div>` : '');
  }).join('');
  let treasuryKpi = typeof treasuryCard === 'function' ? treasuryCard(true) : '';
  if (treasuryKpi) {
    const cs = statMonthSum('treasury', cy, cm).s, bs = statBest('treasury');
    treasuryKpi = treasuryKpi.replace('class="card kpi"',
      `class="card kpi kpi-click" data-action="stat-card" data-k="treasury" data-tip="${esc(`${fmtNum(cs)} грн цього місяця|рекорд місяця ${fmtNum(bs)}|натисни — поденна статистика`)}"`);
    const i2 = treasuryKpi.lastIndexOf('</div>');
    treasuryKpi = treasuryKpi.slice(0, i2) + `<div class="kpi-bar-w"><div class="kpi-bar"><i style="width:${bs ? Math.min(100, Math.round(cs / bs * 100)) : 0}%;background:#d9a441"></i></div></div>` + treasuryKpi.slice(i2);
  }
  const appMin = Math.round((S.appTime || 0) / 60);
  const appTimeStr = appMin >= 1440 ? `${Math.floor(appMin / 1440)} дн ${Math.floor(appMin % 1440 / 60)} год`
    : appMin >= 60 ? `${Math.floor(appMin / 60)} год ${appMin % 60 ? appMin % 60 + ' хв' : ''}` : `${appMin} хв`;
  const marks = doneCount + failCount;
  const focusMin = past.reduce((a, d) => a + ((S.game?.focus || {})[fmtD(d)] || 0), 0);
  const focusSes = past.reduce((a, d) => a + ((S.game?.focusSes || {})[fmtD(d)] || 0), 0);
  const fcs = statMonthSum('focus', cy, cm), fcb = statBest('focus');
  const genCards = statCard('app', 'Час у програмі', `<span style="font-size:26px">${appTimeStr}</span>`, 'усього',
      Math.min(1, appMin / 6000), '#5b9bd5', 'дуга: шлях до позначки 100 год у програмі')
    + statCard('done', 'Завдань виконано', doneCount, 'за період',
      marks ? doneCount / marks : 0, '#a9c83a', `дуга: ${doneCount} з ${marks} відміток — виконано`)
    + statCard('fail', 'Завдань не виконано', `<span style="color:${failCount ? '#b04030' : 'inherit'}">${failCount}</span>`, 'за період',
      marks ? failCount / marks : 0, '#c05746', `дуга: ${failCount} з ${marks} відміток — провали`)
    + statCard('focus', 'Фокус-час', focusMin ? fmtDur(focusMin) : '0 хв', `${focusSes} сесій за період`,
      fcb ? Math.min(1, fcs.s / fcb) : 0, '#e8963c',
      `дуга: ${fmtNum(fcs.s)} хв цього місяця|рекорд місяця ${fmtNum(fcb)} хв`)
    + (() => {
      const dss = new Set(past.map(fmtD));
      const td = (S.temp || []).filter(t => t.done && dss.has(t.doneDate)).length;
      const tf = (S.temp || []).filter(t => t.fail && dss.has(t.failDate)).length;
      const tn = td + tf;
      return statCard('temp', 'Справи тимчасові', td + (tf ? ` <span style="font-size:14px;color:#b04030">/ ${tf} ✕</span>` : ''),
        `виконано за період · без балів`, tn ? td / tn : 0, '#5b9bd5',
        `дуга: ${td} виконано з ${tn} відмічених справ`);
    })();
  const bonusCard = typeof achBonus === 'function' ? (() => {
    const g_ = G(), tot = typeof ACHS !== 'undefined' ? ACHS.length : 0;
    const n = Object.keys(g_.ach || {}).length, ab = achBonus();
    return statCard('bonus', 'Бонусні відсотки', (ab >= 0 ? '+' : '') + ab + '%',
      `від досягнень · ${n} з ${tot}`, tot ? n / tot : 0, '#d9a441',
      `дуга: відкрито ${n}/${tot} досягнень|бонус додається до % місяця для звання`);
  })() : '';
  const catRows = Object.keys(CATS).map(k => {
    const st = catPeriod(k, past);
    if (!st.days) return '';
    const cl = catLevel(k);
    return `<div class="cat-row" data-action="stat-card" data-k="cat:${k}" data-tip="${esc(st.tip + '|натисни — поденна статистика')}">
      <span class="cat-chip" style="${catStyle(k)}">${esc(CATS[k].n)}</span>
      <div class="bar"><i style="width:${Math.min(100, st.mean)}%"></i></div>
      <b class="cat-mean">${st.mean}%</b>
      <span class="muted cat-w">зважено ${st.weighted}% · р${cl.lvl}</span>
    </div>`;
  }).join('');

  // статистика по кожній задачі
  const perTask = S.tasks.map(t => {
    let sched = 0, done = 0, fail = 0, contrib = 0, pot = 0;
    for (const d of past) {
      if (!taskOn(t, fmtD(d))) continue;
      sched++;
      const tm = t.w * 10 + (t.prio || 3) * 10;
      pot += tm;
      const e = entry(fmtD(d), t.id);
      if (e?.done) { done++; const r = e.rating || 10; contrib += tm * r / 10 + (r >= 7 ? r / 10 : 0); }
      if (e?.fail) { fail++; contrib -= 1; }
    }
    return sched ? { t, sched, done, fail, pct: Math.round(contrib / pot * 100) } : null;
  }).filter(Boolean).sort((a, b) => b.pct - a.pct);

  const taskRows = perTask.map(({ t, sched, done, fail, pct }) =>
    `<div class="eff-row">
      <div class="eff-top"><span class="nm-click eff-name" data-action="tchart" data-id="${t.id}" title="графік за весь час">${esc(t.name)}</span>${dreamOfTask(t.id) ? ' <i class="dl-chip" title="пов\'язано з мрією">🔗</i>' : ''}<b class="eff-pct">${pct}%</b></div>
      <div class="bar eff-bar"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></div>
      <div class="eff-meta"><span class="cat-chip" style="${catStyle(t.cat)}">${CATS[t.cat]?.n || ''}</span><span class="muted">виконано ${done}/${sched}</span>${fail ? `<span class="eff-fail">${fail} ✕</span>` : ''}</div>
    </div>`).join('');

  return `
  <section class="grid-2" style="grid-template-columns:1.6fr 1fr">
    <div class="card">
      <div class="card-head">
        <div><div class="card-label">Продуктивність</div>
        <div style="font-size:34px;font-weight:800;letter-spacing:-.02em;margin-top:4px">${avg}% <span class="muted" style="font-size:13px;font-weight:500">у середньому</span></div></div>
        <div style="display:flex;align-items:center;gap:10px">
          <button class="nav-btn" data-action="week-review" title="підсумок минулого тижня">📊</button>
          <div class="seg">
            <button class="${S.ui.range === 'week' ? 'active' : ''}" data-action="range" data-range="week">Тиждень</button>
            <button class="${S.ui.range === 'month' ? 'active' : ''}" data-action="range" data-range="month">30 днів</button>
            <button class="${S.ui.range === 'all' ? 'active' : ''}" data-action="range" data-range="all">Весь час</button>
          </div>
        </div>
      </div>
      <div class="chart-box">${chartSVG(dates)}</div>
      <div class="chart-legend">
        <span><i class="lg dark"></i>продуктивність, %</span>
        <span><i class="lg lime"></i>середня складність ×10</span>
        <span><i class="lg orange"></i>середня оцінка ×10</span>
      </div>
    </div>
    <div class="card">
      <div class="card-label">Підсумки періоду</div>
      <div class="stat-row" style="margin-top:14px">
        <div class="s-item"><div class="s-num best-day">${bw ? bw.name : '—'}</div>
          <div class="s-cap">найкращий день тижня${bw ? ` · ${bw.pct}%` : ''}</div></div>
        <div class="s-item"><div class="s-num">${bestDay ? bestDay.d.getDate() + ' ' + MONTHS[bestDay.d.getMonth()] : '—'}</div>
          <div class="s-cap">найпродуктивніший день періоду${bestDay ? ` · ${bestDay.s.pct}%` : ''}</div></div>
        <div class="s-item"><div class="s-num">${streakDays()}</div><div class="s-cap">днів поспіль з результатом ≥ 80%</div></div>
        <div class="s-item"><div class="s-num">${scored.length}</div><div class="s-cap">днів з даними за період</div></div>
        <div class="s-item"><div class="s-num" style="color:${failCount ? '#b04030' : 'inherit'}">${failCount}</div>
          <div class="s-cap">відмічено «не виконано»</div></div>
        <div class="s-item"><div class="s-num">${avgR ?? '—'}${avgR ? ' / 10' : ''}</div>
          <div class="s-cap">середня складність (ваші оцінки)</div></div>
      </div>
    </div>
  </section>
  <div class="misc-h" style="margin:2px 0 10px">Активність · клацни картку — розбивка по днях</div>
  <div class="metric-cards">${genCards}${bonusCard}</div>
  ${(metricCards || treasuryKpi) ? `<div class="misc-h" style="margin:2px 0 10px">Метрики за період</div>
  <div class="metric-cards">${metricCards}${treasuryKpi}</div>` : ''}
  ${catRows ? `<section class="card"><div class="card-head"><h3>Ефективність категорій</h3>
    <span class="muted">середнє по днях · клацни рядок — розбивка по днях</span></div>
    <div class="cat-rows">${catRows}</div></section>` : ''}
  <section class="card eff-card" style="margin-top:18px">
    <div class="card-head" data-action="eff-toggle" style="cursor:pointer"><h3>Ефективність по завданнях ${effTableOpen ? '▾' : '▸'}</h3><span class="muted">${{ week: 'цей тиждень', month: 'останні 30 днів', all: 'весь час' }[S.ui.range]} · день ${score(ds0).pct}%${typeof monthScore === 'function' ? ` · місяць ${Math.round(monthScore(new Date().getFullYear(), new Date().getMonth()))}%` : ''} · досягнень ${typeof G === 'function' ? Object.keys(G().ach).length : '—'}/${typeof ACHS !== 'undefined' ? ACHS.length : '—'}</span></div>
    ${effTableOpen ? `<div class="eff-list">${taskRows || '<div class="muted" style="padding:8px 0">Немає даних</div>'}</div>` : ''}
  </section>`;
}

/* ================= KPI-картки: дуга + клік → поденна статистика ================= */
const MONTHS_N = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
                  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const MONTHS_S = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];

function statCard(k, label, num, cap, frac, color, tip, extra) {
  const full = (tip ? tip.replace(/дуга:\s*/g, '') + '|' : '') + 'натисни — поденна статистика';
  return `<div class="card kpi kpi-click" data-action="stat-card" data-k="${k}" data-tip="${esc(full)}">
    <div class="card-label">${label}</div>
    <div class="s-num">${num}</div>
    <div class="s-cap">${cap}</div>
    ${extra || ''}<div class="kpi-bar-w"><div class="kpi-bar"><i style="width:${Math.min(100, Math.round((frac || 0) * 100))}%;background:${color}"></i></div></div></div>`;
}
function statCardMeta(k) {
  if (k === 'done') return { t: 'Завдань виконано', u: 'завдань' };
  if (k === 'fail') return { t: 'Завдань не виконано', u: 'завдань' };
  if (k === 'app') return { t: 'Час у програмі', u: 'хв' };
  if (k === 'treasury') return { t: 'Скарбниця · економія', u: 'грн' };
  if (k === 'focus') return { t: 'Фокус-час · помодоро', u: 'хв' };
  if (k === 'temp') return { t: 'Справи тимчасові · виконано', u: 'справ' };
  if (k.startsWith('m:')) {
    const t = S.tasks.find(x => x.id === k.slice(2));
    return { t: t ? t.name : 'Метрика', u: t?.metric?.unit || '' };
  }
  if (k.startsWith('cat:')) {
    const c = CATS[k.slice(4)];
    return { t: 'Категорія · ' + (c ? c.n : k.slice(4)), u: '%' };
  }
  return { t: k, u: '' };
}

/* дні місяця не пізніше сьогодні */
function statMonthDays(y, m) {
  const out = [], d0 = fmtD(today());
  for (let d = new Date(y, m, 1); d.getMonth() === m && fmtD(d) <= d0; d = addDays(d, 1)) out.push(d);
  return out;
}
function statMonthsList() {
  const first = Object.keys(S.log).sort()[0] || fmtD(today());
  let y = +first.slice(0, 4), m = +first.slice(5, 7) - 1;
  const now = new Date(), out = [];
  while (y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) {
    out.push([y, m]);
    if (++m > 11) { m = 0; y++; }
  }
  return out;
}
/* поденне значення показника (null = немає даних) */
function statDailyVal(k, ds) {
  if (k === 'focus') return (S.game?.focus || {})[ds] || null;   // фокус-хвилини живуть у S.game, не в лозі
  if (k === 'temp') { const v = (S.temp || []).filter(t => t.done && t.doneDate === ds).length; return v || null; }
  const day = S.log[ds];
  if (!day) return null;
  if (k === 'done') return Object.values(day).filter(e => e.done).length;
  if (k === 'fail') return Object.values(day).filter(e => e.fail).length;
  if (k === 'app') return null;                       // час накопичується сумарно, без прив'язки до днів
  if (k === 'treasury') {
    let v = 0, any = false;
    for (const [id, e] of Object.entries(day)) {
      const t = S.tasks.find(x => x.id === id), mc = t?.metric?.conv;
      if (e.value > 0 && mc?.type === 'fuel') { v += e.value * mc.rate / 100 * mc.price; any = true; }
      if (e.value > 0 && mc?.type === 'coef' && mc.result === 'грн') { v += e.value * (mc.k || 1); any = true; }
    }
    return any ? Math.round(v * 100) / 100 : null;
  }
  if (k.startsWith('m:')) { const e = day[k.slice(2)]; return e?.value > 0 ? e.value : null; }
  if (k.startsWith('cat:')) { const v = catDayVal(k.slice(4), ds); return v ? v.pct : null; }
  return null;
}
function statMonthSum(k, y, m) {
  let s = 0, n = 0;
  for (const d of statMonthDays(y, m)) {
    const v = statDailyVal(k, fmtD(d));
    if (v != null) { s += v; n++; }
  }
  return { s, n, avg: n ? s / n : 0 };
}
function statBest(k) {
  const useAvg = k.startsWith('cat:');
  let b = 0;
  for (const [y, m] of statMonthsList()) {
    const x = statMonthSum(k, y, m), v = useAvg ? x.avg : x.s;
    if (v > b) b = v;
  }
  return b;
}

/* ефективність категорії за день: зароблено / заплановано (вага×10+пріор×10, ×1.1 для мрії) */
function catDayVal(cat, ds) {
  let pot = 0, earn = 0;
  for (const t of S.tasks) {
    if (t.cat !== cat || !taskOn(t, ds)) continue;
    const tm = t.w * 10 + (t.prio || 3) * 10;
    pot += tm;
    const e = entry(ds, t.id);
    if (e?.done) earn += tm * (e.rating || 10) / 10 * (dreamOfTask(t.id) ? 1.1 : 1);
  }
  return pot ? { pot, earn, pct: earn / pot * 100 } : null;
}
/* період по категорії: середнє денних % (формула користувача) + зважений варіант */
function catPeriod(cat, dates) {
  let days = 0, sum = 0, pot = 0, earn = 0;
  const per = [];
  for (const d of dates) {
    const ds = fmtD(d), v = catDayVal(cat, ds);
    if (!v) continue;
    days++; sum += v.pct; pot += v.pot; earn += v.earn;
    per.push(`${ds.slice(8, 10)}.${ds.slice(5, 7)} — ${Math.round(v.pct)}%`);
  }
  return { days, mean: days ? Math.round(sum / days) : 0,
           weighted: pot ? Math.round(earn / pot * 100) : 0,
           tip: per.slice(-14).join('|') };
}

/* модалка: статистика показника по тижнях (макс 12 останніх + «Раніше») */
const WEEK_SHOW = 12;
const wkLabel = mo => { const su = addDays(mo, 6);
  return `${pad(mo.getDate())}.${pad(mo.getMonth() + 1)}–${pad(su.getDate())}.${pad(su.getMonth() + 1)}`; };
function weekGroups(items, maxW = WEEK_SHOW) {           // items: [{d:Date,...}] → {shown:[{start,items}], early:{items,n}}
  const map = new Map();
  for (const it of items) {
    const k = fmtD(mondayOf(it.d));
    if (!map.has(k)) map.set(k, { start: mondayOf(it.d), items: [] });
    map.get(k).items.push(it);
  }
  const weeks = [...map.values()].sort((a, b) => a.start - b.start);
  const shown = weeks.slice(-maxW), early = weeks.slice(0, -maxW);
  return { shown, early: { items: early.flatMap(w => w.items), n: early.length } };
}
function openStatCard(k) {
  const meta = statCardMeta(k);
  const mm = document.getElementById('modal');
  mm.classList.remove('accwide');
  mm.classList.add('wide');
  const first = Object.keys(S.log).sort()[0] || fmtD(today());
  const allDays = [];
  for (let d = new Date(first + 'T12:00:00'); fmtD(d) <= fmtD(today()); d = addDays(d, 1)) allDays.push(d);
  let body;
  if (k === 'app') {
    body = `<div class="muted">Час у програмі накопичується сумарно й не прив'язаний до конкретних днів — поденна розбивка недоступна. Рахунок йде по хвилині за кожну хвилину з відкритим вікном.</div>`;
  } else if (k.startsWith('cat:')) {
    const cat = k.slice(4);
    const rows = allDays.map(d => {
      const ds = fmtD(d), v = catDayVal(cat, ds);
      return v ? { d, ds, ...v, day: score(ds).pct } : null;
    }).filter(Boolean);
    const agg = list => { const p = list.reduce((a, r) => a + r.pot, 0), e = list.reduce((a, r) => a + r.earn, 0);
      return { p, e, pct: p ? Math.round(e / p * 100) : 0,
               day: list.length ? Math.round(list.reduce((a, r) => a + r.day, 0) / list.length) : 0 }; };
    const { shown, early } = weekGroups(rows);
    const row = (lbl, n, a, mute) => `<tr${mute ? ' class="muted"' : ''}><td>${lbl}${n ? `<div class="s-cap">${n}</div>` : ''}</td>
      <td>${Math.round(a.e)} / ${Math.round(a.p)}</td>
      <td><b>${a.pct}%</b></td>
      <td class="muted">${a.day}%</td></tr>`;
    const totP = rows.reduce((a, r) => a + r.pot, 0), totE = rows.reduce((a, r) => a + r.earn, 0);
    const mean = rows.length ? Math.round(rows.reduce((a, r) => a + r.pct, 0) / rows.length) : 0;
    body = `${rows.length ? `<table class="task-table">
      <thead><tr><th>Тиждень</th><th>Бали категорії</th><th>% категорії</th><th>% дня загалом</th></tr></thead>
      <tbody>${early.n ? row('Раніше', `${early.n} тижн. · ${early.items.length} дн.`, agg(early.items), true) : ''}
      ${shown.map(w => row(wkLabel(w.start), `${w.items.length} дн.`, agg(w.items))).join('')}
      </tbody></table>
      <div class="muted" style="margin-top:10px">Середнє по днях: <b>${mean}%</b> · зважено за вагою: <b>${totP ? Math.round(totE / totP * 100) : 0}%</b> · разом балів ${Math.round(totE)} / ${Math.round(totP)}.</div>`
      : '<div class="muted">У категорії ще не було запланованих завдань</div>'}`;
  } else {
    const rows = allDays.map(d => ({ d, ds: fmtD(d), v: statDailyVal(k, fmtD(d)) }));
    const vals = rows.filter(r => r.v != null);
    const { shown, early } = weekGroups(vals);
    const wSum = w => w.items.reduce((a, r) => a + r.v, 0);
    const earlySum = early.items.reduce((a, r) => a + r.v, 0);
    const earlyAvg = early.n ? earlySum / early.n : 0;        // середнє за тиждень — інакше сума затискає смуги тижнів
    const mx = Math.max(1, earlyAvg, ...shown.map(wSum));
    const tot = Math.round(vals.reduce((a, r) => a + r.v, 0) * 10) / 10;
    body = `${vals.length ? `<table class="task-table">
      <thead><tr><th>Тиждень</th><th>Значення</th><th></th></tr></thead>
      <tbody>${early.n ? `<tr class="muted"><td>Раніше<div class="s-cap">${early.n} тижн. · ${early.items.length} дн. · усього ${fmtNum(earlySum)}${meta.u ? ' ' + esc(meta.u) : ''}</div></td>
        <td><b>~${fmtNum(Math.round(earlyAvg))}${meta.u ? ' ' + esc(meta.u) : ''}</b><div class="s-cap">у середньому за тиждень</div></td>
        <td><div class="bar"><i style="width:${Math.round(earlyAvg / mx * 100)}%"></i></div></td></tr>` : ''}
      ${shown.map(w => `<tr><td>${wkLabel(w.start)}<div class="s-cap">${w.items.length} дн.</div></td>
        <td><b>${fmtNum(wSum(w))}${meta.u ? ' ' + esc(meta.u) : ''}</b></td>
        <td><div class="bar"><i style="width:${Math.round(wSum(w) / mx * 100)}%"></i></div></td></tr>`).join('')}
      </tbody></table>
      <div class="muted" style="margin-top:8px">Усього: <b>${fmtNum(tot)}${meta.u ? ' ' + esc(meta.u) : ''}</b> · днів з даними: ${vals.length}</div>`
      : '<div class="muted">Ще немає даних</div>'}`;
  }
  mm.innerHTML = `<h3>${esc(meta.t)}</h3>${body}
    <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* список зароблених досягнень (картка «Бонусні відсотки») */
function openAchBonus() {
  if (typeof ACHS === 'undefined') return;
  const g_ = G();
  const g = typeof computeGame === 'function' ? computeGame() : null;
  const list = ACHS.filter(a => g_.ach[a.id]).sort((a, b) => g_.ach[b.id] - g_.ach[a.id]);
  const rows = list.map(a => {
    const b = g && typeof achEff === 'function' ? achEff(a, g) : (ACH_BONUS[a.id] ?? 0.1);
    const lvl = g && typeof achLvl === 'function' ? achLvl(a, g) : 1;
    return `<div class="manage-row">
      <span style="font-size:20px">${a.i}</span>
      <div class="grow"><div class="task-name">${esc(a.n)}${lvl >= 10 ? ` <i class="g-ach-bn">×${lvl}</i>` : ''}</div>
        <div class="t-sub">${esc(a.d)} · ${new Date(g_.ach[a.id]).toLocaleDateString('uk-UA')}${lvl >= 10 ? ` · ×${lvl} повторів → бонус ×${achMult(lvl)}` : ''}</div></div>
      <span class="w-badge" style="color:${b < 0 ? '#c0392b' : '#5d8a1e'}">${b > 0 ? '+' : ''}${b}%</span>
    </div>`;
  }).join('');
  const prows = (g_.pbonus || []).map(b => `<div class="manage-row">
      <span style="font-size:20px">${b.i}</span>
      <div class="grow"><div class="task-name">${esc(b.n)} <i class="g-ach-bn">№${b.num}</i></div>
        <div class="t-sub">персональна відзнака · ${new Date(b.ts).toLocaleDateString('uk-UA')}</div></div>
      <span class="w-badge" style="color:#5d8a1e">+${b.p}%</span>
    </div>`).join('');
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  m.innerHTML = `<h3>Бонусні відсотки · ${achBonus() >= 0 ? '+' : ''}${achBonus()}%</h3>
    <div class="muted" style="margin:-8px 0 12px">Кожне зароблене досягнення назавжди додає свій відсоток до % поточного місяця (для звання). Кожні ×10 повторів одного досягнення — +1 його базовий бонус (×10 → ×2, ×20 → ×3 …). Штрафи від антидосягнень сумарно не більші за −0.3%.</div>
    <div style="max-height:56vh;overflow:auto">${prows + rows || '<div class="muted">Досягнень поки немає — виконуй завдання, вони відкриються самі</div>'}</div>
    <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* ================= річний звіт: повідомлення за рівнем року ================= */
function yearReportData(y) {
  const start = gameStart(), sY = +start.slice(0, 4), sM = +start.slice(5, 7) - 1;
  const now = today(), m0 = Math.max(0, sY === y ? sM : 0), m1 = Math.min(11, y === now.getFullYear() ? now.getMonth() : 11);
  let sum = 0, n = 0, best = { pct: 0, m: 0 }, days = 0, done = 0;
  for (let m = m0; m <= m1; m++) {
    const p = typeof _monthScoreCalc === 'function' ? _monthScoreCalc(y, m) : 0;
    if (p > 0) { sum += p; n++; if (p > best.pct) best = { pct: Math.round(p), m }; }
  }
  for (const ds in S.log) {
    if (+ds.slice(0, 4) !== y) continue;
    days++;
    for (const e of Object.values(S.log[ds])) if (e.done) done++;
  }
  return { avg: n ? Math.round(sum / n) : 0, months: n, days, done, best, from: m0 };
}
const YEAR_TIERS = [
  [90, '👑', 'Рік-еталон', 'Майже без прогалин — ти серед тих небагатьох, хто реально тримає слово, дане собі. Такий рік не випадковість, це характер.'],
  [70, '🔥', 'Сильний рік', 'Більшість днів закриті — це вже не настрій, а система. Дисципліна тримається саме на таких, як ти.'],
  [50, '💪', 'Солідний рік', 'Понад половину шляху — впевнено і стабільно. З такого рівня росте справжня майстерність.'],
  [30, '🌿', 'Живий рік', 'Ти жив із трекером — не ідеально, але по-справжньому. Половина шляху — це вже дисципліна, на якій можна будувати.'],
  [0,  '🌱', 'Рік спроб', 'Цей рік був більше про спроби, ніж про результат — і це чесно. Ти не кинув: стежка протоптана, наступний рік піде легше.'],
];
function openYearReport(y) {
  const d = yearReportData(y);
  let tier = YEAR_TIERS[YEAR_TIERS.length - 1];
  for (const t of YEAR_TIERS) { if (d.avg >= t[0]) { tier = t; break; } }
  const m = document.getElementById('modal');
  m.classList.remove('accwide'); m.classList.add('wide');
  const MN = ['січень','лютий','березень','квітень','травень','червень','липень','серпень','вересень','жовтень','листопад','грудень'];
  m.innerHTML = `<div class="yr">
      <div class="yr-ico">${tier[1]}</div>
      <div class="yr-cap">Річний звіт · ${y}</div>
      <div class="yr-avg">${d.avg}%</div>
      <div class="yr-tier">${tier[2]}</div>
      <div class="yr-msg">${tier[3]}</div>
      <div class="yr-stats">
        <div><b>${d.months}</b><span>місяців у грі</span></div>
        <div><b>${d.days}</b><span>днів записів</span></div>
        <div><b>${d.done}</b><span>виконань</span></div>
        <div><b>${d.best.pct}%</b><span>найкращий: ${MN[d.best.m]}</span></div>
      </div>
    </div>
    <div class="modal-actions"><button class="btn lime" data-action="close-modal">У новий рік!</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
  if (typeof confetti === 'function') confetti(24);
}
function yearReportAuto() {
  try {
    if (!ACC.current) return;
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    let repY = null;
    if (m === 11 && d >= 20) repY = y;          // кінець грудня — звіт за цей рік
    else if (m === 0 && d <= 7) repY = y - 1;   // перші дні січня — за минулий
    if (!repY) return;
    const g_ = G();
    if (g_.yearReported === repY) return;
    if (!document.getElementById('modalBackdrop').hidden) return;
    if (Object.keys(S.log).filter(ds => ds.startsWith(repY + '-')).length < 7) return;
    g_.yearReported = repY; save();
    openYearReport(repY);
  } catch (e) {}
}

/* ================= щотижневий підсумок ================= */
function weekReviewData(monday) {
  const ds0 = fmtD(today());
  const one = d => {
    const ds = fmtD(d), sc = score(ds), day = S.log[ds] || {};
    let dn = 0, fl = 0;
    for (const e of Object.values(day)) { if (e.done) dn++; if (e.fail) fl++; }
    return { d, ds, sc, dn, fl };
  };
  const mk = m => Array.from({ length: 7 }, (_, i) => one(addDays(m, i))).filter(r => r.ds <= ds0);
  const rows = mk(monday), prev = mk(addDays(monday, -7));
  const scored = rows.filter(r => r.sc.n > 0 && !_paused(r.ds));
  const avg = scored.length ? Math.round(scored.reduce((a, r) => a + r.sc.pct, 0) / scored.length) : null;
  const best = scored.length ? scored.reduce((a, r) => r.sc.pct > a.sc.pct ? r : a) : null;
  const worst = scored.length ? scored.reduce((a, r) => r.sc.pct < a.sc.pct ? r : a) : null;
  const doneN = rows.reduce((a, r) => a + r.dn, 0), failN = rows.reduce((a, r) => a + r.fl, 0);
  let st = 0, stB = 0;                                   // найдовша серія ≥80% у тижні
  for (const r of rows) { if (_paused(r.ds)) continue; st = (r.sc.n > 0 && r.sc.pct >= 80) ? st + 1 : 0; stB = Math.max(stB, st); }
  const units = {};                                      // сума метрик тижня по одиницях
  for (const r of rows) for (const [id, e] of Object.entries(S.log[r.ds] || {}))
    if (e.value > 0) { const t = S.tasks.find(x => x.id === id); if (t?.metric) units[t.metric.unit] = (units[t.metric.unit] || 0) + e.value; }
  const pSc = prev.filter(r => r.sc.n > 0);
  const pAvg = pSc.length ? Math.round(pSc.reduce((a, r) => a + r.sc.pct, 0) / pSc.length) : null;
  const t0 = +monday, t1 = +addDays(monday, 7);
  const wkAch = (typeof ACHS !== 'undefined' ? ACHS : [])
    .filter(a => { const ts = G().ach?.[a.id]; return ts && ts >= t0 && ts < t1; }).slice(0, 3);
  return { rows, avg, best, worst, doneN, failN, stB, units, pAvg, wkAch };
}

function openWeekReview(monday) {
  const w = weekReviewData(monday);
  const sun = addDays(monday, 6);
  const f = d => `${d.getDate()}.${pad(d.getMonth() + 1)}`;
  const dl = r => `${DAYS[dayIdx(r.d)]} ${r.ds.slice(8)}.${r.ds.slice(5, 7)}`;
  const delta = (w.avg != null && w.pAvg != null) ? w.avg - w.pAvg : null;
  const units = Object.entries(w.units).map(([u, v]) => `${fmtNum(Math.round(v * 10) / 10)} ${u}`).join(' · ');
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  m.innerHTML = `<h3>📊 Підсумок тижня · ${f(monday)}–${f(sun)}</h3>
    <div class="stat-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-bottom:14px">
      <div class="s-item"><div class="s-num">${w.avg == null ? '—' : w.avg + '%'}</div><div class="s-cap">середня продуктивність</div></div>
      <div class="s-item"><div class="s-num" style="font-size:15px">${w.best ? dl(w.best) : '—'}</div><div class="s-cap">найкращий день${w.best ? ` · ${w.best.sc.pct}%` : ''}</div></div>
      <div class="s-item"><div class="s-num" style="font-size:15px">${w.worst ? dl(w.worst) : '—'}</div><div class="s-cap">найгірший день${w.worst ? ` · ${w.worst.sc.pct}%` : ''}</div></div>
      <div class="s-item"><div class="s-num">${w.doneN} / ${w.failN}</div><div class="s-cap">виконано / провалено завдань</div></div>
      <div class="s-item"><div class="s-num">${w.stB}</div><div class="s-cap">серія днів ≥80% у тижні</div></div>
      <div class="s-item"><div class="s-num" style="font-size:15px;color:${delta == null ? 'inherit' : delta > 0 ? '#5d8a1e' : '#c05746'}">${delta == null ? '—' : `${delta > 0 ? '▲ +' : '▼ '}${delta}%`}</div><div class="s-cap">порівняно з минулим тижнем${w.pAvg != null ? ` (${w.pAvg}%)` : ''}</div></div>
    </div>
    ${units ? `<div class="muted" style="margin:-4px 0 10px">∑ метрики тижня: <b>${units}</b></div>` : ''}
    ${w.wkAch.length ? `<div class="wk-ach">${w.wkAch.map(a => `<span class="wk-ach-i">${a.i} ${esc(a.n)}</span>`).join('')}</div>` : ''}
    <table class="task-table" style="margin-top:6px">
      <thead><tr><th>День</th><th>%</th><th>Виконано</th><th>Провалено</th></tr></thead>
      <tbody>${w.rows.map(r => `<tr><td>${dl(r)}</td>
        <td><b>${r.sc.n ? Math.min(100, r.sc.pct) + '%' : '—'}</b></td><td>${r.dn || '—'}</td>
        <td>${r.fl ? `<span style="color:#b04030">${r.fl}</span>` : '—'}</td></tr>`).join('')}</tbody>
    </table>
    <div class="modal-actions">
      <button class="btn ghost" data-action="wr-plan">План на тиждень</button>
      <button class="btn" data-action="close-modal">Чудово</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* щонеділі, раз на тиждень — автопоказ підсумку поточного тижня (Пн–Нд) */
function weekReviewAuto() {
  try {
    if (!ACC.current) return;
    const now = new Date();
    if (now.getDay() !== 0) return;
    const g = G();
    if (g.weekReviewed === weekKey(now)) return;
    if (!document.getElementById('modalBackdrop').hidden) return;   // не перебивати відкриту модалку
    if (!document.getElementById('accBackdrop').hidden) return;
    const monday = mondayOf(today());
    if (!Object.keys(S.log).some(ds => ds >= fmtD(monday) && ds < fmtD(today()))) return;
    const w = weekReviewData(monday);
    if (!w.rows.some(r => r.sc.n > 0 || r.dn || r.fl)) return;       // тиждень порожній
    g.weekReviewed = weekKey(now); save();
    openWeekReview(monday);
  } catch (e) {}
}

/* ================= вигляд: КАЛЕНДАР ================= */
/* місяць: набрано vs максимально можливо (суми денних % по завданнях) */
function monthAgg(y, m) {
  let n = 0, got = 0, maxSum = 0, days = 0, planN = 0, planMax = 0;
  const d0 = fmtD(today());
  for (let d = new Date(y, m, 1); d.getMonth() === m; d = addDays(d, 1)) {
    const ds = fmtD(d);
    if (_paused(ds)) continue;
    const sc = score(ds);
    if (!sc.n) continue;
    planN += sc.n; planMax += sc.maxPct * sc.n;   // стала ціль місяця — по всіх днях з завданнями
    if (ds > d0) continue;
    days++; n += sc.n;
    got += sc.pct * sc.n;       // набрані % з усіма бонусами/штрафами
    maxSum += sc.maxPct * sc.n; // потенціал минулих днів
  }
  return { days, n, ach: n ? got / n : null,
           max: planN ? planMax / planN : null,        // стала ціль місяця
           maxPast: n ? maxSum / n : null };
}

function yearChartSVG() {
  const cy = new Date().getFullYear();
  const years = [...new Set([cy, ...Object.keys(S.log).map(ds => +ds.slice(0, 4))])].sort((a, b) => a - b);
  const COLY = ['#1b2018', '#a9c83a', '#5b9bd5', '#e8963c', '#9a7fd0', '#c05746'];
  const W = 760, H = 210, PL = 34, PR = 10, PT = 16, PB = 24;
  const iw = W - PL - PR, ih = H - PT - PB;
  const series = years.map((yr, i) => ({
    yr, c: COLY[i % COLY.length],
    vals: MONTHS_N.map((_, m) => { const st = monthAgg(yr, m); return st.ach == null ? null : Math.round(st.ach); })
  }));
  const maxV = Math.max(110, ...series.flatMap(s => s.vals.filter(v => v != null)));
  const X = m => +(PL + iw * (m + .5) / 12).toFixed(1);
  const Y = v => +(PT + ih * (1 - Math.min(maxV, v) / maxV)).toFixed(1);
  const grid = [0, 50, 100, 150].filter(v => v <= maxV).map(v => {
    const y = Y(v);
    return `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="#eef0e8" ${v ? 'stroke-dasharray="3 4"' : ''}/>
      <text x="${PL - 6}" y="${y + 3.5}" text-anchor="end" class="axis-lab">${v}%</text>`;
  }).join('');
  const xlbl = MONTHS_S.map((n, m) => `<text class="axis-lab" x="${X(m)}" y="${H - 6}" text-anchor="middle">${n}</text>`).join('');
  const lines = series.map(s => {
    const pts = s.vals.map((v, m) => ({ x: X(m), y: v == null ? 0 : Y(v), v, m }));
    const path = segGroups(pts).map(sg => smoothPath(sg)).join(' ');
    const dots = pts.filter(p => p.v != null).map(p =>
      `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="${s.c}"><title>${MONTHS_N[p.m]} ${s.yr}: ${p.v}%</title></circle>`).join('');
    return `<path d="${path}" fill="none" stroke="${s.c}" stroke-width="2" opacity="${s.yr === cy ? 1 : .5}"/>${dots}`;
  }).join('');
  const legend = `<div class="chart-legend">${series.map(s =>
    `<span><i class="lg" style="background:${s.c}"></i>${s.yr}</span>`).join('')}</div>`;
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}">${grid}${xlbl}${lines}</svg>${legend}`;
}

/* прогноз поточного місяця: набрані %, зважено по всіх запланованих днях місяця —
   минулі дні рахуються фактично, майбутні — за темпом останніх 7 днів
   («прогноз = якщо темп збережеться»). Повертає null, якщо місяць ще не почався. */
function monthForecast() {
  const now = new Date(), cy = now.getFullYear(), cm = now.getMonth();
  const d0 = fmtD(today());
  let got = 0, nEl = 0, nAll = 0;
  for (let d = new Date(cy, cm, 1); d.getMonth() === cm; d = addDays(d, 1)) {
    const ds = fmtD(d), sc = score(ds);
    if (!sc.n) continue;
    nAll += sc.n;
    if (ds <= d0) { nEl += sc.n; got += sc.pct * sc.n; }
  }
  if (!nAll || !nEl) return null;
  let g7 = 0, n7 = 0;
  for (let i = 0; i < 7; i++) {
    const sc = score(fmtD(addDays(today(), -i)));
    if (sc.n) { g7 += sc.pct * sc.n; n7 += sc.n; }
  }
  const pace = n7 ? g7 / n7 : got / nEl;
  const nFut = nAll - nEl;
  return { proj: Math.round((got + pace * nFut) / nAll),
           share: Math.round(got / nAll), pace: Math.round(pace), left: nFut };
}

/* теплова мапа року в стилі GitHub: 7 рядків (Пн–Нд) × ~53 колонки тижнів.
   Колір клітинки = % дня: сіре — без завдань/без відміток, блідо-червоне — 0% або
   провали ≥ виконаних, помаранч→лайм→зелений — 1–100%, бірюза — понад 100%. */
/* мобільна річна мапа: повернута вертикально — 7 колонок (Пн–Нд) × 53 рядки-тижні.
   Телефон гортaє вниз природно, клітинки великі й читабельні. */
function heatmapYearVertSVG(y) {
  const CW = 34, GAP = 5, ST = CW + GAP, PL = 44, PT = 24;
  const d0 = fmtD(today());
  const w0 = mondayOf(new Date(y, 0, 1));
  const seg = (a, b, u) => a.map((c, i) => Math.round(c + (b[i] - c) * u)).join(',');
  const col = sc => {
    if (sc.pct <= 0) return '#f0b9ae';
    if (sc.pct > 100) return '#2fbf71';
    const t = sc.pct / 100;
    const C = t < .5 ? [[232,150,60],[213,242,78]] : [[213,242,78],[125,176,92]];
    return `rgb(${seg(C[0], C[1], t < .5 ? t * 2 : (t - .5) * 2)})`;
  };
  const cells = [];
  for (let d = new Date(y, 0, 1); d.getFullYear() === y; d = addDays(d, 1)) {
    const ds = fmtD(d), sc = score(ds);
    const day = S.log[ds];
    let fl = 0;
    if (day) for (const e of Object.values(day)) if (e.fail) fl++;
    let fill = '#e8eae2';
    let txt = 'без завдань';
    if (_paused(ds)) { fill = '#c9d4e8'; txt = '⏸ пауза'; }
    else if (sc.n && ds <= d0) {
      if (!day) { txt = 'без відміток'; }
      else if (sc.pct <= 0 || (fl > 0 && fl >= sc.done)) { fill = '#f0b9ae'; txt = sc.pct + '%'; }
      else { fill = col(sc); txt = sc.pct + '%'; }
    } else if (sc.n) txt = 'попереду';
    const wk = Math.floor((d - w0) / 604800000);
    cells.push(`<rect x="${PL + dayIdx(d) * ST}" y="${PT + wk * ST}" width="${CW}" height="${CW}" rx="7"
      fill="${fill}"><title>${ds.split('-').reverse().join('.')}: ${txt}</title></rect>`);
  }
  const rows = Math.floor((new Date(y, 11, 31) - w0) / 604800000) + 1;
  const dlbl = DAYS.map((n, c) =>
    `<text class="hm-lab" x="${PL + c * ST + CW / 2}" y="${PT - 8}" text-anchor="middle">${n}</text>`).join('');
  const mlbl = MONTHS_S.map((n, m) =>
    `<text class="hm-lab" x="${PL - 8}" y="${PT + Math.floor((new Date(y, m, 1) - w0) / 604800000) * ST + CW / 2 + 4}" text-anchor="end">${n}</text>`).join('');
  const lg = ['#e8eae2', '#e8963c', '#d5f24e', '#7db05c', '#2fbf71'].map(c => `<i style="background:${c}"></i>`).join('');
  return `<svg class="chart-svg hm-svg hm-yvert" viewBox="0 0 ${PL + 7 * ST} ${PT + rows * ST + 4}">${dlbl}${mlbl}${cells.join('')}</svg>
    <div class="hm-legend"><span>менше</span>${lg}<span>більше</span>
      <span class="hm-hint">сіре — без даних · червоне — 0% або провали · бірюза — понад 100%</span></div>`;
}

function heatmapSVG(y) {
  if (typeof matchMedia === 'function' && matchMedia('(max-width:760px)').matches) return heatmapYearVertSVG(y);
  const CW = 11, GAP = 3, ST = CW + GAP, PL = 30, PT = 16;
  const d0 = fmtD(today());
  const w0 = mondayOf(new Date(y, 0, 1));
  const seg = (a, b, u) => a.map((c, i) => Math.round(c + (b[i] - c) * u)).join(',');
  const col = sc => {
    if (sc.pct <= 0) return '#f0b9ae';                               // 0%
    if (sc.pct > 100) return '#2fbf71';                              // понад 100%
    const t = sc.pct / 100;
    const C = t < .5 ? [[232,150,60],[213,242,78]] : [[213,242,78],[125,176,92]];
    return `rgb(${seg(C[0], C[1], t < .5 ? t * 2 : (t - .5) * 2)})`; // помаранч → лайм → зелений
  };
  const cells = [];
  for (let d = new Date(y, 0, 1); d.getFullYear() === y; d = addDays(d, 1)) {
    const ds = fmtD(d), sc = score(ds);
    const day = S.log[ds];
    let fl = 0;
    if (day) for (const e of Object.values(day)) if (e.fail) fl++;
    let fill = '#e8eae2';                                            // без завдань / без даних / майбутнє
    let txt = 'без завдань';
    if (_paused(ds)) { fill = '#c9d4e8'; txt = '⏸ пауза'; }
    else if (sc.n && ds <= d0) {
      if (!day) { txt = 'без відміток'; }
      else if (sc.pct <= 0 || (fl > 0 && fl >= sc.done)) { fill = '#f0b9ae'; txt = sc.pct + '%'; }
      else { fill = col(sc); txt = sc.pct + '%'; }
    } else if (sc.n) txt = 'попереду';
    cells.push(`<rect x="${PL + Math.floor((d - w0) / 604800000) * ST}" y="${PT + dayIdx(d) * ST}"
      width="${CW}" height="${CW}" rx="2.5" fill="${fill}"><title>${ds.split('-').reverse().join('.')}: ${txt}</title></rect>`);
  }
  const cols = Math.floor((new Date(y, 11, 31) - w0) / 604800000) + 1;
  const mlbl = MONTHS_S.map((n, m) =>
    `<text class="hm-lab" x="${PL + Math.floor((new Date(y, m, 1) - w0) / 604800000) * ST}" y="${PT - 5}">${n}</text>`).join('');
  const dlbl = DAYS.map((n, r) =>
    `<text class="hm-lab" x="${PL - 6}" y="${PT + r * ST + CW / 2 + 3}" text-anchor="end">${n}</text>`).join('');
  const lg = ['#e8eae2', '#e8963c', '#d5f24e', '#7db05c', '#2fbf71'].map(c => `<i style="background:${c}"></i>`).join('');
  return `<svg class="chart-svg hm-svg" viewBox="0 0 ${PL + cols * ST} ${PT + 7 * ST}">${mlbl}${dlbl}${cells.join('')}</svg>
    <div class="hm-legend"><span>менше</span>${lg}<span>більше</span>
      <span class="hm-hint">сіре — без даних · червоне — 0% або провали · бірюза — понад 100%</span></div>`;
}

/* теплова мапа місяця: великі клітинки, читабельно на мобільному */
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

function vCal() {
  const now = new Date(), cy = now.getFullYear(), cm = now.getMonth();
  const view = S.ui.calView || 'month';
  const seg = `<div class="chip-row cal-seg">${[['week', 'Тиждень'], ['month', 'Місяць'], ['year', 'Рік']]
    .map(([k, l]) => `<button class="chip${view === k ? ' sel' : ''}" data-action="cal-view" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (view === 'week') {
    const mon = addDays(mondayOf(today()), (S.ui.calWeekOff || 0) * 7);
    const end = addDays(mon, 6);
    return `<section class="card">
      <div class="card-head"><h3>Календар</h3>${seg}</div>
      <div class="pz-cal-head">
        <button class="nav-btn" data-action="cal-w-prev" title="попередній тиждень">‹</button>
        <b>${mon.getDate()}.${pad(mon.getMonth() + 1)} – ${end.getDate()}.${pad(end.getMonth() + 1)}.${end.getFullYear()}</b>
        <button class="nav-btn" data-action="cal-w-next" title="наступний тиждень">›</button>
      </div>
      ${weekCalHtml(mon)}
    </section>`;
  }
  if (view === 'month') {
    const y = S.ui.calY ?? cy, m2 = S.ui.calM ?? cm;
    return `<section class="card">
      <div class="card-head"><h3>Календар</h3>${seg}</div>
      <div class="pz-cal-head">
        <button class="nav-btn" data-action="cal-m-prev" title="попередній місяць">‹</button>
        <b>${MONTHS_N[m2]} ${y}</b>
        <button class="nav-btn" data-action="cal-m-next" title="наступний місяць">›</button>
      </div>
      ${monthCalHtml(y, m2)}
    </section>`;
  }
  const y = S.ui.calY || cy;
  const fc = y === cy ? monthForecast() : null;
  const tiles = MONTHS_N.map((n, m) => {
    if (y > cy || (y === cy && m > cm))
      return `<div class="cal-tile dim"><div class="cal-name">${n}</div><div class="cal-sub">попереду</div></div>`;
    const st = monthAgg(y, m);
    const fill = st.max ? Math.min(1, Math.max(0, st.ach) / st.max) : 0;
    return `<div class="cal-tile" title="${n} ${y}: ${st.days} дн. з завданнями">
      <i class="cal-fill" style="height:${Math.round(fill * 100)}%"></i>
      <div class="cal-name">${n}</div>
      ${st.days ? `<div class="cal-val">${Math.round(st.ach)}%</div>
        <div class="cal-sub">ціль ${Math.round(st.max)}% → набрано ${Math.round(st.ach)}%</div>`
        : st.max ? `<div class="cal-sub">ціль ${Math.round(st.max)}% · ще 0%</div>`
        : '<div class="cal-sub">немає даних</div>'}
    </div>`;
  }).join('');
  return `<section class="card" style="margin-bottom:14px">
    <div class="card-head"><h3>Календар року</h3>${seg}
      <div class="week-nav">
        <button class="nav-btn" data-action="cal-y-prev" title="попередній рік">‹</button>
        <b style="font-size:16px;min-width:52px;text-align:center">${y}</b>
        <button class="nav-btn" data-action="cal-y-next" title="наступний рік" ${y >= cy ? 'disabled style="opacity:.35"' : ''}>›</button>
      </div></div>
    <div class="muted" style="margin:-8px 0 12px">заливка плитки = скільки набрано від максимально можливого за місяць (виконані завдання + бонуси)</div>
    <div class="cal-grid">${tiles}</div>
    ${fc ? `<div class="muted fc-line" title="прогноз = якщо темп збережеться: майбутні дні місяця рахуються за темпом останніх 7 днів">📈 ${MONTHS_N[cm]}: прогноз ~<b>${fc.proj}%</b> від усіх днів місяця · вже назбирано ${fc.share}% · темп 7 днів ${fc.pace}%${fc.left ? ` · попереду ще ${fc.left} завдань` : ''}</div>` : ''}
  </section>
  <div class="wide-cols">
  <section class="card" style="margin-bottom:14px">
    <div class="card-head"><h3>Теплова мапа</h3>
      <div class="chip-row cal-seg">${[['year', 'Рік'], ['month', 'Місяць']]
        .map(([k, l]) => `<button class="chip${(S.ui.hmMode || 'month') === k ? ' sel' : ''}" data-action="hm-mode" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${(S.ui.hmMode || 'month') === 'month' ? (() => {
      const hm = S.ui.hmM != null ? S.ui.hmM : (y === cy ? cm : 0);
      return `<div class="pz-cal-head">
        <button class="nav-btn" data-action="hm-m-prev" title="попередній місяць">‹</button>
        <b>${MONTHS[hm]} ${y}</b>
        <button class="nav-btn" data-action="hm-m-next" title="наступний місяць" ${y >= cy && hm >= cm ? 'disabled style="opacity:.35"' : ''}>›</button>
      </div>` + heatmapMonthSVG(y, hm);
    })() : heatmapSVG(y)}
  </section>
  <section class="card">
    <div class="card-head"><h3>Продуктивність по місяцях</h3><span class="muted">усі роки з даними</span></div>
    <div class="chart-box">${yearChartSVG()}</div>
  </section>
  </div>`;
}

/* ================= відпустка / хвороба: календар з клік-вибором днів ================= */
function openPause() {
  const g = G();
  const paused = Object.keys(g.paused || {}).length;
  const selDs = fmtD(addDays(today(), S.ui.dayOffset || 0));
  if (!S.ui.pauseYM) {                                  // місяць, що переглядається в календарі паузи
    const sd = new Date(selDs + 'T12:00:00');
    S.ui.pauseYM = sd.getFullYear() * 12 + sd.getMonth();
  }
  const py = Math.floor(S.ui.pauseYM / 12), pm = S.ui.pauseYM % 12;
  const dim = new Date(py, pm + 1, 0).getDate();
  const off = dayIdx(new Date(py, pm, 1));              // Пн = 0
  const tds = fmtD(today());
  const cells = [];
  for (let i = 0; i < off; i++) cells.push('<span class="pz-d empty"></span>');
  for (let d = 1; d <= dim; d++) {
    const ds2 = fmtD(new Date(py, pm, d));
    const on = _paused(ds2);
    cells.push(`<span class="pz-d${on ? ' on' : ''}${ds2 === tds ? ' today' : ''}${ds2 === selDs ? ' sel' : ''}"
      data-action="pause-cal" data-ds="${ds2}"
      title="${ds2.split('-').reverse().join('.')}${on ? ' — на паузі · клік знімає' : ' — клік ставить на паузу'}">${d}</span>`);
  }
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `<h3>🏖 Відпустка / Хвороба</h3>
    <div class="muted" style="margin:-6px 0 12px">Дні паузи <b>не рахуються</b>: ні 0%, ні 100% — дня просто «не було». Серія 🔥 не рветься. <b>Клік по дню</b> ставить або знімає паузу.</div>
    <div class="pz-cal-head">
      <button class="nav-btn" data-action="pause-m-prev" title="попередній місяць">‹</button>
      <b>${MONTHS_N[pm]} ${py}</b>
      <button class="nav-btn" data-action="pause-m-next" title="наступний місяць">›</button>
    </div>
    <div class="pz-cal">
      ${['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map(w => `<span class="pz-dw">${w}</span>`).join('')}
      ${cells.join('')}
    </div>
    <div class="muted" style="margin-top:10px;font-size:12px">🟨 — дні на паузі${paused ? ` · усього: <b>${paused}</b>` : ''} · рамка — сьогодні</div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn ghost sm" data-action="pause-week" title="тиждень паузи від обраного дня">🏖 +7 днів від ${selDs.split('-').reverse().join('.')}</button>
      <button class="btn" data-action="close-modal">Готово</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* ================= графік шляху до звання за всі роки ================= */
/* помісячна серія індексу звання за всі роки (для графіка і хронології) */
function rankSeriesAll() {
  const now = new Date(), cy = now.getFullYear(), cm = now.getMonth();
  const keys = Object.keys(S.log).sort();
  let y0 = cy;
  if (keys.length) y0 = Math.min(cy, +keys[0].slice(0, 4));
  if (S.game && S.game.started) y0 = Math.min(y0, +S.game.started.slice(0, 4));
  const series = [];
  for (let y = y0; y <= cy; y++) {
    const lim = y === cy ? cm + 1 : 12;
    let me = 0, s105 = 0, s90 = 0, s80 = 0;
    const pts = [];
    for (let mth = 0; mth < lim; mth++) {
      const p = monthScore(y, mth);
      if (p >= 50) me += p >= 150 ? 3 : p >= 130 ? 2 : 1;
      s105 = p >= 105 ? s105 + 1 : 0;
      s90 = p >= 90 ? s90 + 1 : 0;
      s80 = p >= 80 ? s80 + 1 : 0;
      if (s105 === 2) { me += 1; s105 = 0; }
      if (s90 === 3) { me += 1; s90 = 0; }
      if (s80 === 5) { me += 1; s80 = 0; }
      pts.push({ m: mth, idx: Math.min(56, me) });
    }
    if (pts.length) series.push({ y, pts });
  }
  return { series, cy };
}


/* ---------------- розділ «Підтримка» — Monobank ---------------- */
const MONO_JAR = 'https://send.monobank.ua/jar/8nUosFWCgF';
const MONO_CARD = '4874 1000 3534 8542';
function vSupport() {
  return `<section class="card supp-card">
    <div class="supp-hero">
      <div class="supp-ico">🇺🇦☕</div>
      <h3>Підтримати розробника</h3>
    </div>
    <p class="supp-text">Усі мої програми повністю безкоштовні, працюють офлайн і без жодної реклами.
    Якщо мій софт виявився корисним або заощадив тобі час — тут можна пригостити мене кавою
    та підтримати вихід нових проєктів і оновлень. Дякую кожному!</p>
    <a class="btn lime supp-jar" href="${MONO_JAR}" target="_blank" rel="noopener">🔗 Відкрити банку Monobank</a>
    <div class="supp-cardno">
      <div class="muted" style="font-size:11.5px">💳 Номер картки банки</div>
      <div class="supp-numrow">
        <b class="supp-num">${MONO_CARD}</b>
        <button class="btn ghost sm" data-action="supp-copy">копіювати</button>
      </div>
    </div>
    <div class="muted" style="font-size:11.5px;margin-top:14px">Банка відкривається у браузері — там Apple Pay / Google Pay або картка будь-якого банку.</div>
  </section>
  <section class="card" style="margin-top:16px">
    <div class="card-head"><h3>👋 Про розробника</h3></div>
    <div style="font-size:14px;line-height:1.65;color:var(--ink)">
      <p style="margin:0 0 10px">Привіт! Я — незалежний український розробник. «Трекер дня» я зробив для себе:
      хотів трекер звичок, де дисципліна відчувається не як нудні галочки, а як служба — зі званнями,
      серіями та чесними правилами. Сподобалося — тепер він і в тебе.</p>
      <p style="margin:0 0 10px">Застосунок живе без реклами та підписок. Якщо маєш ідею, знайшов помилку
      або просто хочеш сказати дякую — пиши, я читаю все:</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin:12px 0">
        <a class="btn ghost" href="mailto:dailytracker.ua@gmail.com" style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">✉️ dailytracker.ua@gmail.com</a>
        <a class="btn ghost" href="https://treker.pp.ua" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">🌐 treker.pp.ua</a>
      </div>
      <div class="muted" style="font-size:12px">Зроблено в Україні 🇺🇦 · версія ${typeof VER !== 'undefined' ? VER : ''}</div>
    </div>
  </section>`;
}

function openRankChart() {
  ensureRankPatch();
  const { series, cy } = rankSeriesAll();
  const YCOL = ['#a9c83a', '#6db3e8', '#e8a23a', '#b98fe8', '#e86a5e', '#5ec8b8'];
  const total = series.reduce((a, s) => a + s.pts.length, 0);
  const rk = rankInfo();
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  if (!total) {
    m.innerHTML = `<h3>Шлях до звання</h3>
      <div class="muted" style="padding:30px 0">даних ще немає — почни виконувати завдання, і тут з'явиться графік сходження від Рекрута до Нескореного Світла.</div>
      <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
    document.getElementById('modalBackdrop').hidden = false;
    return;
  }
  const H = 330, PL = 118, PR = 22, PT = 20, PB = 46;
  const W = Math.max(980, PL + total * 36 + PR);      // ≥36px на місяць — довгі історії гортaються, не зжимаються
  const xi = i => PL + (total === 1 ? (W - PL - PR) / 2 : i * (W - PL - PR) / (total - 1));
  const GB = [3, 11, 15, 18, 22, 29, 34, 38, 42, 49, 52];   // межі складів звань
  const rawMax = Math.max(1, ...series.flatMap(s => s.pts.map(p => p.idx)), rankBestOf(cy));
  const yMax = Math.min(56, GB.find(b => b > rawMax) ?? 56);   // вісь під фактичний максимум — графік на весь простір
  const yi = idx => PT + (1 - Math.min(yMax, idx) / yMax) * (H - PT - PB);
  const GLBL = { r: 'рядовий', s: 'сержант', oj: 'мол.офіцер', os: 'ст.офіцер', og: 'офіцер',
                 h: 'генерал', k: 'командир', a: 'адмірал', w: 'воєнач.', c: 'команд.', n: 'нестям.', e: 'елітний' };
  const GKEY = i => i <= 2 ? 'r' : i <= 10 ? 's' : i <= 14 ? 'oj' : i <= 17 ? 'os' : i <= 21 ? 'og' : i <= 28 ? 'h' : i <= 33 ? 'k' : i <= 37 ? 'a' : i <= 41 ? 'w' : i <= 48 ? 'c' : i <= 51 ? 'n' : 'e';
  const MAB = ['СІЧ','ЛЮТ','БЕР','КВІ','ТРА','ЧЕР','ЛИП','СЕР','ВЕР','ЖОВ','ЛИС','ГРУ'];
  const MNM = (typeof MONTHS_N !== 'undefined') ? MONTHS_N : MAB;
  let svg = '';
  GB.filter(b => b <= yMax).forEach(b => {
    svg += `<line x1="${PL}" y1="${yi(b)}" x2="${W - PR}" y2="${yi(b)}" stroke="rgba(120,130,110,.22)" stroke-dasharray="4 4"/>`;
    svg += `<text x="${PL - 8}" y="${yi(b) + 3.5}" text-anchor="end" font-size="9.5" font-weight="700" fill="rgba(110,120,105,.85)">№${b} · ${GLBL[GKEY(b)]}</text>`;
  });
  svg += `<text x="${PL - 8}" y="${yi(0) + 3.5}" text-anchor="end" font-size="9.5" font-weight="700" fill="rgba(110,120,105,.85)">№0 · рекрут</text>`;
  svg += `<line x1="${PL}" y1="${yi(0)}" x2="${W - PR}" y2="${yi(0)}" stroke="rgba(120,130,110,.35)"/>`;
  let xi_ = 0;
  series.forEach((s, si) => {
    const col = YCOL[si % YCOL.length];
    const line = s.pts.map((p, j) => `${xi(xi_ + j)},${yi(p.idx)}`);
    svg += `<polygon points="${xi(xi_)},${yi(0)} ${line.join(' ')}" fill="${col}" opacity=".07"/>`;
    svg += `<polyline points="${line.join(' ')}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.pts.forEach((p, j) => {
      const d = p.idx - (j ? s.pts[j - 1].idx : 0);
      svg += `<circle cx="${xi(xi_ + j)}" cy="${yi(p.idx)}" r="3.6" fill="${col}" stroke="rgba(255,255,255,.85)" stroke-width="1.2"><title>${MNM[p.m]} ${s.y} — ${rankOf(p.idx)} №${p.idx}${d ? ` (+${d} міс.)` : ''}</title></circle>`;
      svg += `<text x="${xi(xi_ + j)}" y="${H - PB + 14}" text-anchor="middle" font-size="8.5" fill="rgba(110,120,105,.75)">${MAB[p.m]}</text>`;
    });
    const mid = xi_ + (s.pts.length - 1) / 2;
    svg += `<text x="${xi(mid)}" y="${H - PB + 32}" text-anchor="middle" font-size="13" font-weight="800" fill="${col}">${s.y}</text>`;
    const last = s.pts[s.pts.length - 1];
    const labIdx = (s.y === cy) ? Math.max(last.idx, rankBestOf(cy)) : last.idx;
    const labY = yi((s.y === cy) ? labIdx : last.idx);
    const curTag = (s.y === cy) ? ` · зараз` : '';
    if (s.y === cy) svg += `<circle cx="${xi(xi_ + s.pts.length - 1)}" cy="${yi(last.idx)}" r="7" fill="none" stroke="${col}" stroke-width="2" opacity=".55"/>`;
    svg += `<text x="${xi(xi_ + s.pts.length - 1)}" y="${labY - 10}" text-anchor="end" font-size="11" font-weight="800" fill="${col}">${rankOf(labIdx)} №${labIdx}${curTag}</text>`;
    if (si < series.length - 1) {
      const bx = xi(xi_ + s.pts.length - 1) + (xi(xi_ + s.pts.length) - xi(xi_ + s.pts.length - 1)) / 2;
      svg += `<line x1="${bx}" y1="${PT}" x2="${bx}" y2="${H - PB}" stroke="rgba(120,130,110,.3)" stroke-dasharray="4 4"/>`;
    }
    xi_ += s.pts.length;
  });
  const curIdx = rk.idx, col = rankColor(curIdx);
  const totMe = series.reduce((a, s) => a + s.pts[s.pts.length - 1].idx, 0);
  const bestS = series.reduce((b, s) => s.pts[s.pts.length - 1].idx > (b?.pts[b.pts.length - 1].idx ?? -1) ? s : b, null);
  const bigIns = (typeof accInsigniaSvg === 'function') ? accInsigniaSvg(curIdx, 120, 164)
    : `<svg width="120" height="164" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${col}" stroke-width="2"/>${rankInsignia(curIdx)}</svg>`;
  m.innerHTML = `<h3>Шлях до звання</h3>
    <div class="rk-pages" id="rkPages">
      <div class="rk-page rk-face">
        <div class="rk-big">${bigIns}</div>
        <div class="rk-big-name" style="color:${col}">${rankOf(curIdx)} №${curIdx}</div>
        <div class="rk-big-sub">${GROUP_N[RANK_G(curIdx)]} · ${cy} рік</div>
        <div class="rk-big-prog">${rk.ladderNeed ? `щоб стати «${rankOf(rk.ladderNext)}», цього місяця виконуй хоча б ${rk.ladderNeed}% завдань щодня` : 'ти на вершині цього року 🏆'}</div>
        <div class="rk-hint">‹ гортай убік — там статистика ›</div>
      </div>
      <div class="rk-page rk-statp">
        <div class="rk-statline">балів за всю кар'єру: <b>${totMe}</b>${bestS ? ` · найкращий рік: <b>${bestS.y}</b>` : ''}</div>
        <div class="rk-chart">
          <div class="rk-nav"><button class="btn ghost sm" id="rkPrev" title="попередні роки">‹</button>
            <button class="btn ghost sm" id="rkNext" title="наступні роки">›</button></div>
          <div class="rk-scroll"><svg viewBox="0 0 ${W} ${H}" style="width:${W}px;height:auto;display:block">${svg}</svg></div>
        </div>
        <div class="muted" style="font-size:10.5px;margin-top:6px">бали дають за місяці: половина завдань — +1, дуже добрий — +2, супер — +3 · 1 січня все починається з нуля</div>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="timeline">🧭 Хронологія</button>
      <button class="btn ghost" data-action="tab" data-tab="hero">Відкрити Героя</button>
      <button class="btn" data-action="close-modal">Закрити</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  const rkBox = m.querySelector('.rk-scroll');
  rkBox.addEventListener('wheel', e => {                    // колесо миші гортaє роки вліво/вправо
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rkBox.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  setTimeout(() => { rkBox.scrollLeft = rkBox.scrollWidth; }, 30);   // одразу показуємо поточну позицію, а не січень
  const step = () => Math.max(300, rkBox.clientWidth * 0.7);
  m.querySelector('#rkPrev').onclick = () => rkBox.scrollBy({ left: -step(), behavior: 'smooth' });
  m.querySelector('#rkNext').onclick = () => rkBox.scrollBy({ left: step(), behavior: 'smooth' });
}

/* ================= хронологія кар'єри: старт → звання → рідкісні досягнення ================= */
function openTimeline() {
  ensureRankPatch();
  const g_ = G();
  const ev = [];
  const firstLog = Object.keys(S.log).sort()[0];
  const start = g_.started || firstLog;
  if (start) ev.push({ t: start, icon: '🚀', title: 'Старт шляху', sub: 'перший день у трекері', kind: 'start' });
  const { series } = rankSeriesAll();
  series.forEach(s => s.pts.forEach((p, j) => {
    const prev = j ? s.pts[j - 1].idx : 0;
    if (p.idx > prev) {
      const endM = fmtD(new Date(s.y, p.m + 1, 0));
      for (let k = prev + 1; k <= p.idx; k++)
        ev.push({ t: endM, idx: k, title: `${rankOf(k)} №${k}`, sub: GROUP_N[RANK_G(k)] + ' · ' + s.y, kind: 'rank' });
    }
  }));
  if (typeof ACHS !== 'undefined') {
    ACHS.filter(a => g_.ach[a.id] && (ACH_BONUS[a.id] ?? 0) >= 0.5)
      .sort((a, b) => (ACH_BONUS[b.id] ?? 0) - (ACH_BONUS[a.id] ?? 0))
      .slice(0, 14)
      .forEach(a => ev.push({ t: fmtD(new Date(g_.ach[a.id])), icon: a.i, title: a.n,
        sub: 'рідкісне досягнення', kind: 'ach' }));
  }
  (g_.pbonus || []).forEach(b => ev.push({ t: fmtD(new Date(b.ts)), icon: b.i,
    title: `${b.n} №${b.num}`, sub: `персональна відзнака · +${b.p}%`, kind: 'pbonus' }));
  ev.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  if (!ev.length) {
    m.innerHTML = `<h3>Хронологія</h3><div class="muted" style="padding:30px 0">поки порожньо — стартуй, і тут з'явиться твоя історія.</div>
      <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
    document.getElementById('modalBackdrop').hidden = false;
    return;
  }
  const badge = e => {
    if (e.kind === 'rank') {
      const col = rankColor(e.idx);
      return `<svg class="tl-ins" width="46" height="64" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#1c2318" stroke="${col}" stroke-width="2.5"/>${rankInsignia(e.idx)}</svg>`;
    }
    return `<span class="tl-badge tl-badge-${e.kind}">${e.icon}</span>`;
  };
  const track = ev.map((e, i) => `<div class="tl-ev tl-${e.kind} ${i % 2 ? 'tl-dn' : 'tl-up'}">
      <div class="tl-card">${badge(e)}<b>${esc(e.title)}</b><span title="${esc(e.sub)}">${esc(e.sub)}</span>
        <em>${e.t.split('-').reverse().join('.')}</em></div>
      <div class="tl-dot"></div>
    </div>`).join('');
  m.innerHTML = `<h3>🏛 Стіна пошани · Хронологія шляху</h3>
    <div class="muted" style="margin:-8px 0 8px">${ev.filter(e => e.kind === 'rank').length} звань · ${ev.filter(e => e.kind === 'ach').length} найрідкісніших досягнень · гортай горизонтально →</div>
    <div class="tl"><div class="tl-track">${track}</div></div>
    <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
  const tlBox = m.querySelector('.tl');                       // колесо миші гортaє стрічку вліво/вправо
  tlBox.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tlBox.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
}


/* ---------- PNG-картка профілю для інста-сторіс (1080×1920) ---------- */
/* інстаграм-сторінка проєкту — відгуки в дірект */
const IG_URL = 'https://instagram.com/trekerdnya';   // коли з’явиться інстаграм — перемкнути відгуки сюди
const FB_MAIL = 'dailytracker.ua@gmail.com';

/* спільні дані для шар-картки */
function accShareData() {
  const g = (typeof G === 'function') ? G() : {};
  const lv = g.level || (typeof xpLevel === 'function' ? xpLevel(g.totalXP || 0) : 0);
  const achN = Object.keys(g.ach || {}).length;
  return { lv, achN };
}
function accInsigniaSvg(idx, w, h) {
  if (typeof rankInsignia !== 'function' || !rankInsignia(idx)) return '';   // рекрут — чистий погон, рамка не потрібна
  const col = typeof rankColor === 'function' ? rankColor(idx) : '#a9c83a';
  return `<svg width="${w}" height="${h}" viewBox="0 0 70 96" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="62" height="88" rx="8" fill="#1c2418" stroke="${col}" stroke-width="3"/>${rankInsignia(idx)}</svg>`;
}

async function accSharePng() {
  const p = ACC.accounts[ACC.current]?.profile || {};
  const n = Object.keys(S.log || {}).length;
  const done = Object.values(S.log || {}).reduce((a, d) =>
    a + Object.values(d || {}).filter(e => e?.done).length, 0);
  const si = (typeof streakInfo === 'function') ? streakInfo() : { n: streakDays() };
  const rk = (typeof rankInfo === 'function') ? rankInfo() : null;
  const rcol = rk && typeof rankColor === 'function' ? rankColor(rk.idx) : '#a9c83a';
  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1920;
  const x = cv.getContext('2d');
  // фон: власне фото користувача (як у застосунку), поверх — темна пелена для читабельності
  let bgImg = null;
  if (p.bg) {
    try {
      const src = p.bg.startsWith('data:') || p.bg.startsWith('http') ? p.bg : p.bg;
      bgImg = await new Promise(res => {
        const im = new Image();
        im.onload = () => res(im); im.onerror = () => res(null);
        im.src = src;
        setTimeout(() => res(null), 4000);
      });
    } catch (e) { bgImg = null; }
  }
  if (bgImg) {
    const sc = Math.max(1080 / bgImg.width, 1920 / bgImg.height);
    x.drawImage(bgImg, (1080 - bgImg.width * sc) / 2, (1920 - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
    const dim = x.createLinearGradient(0, 0, 0, 1920);
    dim.addColorStop(0, 'rgba(12,16,10,.72)'); dim.addColorStop(.5, 'rgba(12,16,10,.8)'); dim.addColorStop(1, 'rgba(12,16,10,.88)');
    x.fillStyle = dim; x.fillRect(0, 0, 1080, 1920);
  } else {
    const g = x.createLinearGradient(0, 0, 1080, 1920);
    g.addColorStop(0, '#3c4a38'); g.addColorStop(.5, '#232b20'); g.addColorStop(1, '#151b13');
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  }

  // смужки текстури
  x.strokeStyle = 'rgba(255,255,255,.03)'; x.lineWidth = 2;
  for (let i = 0; i < 1080; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1920); x.stroke(); }
  // аватар у колі
  const cx = 540, cy = 560, r = 220;
  x.save();
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.closePath(); x.clip();
  if (p.photo) {
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = p.photo; });
      const sc = Math.max(2 * r / im.width, 2 * r / im.height);
      x.drawImage(im, cx - im.width * sc / 2, cy - im.height * sc / 2, im.width * sc, im.height * sc);
    } catch { x.fillStyle = '#39443a'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  } else {
    x.fillStyle = '#39443a'; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    x.font = '180px serif'; x.textAlign = 'center'; x.fillText('🧍', cx, cy + 60);
  }
  x.restore();
  x.beginPath(); x.arc(cx, cy, r + 6, 0, 7); x.lineWidth = 10; x.strokeStyle = '#d5f24e'; x.stroke();
  // інсигнія звання — у правому нижньому кутку кола фото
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
  }
  // середній відсоток усіх днів — ключова метрика (майбутній рейтинг будуватиметься на ній)
  const cg = (typeof computeGame === 'function') ? computeGame() : {};
  const avgP = cg.avgPct || 0;
  x.fillStyle = 'rgba(213,242,78,.12)';
  x.beginPath(); x.roundRect(140, 1200, 800, 74, 22); x.fill();
  x.fillStyle = '#d5f24e'; x.font = '800 40px system-ui, sans-serif';
  x.fillText('СЕРЕДНІЙ РЕЗУЛЬТАТ: ' + avgP + '%', 540, 1250);
  // статистика — 2×2
  const stats = [[n, 'днів історії'], [done, 'завдань виконано'], [si.n, 'днів серії ≥80%'], [sd.achN, 'нагород']];
  stats.forEach(([v, l], i) => {
    const bx = 170 + (i % 2) * 380, by = 1320 + Math.floor(i / 2) * 200;
    x.fillStyle = 'rgba(255,255,255,.07)';
    x.beginPath(); x.roundRect(bx, by, 340, 190, 28); x.fill();
    x.fillStyle = '#d5f24e'; x.font = '800 76px system-ui, sans-serif';
    x.fillText(String(v), bx + 170, by + 95);
    x.fillStyle = '#b9c3b2'; x.font = '500 30px system-ui, sans-serif';
    x.fillText(l, bx + 170, by + 150);
  });
  // футер
  x.fillStyle = '#d5f24e'; x.font = '800 44px system-ui, sans-serif';
  x.fillText('🌱 Трекер дня', 540, 1720);
  x.fillStyle = '#8a947f'; x.font = '500 30px system-ui, sans-serif';
  x.fillText('treker.pp.ua', 540, 1775);
  // поширити через нативне меню (інстаграм, телеграм…) — або завантажити PNG
  cv.toBlob(async blob => {
    if (!blob) return;
    const file = new File([blob], 'treker-dnya-story.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Мій прогрес · Трекер дня' });
        return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.download = 'treker-dnya-story.png';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    if (typeof gToast === 'function') gToast('📸', 'Картка збережена', 'пости в сторіс і тегай друзів');
  }, 'image/png');
}

/* ================= акаунт: редагування пароля ================= */
function openAccEdit() {
  const p = ACC.accounts[ACC.current]?.profile || {};
  const n = Object.keys(S.log || {}).length;
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.classList.add('wide', 'accwide');
  const si = (typeof streakInfo === 'function') ? streakInfo() : { n: streakDays() };
  const rk = (typeof rankInfo === 'function') ? rankInfo() : null;
  const rcol = rk && typeof rankColor === 'function' ? rankColor(rk.idx) : '#a9c83a';
  const done = Object.values(S.log || {}).reduce((a, d) =>
    a + Object.values(d || {}).filter(e => e?.done).length, 0);
  const sd = accShareData();
  const locTxt = [p.city, p.region ? p.region + ' обл.' : ''].filter(Boolean).join(', ');
  const meta0 = p.bday ? 'нар. ' + p.bday.split('-').reverse().join('.') + accAge(p.bday) : '';
  const metaTxt = [meta0, locTxt].filter(Boolean).join(' · ');
  const meta = esc(metaTxt) + ` <button class="acc-editname" data-action="acc-locedit" title="змінити місце">✎</button>`;
  const cloud = cloudOn();
  const row = (id, ico, title, tag, body) => `<div class="acc-block">
      <button class="acc-bh acc-coll-h" data-action="acc-coll" data-t="${id}" aria-expanded="false" aria-controls="${id}">
        <span aria-hidden="true">${ico}</span><span class="acc-caption">${title}${tag ? `<i class="acc-tag${tag[1] ? ' on' : ''}">${tag[0]}</i>` : ''}</span>
        <span class="acc-coll-ico" aria-hidden="true">▸</span>
      </button>
      <div class="acc-detail" id="${id}" hidden>${body}</div>
    </div>`;
  m.innerHTML = `<h3>Профіль</h3>
   <div class="acc-body">
    <div class="acc-hero2" style="${accBgStyle(p)}">
      <button class="acc-ph2" data-action="acc-photo-set" title="змінити фото профілю">${p.photo ? `<img src="${p.photo}">` : '🧍'}<i class="acc-ph2-edit">✎</i></button>
      <input type="file" id="accEditPhotoFile" accept="image/*" hidden>
      <div class="acc-hero-mid">
        <b>${esc(p.name || 'Мій акаунт')} <button class="acc-editname" data-action="acc-rename" title="перейменувати">✎</button></b>
        <span>${metaTxt ? meta : 'особистий профіль'}</span>
        <div class="acc-rankrow">${rk ? `<span class="acc-ins">${accInsigniaSvg(rk.idx, 18, 25)}</span><em style="color:${rcol}">${rankOf(rk.idx)}</em>` : ''}${sd.lv ? `<i>· рівень ${sd.lv}</i>` : ''}</div>
      </div>
    </div>
    <div class="acc-stats">
      <div class="acc-stat"><b>${n}</b><span>днів історії</span></div>
      <div class="acc-stat"><b>${done}</b><span>виконано</span></div>
      <div class="acc-stat"><b>${si.n}</b><span>серія ≥80%</span></div>
      <div class="acc-stat"><b>${sd.achN}</b><span>нагород</span></div>
    </div>

    <div class="acc-group">Синхронізація та захист</div>
    ${row('accCloudBody', '☁', 'Хмарна синхронізація', cloud ? ['Google', 1] : ['Лише на пристрої', 0],
      cloud
        ? `<div class="acc-cloud"><span class="acc-cloud-em">☁ ${esc(supaUser.email || 'Google-акаунт')}</span>
            ${typeof cloudIsDown === 'function' && cloudIsDown()
              ? '<span class="cloud-warn">⚠ хмара тимчасово недоступна — дані безпечно лишаються на цьому пристрої</span>'
              : '<span class="muted">прогрес синхронізується між пристроями</span>'}
            <button class="btn ghost sm" data-action="cloud-out">вийти з Google</button></div>`
        : `<div class="acc-cloud"><span class="muted">Дані лише на цьому пристрої. Увійди — і прогрес синхронізується між телефоном і комп'ютером.</span>
            <button class="btn sm" data-action="cloud-in">🔵 Увійти через Google</button></div>`)}
    ${row('accPwBody', '🔒', 'Пароль профілю', p.pw ? ['увімкнено', 1] : ['без пароля', 0],
      `${p.pw
        ? `<div class="f-row"><label>Поточний пароль</label>
            <input type="password" id="accCurPw" class="acc-in" placeholder="поточний пароль" autocomplete="current-password"></div>`
        : `<div class="muted" style="margin:2px 0 10px">Акаунт відкривається без запиту — можеш встановити пароль нижче.</div>`}
      <div class="f-row"><label>Новий пароль</label>
        <input type="password" id="accNewPw" class="acc-in" placeholder="Щонайменше 12 символів" autocomplete="new-password"></div>
      <div class="f-row"><label for="accRepeatPw">Повтори пароль</label>
        <input type="password" id="accRepeatPw" class="acc-in" autocomplete="new-password"></div>
      <p class="muted">Пароль блокує відкриття профілю, але не шифрує дані чи резервні копії. Не використовуй пароль Google.</p>
      <div class="acc-err" id="accEditErr" hidden></div>
      <div class="acc-pw-row">
        ${p.pw ? '<button class="btn ghost danger-t" data-action="acc-pw-del">Видалити пароль</button>' : ''}
        <button class="btn" data-action="acc-pw-save">Зберегти пароль</button>
      </div>`)}

    <div class="acc-group">Оформлення</div>
    ${row('accNavBody', '☷', 'Нижня панель', ['Вкладки на телефоні', 0], navSettings())}
    ${row('accBgBody', '🖼', 'Фон верхньої панелі', p.bg ? ['увімкнено', 1] : '',
      `<div class="acc-mng">
        <button class="btn ghost sm" data-action="acc-bgpick">📷 ${p.bg ? 'Змінити фото' : 'Завантажити фото'}</button>
        ${p.bg ? '<button class="btn ghost sm" data-action="acc-bgdel">🗑 Прибрати</button>' : ''}
      </div>
      <div class="bg-presets">${[1,2,3,4,5,6,7].map(n =>
        `<button class="bgp${p.bg === 'bg-presets/bg' + n + '.jpg' ? ' on' : ''}" data-action="acc-bgpreset" data-n="${n}"
          style="background-image:url('bg-presets/bg${n}.jpg')" title="готовий фон ${n}"></button>`).join('')}</div>
      ${p.bg
        ? `<div class="f-row" style="margin-top:8px"><label>Видимість фото: <b id="bgOpV">${p.bgOp == null ? 45 : p.bgOp}%</b></label>
            <input type="range" class="f-range" min="10" max="90" step="5" value="${p.bgOp == null ? 45 : p.bgOp}" oninput="bgOpLive(this)"></div>
          <div class="bg-crop" id="bgCrop"><div class="bg-crop-img" id="bgCropImg"></div><div class="bg-crop-ov"></div></div>
          <div class="bg-crop-tag">Перетягни фото, щоб вибрати кадр</div>`
        : '<div class="muted" style="font-size:11.5px;margin-top:6px">своя фотографія фоном верхньої панелі трекера</div>'}`)}
    <div class="acc-block">
      <div class="acc-bh">🎨 Тема</div>
      <div class="acc-mng" style="margin-top:8px">
        ${[['light','🌿 Світла'],['dark','🌙 Темна'],['sand','🏜 Пісочна']].map(([k, l]) =>
          `<button class="btn ghost sm${(S.game.theme || 'light') === k ? ' acc-theme-on' : ''}" data-action="acc-theme" data-v="${k}">${l}</button>`).join('')}
      </div>
    </div>
    <div class="acc-block">
      <div class="acc-bh">❄️ Сніг</div>
      <div class="acc-mng" style="margin-top:8px">
        <button class="btn ghost sm${localStorage.getItem('tdSnowOn') === '1' ? ' acc-theme-on' : ''}" data-action="snow-toggle">${localStorage.getItem('tdSnowOn') === '1' ? 'увімкнено ✓' : 'вимкнено'}</button>
      </div>
      <div class="muted" style="font-size:11.5px;margin-top:6px">жартівлива фіча: у нас сніг іде, навіть коли надворі його немає. Чим довше сидиш у програмі — тим більше насипає</div>
    </div>

    <div class="acc-group">Сповіщення</div>
    <div class="acc-block">
      <div class="acc-bh">💬 Цитата дня щодня</div>
      <div class="qnotif-row">
        <input type="time" id="qNotifTime" class="acc-in" value="${(S.game.qNotif && S.game.qNotif.time) || '09:00'}">
        <button class="btn ghost sm${S.game.qNotif && S.game.qNotif.on ? ' acc-theme-on' : ''}" data-action="qnotif-toggle">${S.game.qNotif && S.game.qNotif.on ? 'увімкнено ✓' : 'вимкнено'}</button>
      </div>
      <div class="muted" style="font-size:11.5px;margin-top:6px">щодня об вибраній годині приходить цитата дня — сповіщенням, навіть коли трекер згорнутий</div>
    </div>

    <div class="acc-group">Дії</div>
    <div class="acc-grid">
      <button class="acc-act" data-action="acc-share"><i>📤</i><span>Поділитись прогресом</span></button>
      <button class="acc-act" data-action="acc-export"><i>💾</i><span>Зберегти копію</span></button>
      <button class="acc-act" data-action="acc-import"><i>📂</i><span>Імпорт із файлу</span></button>
      <button class="acc-act" data-action="acc-list"><i>👥</i><span>Перемкнути профіль</span></button>
      <button class="acc-act" data-action="bonus-code"><i>🎁</i><span>Бонус-код</span></button>
      <button class="acc-act" data-action="tour-again"><i>🎓</i><span>Навчання ще раз</span></button>
      <button class="acc-act" data-action="acc-rate-open"><i>💬</i><span>Залишити відгук</span></button>
      <button class="acc-act" data-action="acc-exit-site"><i>↗</i><span>На головний сайт</span></button>
    </div>

    <details class="acc-preview"><summary>Переглянути картку прогресу</summary>
    <div class="acc-share-card shc" style="${accBgStyle(p)}">
      ${p.bg ? '' : '<div class="shc-glow"></div>'}
      <div class="shc-ph"${p.bg ? ' style="border-color:rgba(255,255,255,.55)"' : ''}>${p.photo ? `<img src="${p.photo}">` : '🧍'}</div>
      <b class="shc-name">${esc(p.name || 'Мій акаунт')}</b>
      <div class="shc-rankrow">
        ${rk ? `<span class="shc-ins">${accInsigniaSvg(rk.idx, 24, 33)}</span>` : ''}
        <span class="shc-rank" style="color:${rcol}">${rk && typeof rankOf === 'function' ? rankOf(rk.idx) : ''}</span>
        ${sd.lv ? `<span class="shc-lv">рівень ${sd.lv}</span>` : ''}
      </div>
      <div class="shc-avg">середній результат: <b>${(typeof computeGame === 'function' ? computeGame().avgPct : 0)}%</b></div>
      <div class="shc-stats">
        <div><b>${n}</b><span>днів</span></div>
        <div><b>${done}</b><span>завдань</span></div>
        <div><b>${si.n}</b><span>серія</span></div>
        <div><b>${sd.achN}</b><span>нагород</span></div>
      </div>
      <div class="shc-foot">🌱 Трекер дня</div>
    </div>

    </details>
    <details class="acc-preview"><summary class="acc-group acc-danger-h">Скидання та видалення</summary>
    <div class="acc-mng acc-danger">
      <button class="btn ghost danger-t sm" data-action="new-game" title="скинути весь прогрес — про завдання спитає окремо">↻ Нова гра</button>
      <button class="btn ghost danger-t sm" data-action="acc-delme" title="видалити цей акаунт з усіма даними назавжди">🗑 Видалити акаунт</button>
    </div>
    </details>
   </div>
   <footer class="acc-footer">
     <div class="acc-ver">Трекер дня · v${window.VER}</div>
     <button class="btn lime" data-action="close-modal">Закрити</button>
   </footer>`;
  document.getElementById('modalBackdrop').hidden = false;
  m.scrollTop = 0;
  document.getElementById('accEditPhotoFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const photo = await openAvatarCropper(f);
    if (!photo) return;
    const prof = ACC.accounts[ACC.current]?.profile;
    if (!prof) return;
    prof.photo = photo;
    if (typeof G === 'function') G().photo = photo;
    persistAcc();
    openAccEdit();
    render();
  };
}

/* ---------------- графік окремого завдання за весь час ---------------- */
function openTaskChart(id) {
  const t = S.tasks.find(x => x.id === id);
  if (!t) return;
  const ds0 = fmtD(today());
  let d0 = t.from && t.from < ds0 ? t.from : ds0;
  const lk = Object.keys(S.log).sort();
  if (lk[0] && lk[0] < d0) d0 = lk[0];
  const days = [];
  for (let d = new Date(d0 + 'T12:00:00'); fmtD(d) <= ds0; d = addDays(d, 1))
    if (taskOn(t, fmtD(d))) days.push(d);
  let done = 0, fail = 0, vSum = 0, maxV = 0, cur = 0, best = 0;
  const rows = days.map(d => {
    const ds = fmtD(d), e = entry(ds, t.id) || {};
    let st = 'miss';
    if (e.done) { st = 'done'; done++; cur++; if (cur > best) best = cur; }
    else { if (e.fail) { st = 'fail'; fail++; } cur = 0; }
    const v = e.value || 0; vSum += v; if (v > maxV) maxV = v;
    return { ds, st, v };
  });
  const sched = rows.length, pct = sched ? Math.round(done / sched * 100) : 0;
  const STC = { done: '#7db05c', fail: '#c05746', miss: '#e3e6da' };
  const STN = { done: 'виконано', fail: 'провал', miss: 'пропуск' };
  const n = Math.max(1, rows.length);
  const W = 620;
  const legend = `<div style="display:flex;gap:14px;margin-top:8px;font-size:11px;color:#6b7280">
    <span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${STC.done};margin-right:4px"></i>виконано</span>
    <span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${STC.fail};margin-right:4px"></i>провал</span>
    <span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${STC.miss};margin-right:4px"></i>пропуск</span></div>`;
  let chartHtml = '';
  if (rows.length && t.metric && maxV > 0) {
    // єдиний графік: сітка + згладжена лінія метрики + маркери статусу + дати
    const H = 175, PL = 34, PR = 12, PT = 14, PB = 24;
    const iw = W - PL - PR, ih = H - PT - PB;
    const X = i => PL + (n === 1 ? iw / 2 : i * iw / (n - 1));
    const Y = v => PT + ih * (1 - v / maxV);
    const grid = [0, 1, 2, 3].map(k => {
      const yv = Math.round(maxV * k / 3), y = Y(yv);
      return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W - PR}" y2="${y.toFixed(1)}" stroke="#e3e6da" stroke-width="1" stroke-dasharray="2,3"/>
        <text x="${PL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#8a927f">${fmtNum(yv)}</text>`;
    }).join('');
    const pts = rows.map((r, i) => [X(i), Y(r.v)]);
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    const area = `${d} L${pts[pts.length - 1][0].toFixed(1)},${(PT + ih).toFixed(1)} L${pts[0][0].toFixed(1)},${(PT + ih).toFixed(1)} Z`;
    const marks = rows.map((r, i) =>
      `<circle cx="${X(i).toFixed(1)}" cy="${Y(r.v).toFixed(1)}" r="4" fill="${STC[r.st]}" stroke="#fff" stroke-width="1.4"><title>${r.ds} — ${STN[r.st]}${r.v ? ` · ${r.v} ${esc(t.metric.unit)}` : ''}</title></circle>`).join('');
    const step = Math.ceil(n / 6);
    const xlbl = rows.map((r, i) => (i % step === 0 || i === n - 1) ?
      `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="9" fill="#8a927f">${r.ds.slice(8)}.${r.ds.slice(5, 7)}</text>` : '').join('');
    chartHtml = `<div class="rlab">${esc(t.metric.unit)} по днях · макс ${fmtNum(maxV)}</div>
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" style="width:100%">
        <path d="${area}" fill="#a9c83a" fill-opacity=".14"/>
        ${grid}${xlbl}
        <path d="${d}" fill="none" stroke="#a9c83a" stroke-width="2.2" stroke-linecap="round"/>
        ${marks}</svg>${legend}`;
  } else if (rows.length) {
    // без метрики: стрічка статусів
    const cw = Math.min(16, W / n - 1.5), gap = W / n;
    const cells = rows.map((r, i) =>
      `<rect x="${(i * gap + (gap - cw) / 2).toFixed(1)}" y="2" width="${cw.toFixed(1)}" height="${cw.toFixed(1)}" rx="2.5" fill="${STC[r.st]}"><title>${r.ds} — ${STN[r.st]}</title></rect>`).join('');
    const dlbl = i => rows[i] ? `<text x="${(i * gap + gap / 2).toFixed(1)}" y="${cw + 16}" text-anchor="middle" font-size="9" fill="#8a927f">${rows[i].ds.slice(8)}.${rows[i].ds.slice(5, 7)}</text>` : '';
    chartHtml = `<div class="rlab">Календар виконання</div>
      <svg class="chart-svg" viewBox="0 0 ${W} ${cw + 20}" style="width:100%">${cells}${dlbl(0)}${dlbl(n >> 1)}${dlbl(n - 1)}</svg>${legend}`;
  } else chartHtml = '<div class="muted">Ще не було запланованих днів</div>';
  document.getElementById('modal').innerHTML = `<h3>${esc(t.name)}</h3>
    <div class="stat-row" style="margin:10px 0 14px">
      <div class="s-item"><div class="s-num">${done} / ${sched}</div><div class="s-cap">виконано · ${pct}%</div></div>
      <div class="s-item"><div class="s-num">${best}</div><div class="s-cap">найдовша серія підряд</div></div>
      <div class="s-item"><div class="s-num" style="color:${fail ? '#c05746' : 'inherit'}">${fail}</div><div class="s-cap">провалів</div></div>
      ${t.metric ? `<div class="s-item"><div class="s-num">${fmtNum(vSum)}</div><div class="s-cap">${esc(t.metric.unit)} за весь час</div></div>` : ''}
    </div>
    ${chartHtml}
    <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn" data-action="close-modal">Закрити</button></div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* ================= вигляд: ТИМЧАСОВІ СПРАВИ ================= */
function vTemp() {
  const ds = fmtD(today());
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const items = (S.temp || []).slice().sort((a, b) =>
    (a.date || ds).localeCompare(b.date || ds) || (a.time || '').localeCompare(b.time || ''));

  const rows = items.map(t => {
    const [h, m] = (t.time || '0:00').split(':').map(Number);
    const mins = (h || 0) * 60 + (m || 0);
    const td0 = t.date || ds;
    let status;
    if (t.done) status = '<span class="status-pill done">Виконано</span>';
    else if (t.fail) status = '<span class="status-pill" style="background:#fbe4e0;color:#c0392b">Не виконано</span>';
    else if (td0 > ds) status = `<span class="status-pill" style="background:#c9e8f7">заплановано ${esc(td0.split('-').reverse().join('.'))}</span>`;
    else if (td0 < ds) status = `<span class="status-pill" style="background:#e2d8f8">прострочено з ${esc(td0.split('-').reverse().join('.'))}</span>`;
    else if (!t.time) status = '<span class="status-pill">Без часу</span>';
    else if (mins <= nowMin) status = '<span class="status-pill" style="background:#f6ddbe;color:#7a4a12">Зараз!</span>';
    else status = `<span class="status-pill">через ${fmtDur(mins - nowMin)}</span>`;
    return `<tr class="${t.done ? 'row-done' : ''}">
      <td><button class="check ${t.done ? 'on' : ''}" data-action="temp-done" aria-pressed="${!!t.done}" aria-label="Виконано: ${esc(t.text)}" data-id="${t.id}">✓</button></td>
      <td><span class="time-badge">⏰ ${esc(t.time || '--:--')}</span></td>
      <td class="task-name">${esc(t.text)}</td>
      <td>${status}</td>
      <td><button class="btn danger sm" data-action="temp-del" data-id="${t.id}">✕</button></td>
    </tr>`;
  }).join('');

  const defH = pad(Math.min(now.getHours() + 1, 23));
  return `
  <section class="card">
    <div class="card-head"><h3>Разові справи</h3>
      ${items.some(t => t.done) ? '<button class="btn ghost sm" data-action="temp-clear">Очистити виконані</button>' : ''}</div>
    <div class="temp-add">
      <input type="text" id="tText" aria-label="Назва справи" placeholder="Що потрібно зробити?" maxlength="140">
      <label>Дата<input type="date" id="tDate" class="date-in" value="${ds}"></label>
      <label>Нагадати о<input type="time" id="tTime" value="${defH}:00"></label>
      <button class="btn lime" data-action="temp-add">＋ Додати справу</button>
    </div>
    <table class="task-table">
      <thead><tr><th></th><th>Час</th><th>Справа</th><th>Статус</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5" class="muted">Поки що порожньо — додайте першу справу</td></tr>'}</tbody>
    </table>
  </section>`;
}

/* ================= вигляд: БЛОКНОТ ================= */
/* список нотаток: закріплені 📌 зверху, далі за часом; пошук по назві+тексту */
function notesFiltered() {
  const q = (S.ui.noteQ || '').trim().toLowerCase();
  const list = (S.notes || []).slice()
    .sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || (b.ts - a.ts));
  return q ? list.filter(n => ((n.title || '') + '\n' + (n.text || '')).toLowerCase().includes(q)) : list;
}
function noteItemsHtml(cur) {
  const list = notesFiltered();
  if (!list.length)
    return `<div class="muted">${(S.ui.noteQ || '').trim() ? 'Нічого не знайдено' : 'Нотаток немає'}</div>`;
  return list.map(n => `
    <div class="note-item ${cur && n.id === cur.id ? 'active' : ''} ${n.pinned ? 'pinned' : ''}" data-action="note-sel" data-id="${n.id}">
      <button class="note-pin ${n.pinned ? 'on' : ''}" data-action="note-pin" data-id="${n.id}"
        title="${n.pinned ? 'відкріпити' : 'закріпити згори списку'}">📌</button>
      <div class="note-title">${esc(n.title || 'Без назви')}</div>
      <div class="note-prev">${esc((n.text || '').slice(0, 70))}</div>
    </div>`).join('');
}
/* рядки «- [ ] …» / «- [x] …» у тексті → кліковий чек-лист під редактором */
function noteChecksHtml(cur) {
  const rows = [];
  (cur.text || '').split('\n').forEach((ln, i) => {
    const m = ln.match(/^\s*- \[( |x|X)\]\s*(.*)$/);
    if (m) rows.push({ i, done: m[1] !== ' ', text: m[2] });
  });
  if (!rows.length) return '';
  return `<div class="note-checks"><div class="nc-head">Чек-лист</div>${rows.map(r => `
    <div class="nc-row" data-action="note-check" data-line="${r.i}" title="перемкнути пункт">
      <span class="check ${r.done ? 'on' : ''}">✓</span>
      <span class="nc-t${r.done ? ' nc-done' : ''}">${esc(r.text)}</span>
    </div>`).join('')}</div>`;
}
function vNotes() {
  const list = notesFiltered();
  const cur = list.find(n => n.id === S.ui.noteId)
           || (S.notes || []).find(n => n.id === S.ui.noteId)   // відкрита поза фільтром — лишаємо в редакторі
           || list[0];
  if (cur) S.ui.noteId = cur.id;
  const q = (S.ui.noteQ || '').trim();
  return `
  <section class="grid-notes">
    <div class="card notes-side">
      <div class="card-head"><h3>Нотатки</h3><button class="btn lime sm" data-action="note-add">+ Нова</button></div>
      <div class="note-search">
        <input type="text" id="noteQ" value="${esc(S.ui.noteQ || '')}" placeholder="🔍 пошук…" autocomplete="off">
        <span class="muted" id="noteQCount">${q ? `знайдено ${list.length}` : ''}</span>
      </div>
      <div class="note-list" id="noteList">${noteItemsHtml(cur)}</div>
    </div>
    <div class="card">
      ${cur ? `
      <div class="card-head">
        <input type="text" id="noteTitle" class="note-title-in" value="${esc(cur.title)}" placeholder="Назва нотатки">
      </div>
      <textarea id="noteText" class="note-area" placeholder="Текст нотатки… Рядки «- [ ] справа» стануть чек-листом">${esc(cur.text)}</textarea>
      <div id="noteChecks">${noteChecksHtml(cur)}</div>
      ${cur.attachments?.length ? `<div class="attach-list">${cur.attachments.map(a => `
        <div class="attach-chip">
          <span class="a-name" data-action="attach-open" data-id="${a.id}" title="переглянути / завантажити">📄 ${esc(a.name)} <span class="muted">· ${fmtSize(a.size || 0)}</span></span>
          <button class="a-dl" data-action="attach-dl" data-id="${a.id}" title="скачати">⬇</button>
          <button class="a-del" data-action="attach-del" data-id="${a.id}" title="видалити файл">✕</button>
        </div>`).join('')}</div>` : ''}
      <input type="file" id="attachFile" multiple hidden>
      <div class="note-foot">
        <span class="saved-ind" id="noteSaved" hidden></span>
        <button class="btn ghost" data-action="note-pin" data-id="${cur.id}"
          title="${cur.pinned ? 'відкріпити згори списку' : 'закріпити згори списку'}">${cur.pinned ? '📍 Відкріпити' : '📌 Закріпити'}</button>
        <button class="btn ghost" data-action="note-export" data-id="${cur.id}" title="скачати нотатку текстовим файлом">⬇ .txt</button>
        <button class="btn ghost" data-action="attach-btn">📎 Прикріпити файл</button>
        <button class="btn lime" data-action="note-save">Зберегти</button>
        <button class="btn danger" data-action="note-del" data-id="${cur.id}">Видалити</button>
      </div>` : '<div class="muted" style="padding:30px 0;text-align:center">Створіть першу нотатку кнопкою «+ Нова»</div>'}
    </div>
  </section>`;
}

/* прикріплені файли нотаток */
function openDataUrl(u, name) {
  const w = window.open(u, '_blank');
  if (!w) {
    const a = document.createElement('a');
    a.href = u; a.download = name; a.click();
  }
}
async function openAttach(id, dl = false) {
  const n = S.notes.find(x => x.id === S.ui.noteId);
  const a = n?.attachments?.find(x => x.id === id);
  if (!a) return;
  let url = a.dataUrl;
  if (!url && hasPy()) {
    try {
      const b64 = await window.pywebview.api.read_attach(a.file);
      if (b64) url = 'data:' + (a.mime || 'application/octet-stream') + ';base64,' + b64;
    } catch {}
  }
  if (!url) return;
  if (!dl && (a.mime || '').startsWith('image/')) {
    document.getElementById('pvBox').innerHTML = `
      <div class="pv-name">${esc(a.name)}</div>
      <img src="${url}" class="pv-img">
      <div class="modal-actions" style="justify-content:center">
        <button class="btn" data-action="pv-dl" data-id="${a.id}">⬇ Скачати</button>
        <button class="btn ghost" data-action="pv-close">Закрити</button>
      </div>`;
    document.getElementById('pvBackdrop').hidden = false;
  } else {
    const l = document.createElement('a');
    l.href = url; l.download = a.name; l.click();
  }
}

/* ================= звук (спільний ключ 'sound' у settings.json із віджетами) ================= */
let sndOn = true;
async function loadSnd() {
  try {
    if (hasPy()) { const v = await window.pywebview.api.get_setting('sound'); if (v !== null && v !== undefined) sndOn = !!v; }
    else { const v = localStorage.getItem('ht.sound'); if (v !== null) sndOn = v === '1'; }
  } catch {}
}

/* ================= будильник ================= */
let actx = null;
// розблокування звуку при першій взаємодії (політика автовідтворення)
document.getElementById('accImportFile').addEventListener('change', e => {
  if (e.target.files && e.target.files[0]) importAcc(e.target.files[0]);
  e.target.value = '';
});
document.addEventListener('pointerdown', () => {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {}
}, { once: true });
function beep() {
  if (!sndOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    actx.resume();
    [0, 240, 480].forEach((ms, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = i % 2 ? 1046 : 880;
      o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + ms / 1000;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.28, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      o.start(t0); o.stop(t0 + 0.2);
    });
  } catch {}
}

function showAlarm(t) {
  beep(); setTimeout(beep, 1600); setTimeout(beep, 3200);
  document.getElementById('alarmBox').innerHTML = `
    <div class="alarm-time">⏰ ${esc(t.time)}</div>
    <div class="alarm-text">${esc(t.text)}</div>
    <div class="modal-actions" style="justify-content:center">
      <button class="btn ghost" data-action="alarm-snooze" data-id="${t.id}">+10 хв</button>
      <button class="btn lime" data-action="alarm-done" data-id="${t.id}">Виконано</button>
    </div>`;
  document.getElementById('alarmBackdrop').hidden = false;
}

function eveningReminder() {
  try {
    const now = new Date();
    if (now.getHours() < 20) return;
    const ds = fmtD(today());
    if (S.game.remDate === ds) return;
    const left = tasksFor(ds).filter(t => { const e = entry(ds, t.id); return !e || (!e.done && !e.fail); }).length;
    if (!left) return;
    S.game.remDate = ds; save();
    if (typeof gToast === 'function') gToast('🌙', 'Вечірнє нагадування', `залишилось ${left} невідмічених завдань на сьогодні`);
  } catch (e) {}
}

function checkAlarms() {
  if (!ACC.current || !S.temp || !document.getElementById('alarmBackdrop').hidden) return;
  const now = new Date();
  const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
  const ds = fmtD(now);
  const due = S.temp.filter(t => !t.done && !t.fail && !t.fired && t.time &&
    (t.time !== '00:00' || t.midnight) && t.date === ds && t.time <= hm);
  const t = due.sort((a,b) => a.time.localeCompare(b.time))[0];
  if (t) { t.fired = true; save(); showAlarm(t); fireNotif(t); }
  // щоденна цитата об обраній годині
  try {
    const qn = S.game.qNotif;
    if (qn && qn.on && qn.time && qn.last !== ds && qn.time <= hm) {
      qn.last = ds; save();
      const raw = typeof quoteOfDay === 'function' ? quoteOfDay() : null;
      if (raw) {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try { new Notification('✦ Цитата дня', { body: raw.length > 200 ? raw.slice(0, 197) + '…' : raw }); } catch (e2) {}
        }
        if (!document.hidden && typeof gToast === 'function') gToast('✦', 'Цитата дня', raw.length > 140 ? raw.slice(0, 137) + '…' : raw);
      }
    }
  } catch (e) {}
}

/* повноекранне сповіщення про завершення таймера */
function timerAlarm(label) {
  let bd = document.getElementById('tmrAlarmBd');
  if (!bd) {
    bd = document.createElement('div');
    bd.id = 'tmrAlarmBd';
    bd.className = 'tmr-alarm-bd';
    document.body.appendChild(bd);
  }
  bd.innerHTML = `<div class="tmr-alarm-in">
    <div class="tmr-alarm-ico">⏰</div>
    <div class="tmr-alarm-t">Час вийшов!</div>
    <div class="tmr-alarm-l">${esc(label)}</div>
    <button class="btn lime" data-action="timer-alarm-ok" style="padding:14px 44px;font-size:15px">Зрозуміло</button>
  </div>`;
  bd.hidden = false;
  bd.onclick = e => { if (e.target === bd || e.target.closest('[data-action="timer-alarm-ok"]')) bd.hidden = true; };
  try { beep(); setTimeout(beep, 350); setTimeout(beep, 700); } catch {}
}

/* ================= помодоро / фокус-сесії =================
   S.timer = {label, taskId, mode:'focus'|'break', cycle, total, left, end, running}
   — поля label/total/left/end/running сумісні з timer_widget.html.
   Хвилини фокусу накопичуються у S.game.focus = {dateStr: хв},
   кількість сесій — у S.game.focusSes = {dateStr: n}. */
const FOCUS_MIN = 25, BREAK_MIN = 5;
let lastTimerSnap = null;
function focusDs(t) { return fmtD(new Date((t.end || Date.now()) - (t.total || 0) * 1000)); }
function creditFocus(min, ds) {
  min = Math.floor(min);
  if (min <= 0) return;
  const g = G();
  (g.focus = g.focus || {})[ds] = (g.focus[ds] || 0) + min;
  (g.focusSes = g.focusSes || {})[ds] = (g.focusSes[ds] || 0) + 1;
}
/* викликається щосекунди: авто-перехід фокус↔перерва + залік недоїденої сесії */
function pomoTick() {
  const t = S.timer, snap = lastTimerSnap;
  // фокус-таймер зник (стоп у віджеті) або замінений іншою сесією → залік витрачених хвилин
  if (snap && snap.mode === 'focus' && (!t || t.mode !== 'focus' || t.label !== snap.label)) {
    const remain = snap.running ? Math.max(0, (snap.end - Date.now()) / 1000) : (snap.left || 0);
    const elapsed = (snap.total - remain) / 60;
    if (elapsed >= 1) {
      creditFocus(elapsed, focusDs(snap));
      save(); render();
      if (typeof gToast === 'function') gToast('🍅', 'Фокус зараховано', `${Math.floor(elapsed)} хв сесії`);
    }
  }
  lastTimerSnap = t ? { ...t } : null;
  if (!t || !t.running || !t.mode || t.end - Date.now() > 0) return;
  if (t.mode === 'focus') {
    creditFocus(t.total / 60, focusDs(t));            // повна сесія → +FOCUS_MIN хв
    t.mode = 'break';
    t.total = t.left = BREAK_MIN * 60;
    t.end = Date.now() + BREAK_MIN * 60000;
    lastTimerSnap = { ...t };
    beep();
    if (typeof gToast === 'function') gToast('🍅', 'Фокус завершено', '5 хв перерви');
  } else if (t.mode === 'break') {
    t.mode = 'focus';                                  // готовий наступний цикл — чекає ▶
    t.cycle = (t.cycle || 1) + 1;
    t.total = t.left = FOCUS_MIN * 60;
    t.end = Date.now() + FOCUS_MIN * 60000;
    t.running = false;
    lastTimerSnap = { ...t };
    beep();
    if (typeof gToast === 'function') gToast('☕', 'Перерва завершена', `цикл ${t.cycle} готовий — натисни ▶ для фокусу`);
  }
  save(); render();
}

/* ================= вигляд: МРІЯ ================= */
function vDreams() {
  const items = (S.dreams || []).slice().sort((a, b) => (a.done - b.done) || (b.ts - a.ts));
  const doneN = items.filter(d => d.done).length;
  const cards = items.map(d => {
    const pct = d.price ? Math.min(100, Math.round((d.saved || 0) / d.price * 100)) : null;
    const lt = d.taskId ? S.tasks.find(t => t.id === d.taskId) : null;
    return `<div class="dream-card ${d.done ? 'dream-done' : ''} ${d.photo ? 'has-photo' : ''}">
      ${d.photo ? `<div class="photo-bg" style="background-image:url('${d.photo}')"></div><div class="photo-veil"></div>` : ''}
      <div class="dream-top">
        <span class="dream-ico">${d.kind === 'do' ? '🎯' : '🛒'}</span>
        <div class="dream-name">${esc(d.title)}</div>
      </div>
      ${(d.deadline || d.diff || d.taskId) ? `<div class="dream-meta">
        ${d.deadline ? `<span class="dm-chip" title="термін">⏳ ${d.deadline.split('-').reverse().join('.')}</span>` : ''}
        ${d.diff ? `<span class="dm-chip" title="важкість">⚡ ${d.diff}/10</span>` : ''}
        ${d.taskId ? `<span class="dm-chip dl" title="пов'язане завдання — +10% ваги при виконанні">🔗 ${esc(lt ? lt.name : 'завдання видалено')}</span>` : ''}
      </div>` : ''}
      ${d.price ? `
      <div class="dream-fund">
        <div class="dream-price"><b>${fmtNum(d.saved || 0)}</b> / ${fmtNum(d.price)} грн <span class="muted">· ${pct}%</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="dream-saved">
          <input type="number" class="metric-in" min="0" step="1" value="${d.saved ?? ''}"
                 data-action="dream-saved" data-id="${d.id}" placeholder="0">
          <span class="muted">вже є, грн</span>
        </div>
      </div>` : '<div class="dream-price muted">ціль без суми</div>'}
      <div class="dream-foot">
        <span class="status-pill ${d.done ? 'done' : ''}">${d.done ? 'Здійснено' : 'У процесі'}</span>
        <div class="dream-acts">
          <button class="btn ghost sm" data-action="dream-edit" data-id="${d.id}" title="редагувати">✎</button>
          <button class="btn ghost sm" data-action="dream-photo" data-id="${d.id}" title="додати / змінити фото">📷</button>
          ${d.photo ? `<button class="btn ghost sm" data-action="dream-photo-del" data-id="${d.id}" title="прибрати фото">🗑</button>` : ''}
          <button class="btn ghost sm danger-t" data-action="dream-del" data-id="${d.id}" title="видалити мрію">✕</button>
          <span class="check ${d.done ? 'on' : ''}" data-action="dream-done" data-id="${d.id}" title="здійснено">✓</span>
        </div>
      </div>
    </div>`;
  }).join('');

  return `
  <section class="card" style="margin-bottom:14px">
    <div class="card-head"><h3>Мої мрії</h3><span class="muted">Здійснено ${doneN} з ${items.length}</span></div>
    <div class="dream-add">
      <input type="text" id="dTitle" class="dream-add-title" placeholder="Про що мрієш?" maxlength="140">
      <div class="dream-add-row">
        <label>Тип мрії<select id="dKind">
          <option value="buy">🛒 Купити</option>
          <option value="do">🎯 Зробити</option>
        </select></label>
        <label>Сума, грн<input type="number" id="dPrice" min="0" step="1" placeholder="Необов’язково"></label>
      </div>
      <details class="dream-options"><summary>Термін, складність і пов’язане завдання</summary>
        <div class="dream-add-row">
          <label>До якої дати<input type="date" id="dDeadline" class="date-in"></label>
          <label>Складність<select id="dDiff">${Array.from({ length: 10 }, (_, i) => i + 1).map(v =>
            `<option value="${v}" ${v === 5 ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label>Завдання (+10% ваги)<select id="dTask"><option value="">Без завдання</option>
            ${S.tasks.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
        </div>
      </details>
      <button class="btn lime" data-action="dream-add">＋ Додати мрію</button>
      <input type="file" id="dPhotoFile" accept="image/*" hidden>
    </div>
  </section>
  <div class="dreams-grid">${cards ||
    '<div class="card muted" style="padding:30px;text-align:center">Поки що список порожній — додайте першу мрію</div>'}</div>`;
}

/* редагування мрії */
function openDreamModal(id) {
  const d = S.dreams.find(x => x.id === id);
  if (!d) return;
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `
    <h3>Редагувати мрію</h3>
    <div class="f-row"><label>Назва</label>
      <input type="text" id="dETitle" value="${esc(d.title)}" maxlength="140"></div>
    <div class="f-row"><label>Тип</label>
      <select id="dEKind">
        <option value="buy" ${d.kind !== 'do' ? 'selected' : ''}>🛒 Купити</option>
        <option value="do" ${d.kind === 'do' ? 'selected' : ''}>🎯 Зробити</option>
      </select></div>
    <div class="f-params">
      <div><label>ціна, грн</label>
        <input type="number" id="dEPrice" min="0" step="1" value="${d.price ?? ''}" placeholder="необов'язково"></div>
      <div><label>вже є, грн</label>
        <input type="number" id="dESaved" min="0" step="1" value="${d.saved ?? ''}"></div>
    </div>
    <div class="f-params" style="margin-top:8px">
      <div><label>термін (дедлайн)</label>
        <input type="date" id="dEDeadline" class="date-in" style="width:100%;padding:10px 12px" value="${d.deadline || ''}"></div>
      <div><label>важкість (1–10)</label>
        <input type="number" id="dEDiff" min="1" max="10" step="1" value="${d.diff || 5}"></div>
    </div>
    <div class="f-row" style="margin-top:10px"><label>Пов'язане завдання</label>
      <select id="dETask">
        <option value="">— не прив'язано —</option>
        ${S.tasks.map(t => `<option value="${t.id}" ${d.taskId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select>
      <div class="muted" style="margin-top:4px">пов'язане завдання підсвічується фіолетовим у списках, а його виконання дає +10% ваги</div></div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn" data-action="dream-save" data-id="${d.id}">Зберегти</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  m.querySelector('#dETitle').focus();
}

/* оцінка складності при відмітці */
let pendingRate = null;
let pendingDel = null;
let effTableOpen = false;
let taskMgrOpen = false;
let hideDone = false;
const RATE_WORDS = ['', 'жахливо', 'дуже погано', 'погано', 'слабо старався', 'можна краще', 'нормально', 'добре', 'молодець', 'подяка тобі', 'медаль 🏅'];
const rateLabel = v => RATE_WORDS[v] || '';
const DIFF_WORDS = ['', 'пустяк', 'легко', 'просто', 'нескладно', 'середньо', 'нормально', 'непросто', 'важко', 'дуже важко', 'адсько важко 🔥'];
const diffLabel = v => DIFF_WORDS[v] || '';
const qHue = v => Math.round((v - 1) / 9 * 120);          // 1 → червоне, 10 → зелене
const qHsl = v => `hsl(${qHue(v)},72%,46%)`;
function qSlide(inp, k) {                                  // перетягування повзунка оцінки/важкості
  const v = +inp.value;
  if (pendingRate) { pendingRate[k] = v; pendingRate[k === 'd' ? 'tD' : 'tV'] = true; }
  const okB = document.getElementById('rateOkBtn');
  if (okB && pendingRate && pendingRate.tV) okB.disabled = false;   // оцінку обрано — кнопку відімкнено
  const sl = inp.closest('.qslide');
  if (sl) { sl.style.setProperty('--v', v); sl.classList.add('set'); }
  const num = document.getElementById(k === 'd' ? 'diffNum' : 'rateNum');
  const lbl = document.getElementById(k === 'd' ? 'diffLbl' : 'rateLbl');
  if (num) { num.textContent = v; num.style.color = qHsl(v); }
  if (lbl) { lbl.textContent = (k === 'd' ? diffLabel : rateLabel)(v); lbl.style.color = qHsl(v); }
}
const mCeil = v => {                                       // «кругла» межа шкали метрики (×1.5 від значення)
  const steps = [5, 10, 20, 25, 50, 75, 100, 150, 200, 300, 500, 1000];
  const x = v > 0 ? v * 1.5 : 10;
  return steps.find(s => s >= x) || Math.ceil(x / 100) * 100;
};
function qMetric(sl) {                                     // повзунок → поле числа
  const inp = document.getElementById('rateMetric');
  if (inp) inp.value = sl.value;
}
function qMetricSync(inp) {                                // поле числа → повзунок (і розширює межу)
  const sl = document.getElementById('mSl');
  if (!sl) return;
  const v = Math.max(0, +inp.value || 0);
  if (v > +sl.max) {
    sl.max = Math.ceil(v * 1.2);
    const ml = document.getElementById('mMaxLbl');
    if (ml) ml.textContent = `${sl.max} ${ml.dataset.u || ml.textContent.replace(/^\S+\s*/, '')}`;
  }
  sl.value = v;
}
const slideRow = (k, cur, mark, set) => `
    <div class="qslide${set ? ' set' : ''}" style="--v:${cur}">
      <div class="qs-num" id="${k === 'd' ? 'diffNum' : 'rateNum'}" style="color:${set ? qHsl(cur) : 'var(--muted)'}">${cur}</div>
      <input type="range" class="qslider" id="${k === 'd' ? 'diffSl' : 'rateSl'}" min="1" max="10" step="1" value="${cur}" oninput="qSlide(this,'${k}')">
      <div class="qs-scale">${[1,2,3,4,5,6,7,8,9,10].map(i => `<span${i === mark ? ' class="mk"' : ''}>${i}</span>`).join('')}</div>
    </div>`;
function openRateModal(dateStr, id, mode) {
  const t = S.tasks.find(x => x.id === id);
  if (!t || lockedDay(dateStr)) return;
  const e = entry(dateStr, id) || {};
  let prevR = null, prevD = null;
  for (const ds of Object.keys(S.log).sort().reverse()) {
    if (ds >= dateStr) continue;
    const pe = (S.log[ds] || {})[id];
    if (pe?.rating && prevR === null) prevR = pe.rating;
    if (pe?.diff && prevD === null) prevD = pe.diff;
    if (prevR !== null && prevD !== null) break;
  }
  pendingRate = { date: dateStr, id, mode,
    v: e.rating || (mode === 'fail' ? 1 : (prevR ?? t.w)),   // запропоноване = справжнє значення за замовчуванням
    d: e.diff || 7,
    tV: !!e.rating || mode === 'fail',                        // чи підтверджено дотиком — сіра шкала, доки ні
    tD: !!e.diff };
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `
    <h3 style="font-size:15px;line-height:1.35">${esc(t.name)}</h3>
    <div class="muted" style="margin:-8px 0 8px">${mode === 'done' ? '✓ відмічаємо як виконано' : '✕ відмічаємо як не виконано'}</div>
    <div class="rlab">Оцінка виконання</div>
    ${slideRow('v', pendingRate.v, prevR ?? t.w, pendingRate.tV)}
    <div class="muted" style="margin-top:2px"><span id="rateLbl" style="color:${pendingRate.tV ? '' : 'var(--muted)'}">${rateLabel(pendingRate.v)}${pendingRate.tV ? '' : ' <i style="font-style:normal;opacity:.7">· за замовчуванням</i>'}</span></div>
    <div class="rlab" style="margin-top:12px">Складність виконання <span class="muted" style="font-weight:400;font-size:11px">— на бали не впливає, тільки статистика</span></div>
    ${slideRow('d', pendingRate.d, prevD ?? t.diff0, pendingRate.tD)}
    <div class="muted" style="margin-top:2px"><span id="diffLbl" style="color:${pendingRate.tD ? '' : 'var(--muted)'}">${diffLabel(pendingRate.d)}${pendingRate.tD ? '' : ' <i style="font-style:normal;opacity:.7">· за замовчуванням</i>'}</span></div>
    ${t.metric && mode === 'done' ? (() => {
      const mu = t.metric.unit || '';
      const cur = e.value != null ? +e.value : 0;
      const mMax = mCeil(cur);
      const mStep = /год|л\b|л\.|км|грн/i.test(mu) ? 0.5 : 1;
      return `
    <div class="rlab" style="margin-top:12px">Результат (${esc(mu)})</div>
    <div class="qslide" style="--v:0">
      <input id="rateMetric" class="metric-in ms-in" type="number" min="0" step="any" value="${e.value ?? ''}" placeholder="0" oninput="qMetricSync(this)">
      <input type="range" class="qslider mslider" id="mSl" min="0" max="${mMax}" step="${mStep}" value="${cur}" oninput="qMetric(this)">
      <div class="qs-scale"><span>0</span><span id="mMaxLbl">${mMax} ${esc(mu)}</span></div>
    </div>`;
    })() : ''}
    <div class="modal-actions rate-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn" id="rateOkBtn" data-action="rate-ok" ${mode === 'done' && !pendingRate.tV ? 'disabled' : ''}>${mode === 'done' ? '✓ Виконано' : '✕ Не виконано'}</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* ================= вигляд: ЗАВДАННЯ ================= */
function taskRowsHTML() {
  const ds0 = fmtD(today());
  return S.tasks.map(t =>
    `<div class="manage-row${dreamOfTask(t.id) ? ' dl' : ''}${t.date && t.date < ds0 ? ' once-past' : ''}${t.until ? ' arch' : ''}" data-drag="${t.id}">
      <button class="task-handle" aria-label="Перемістити: ${esc(t.name)}" title="Перетягни або скористайся клавішами ↑ ↓">⠿</button>
      <div class="grow">
        <div class="task-name" title="${esc(t.name)}">${esc(t.name)}${dreamOfTask(t.id) ? ' <i class="dl-chip" title="пов\'язано з мрією">🔗 мрія</i>' : ''}${t.until ? ' <i class="miss-chip">архів</i>' : ''}</div>
        <span class="cat-chip" style="${catStyle(t.cat)}">${esc(CATS[t.cat]?.n || 'Інше')}</span>
      </div>
      ${t.until ? `<button class="btn ghost sm" data-action="task-restore" data-id="${t.id}" title="повернути в план">♻</button>` : ''}
      <button class="btn ghost sm" data-action="edit" data-id="${t.id}" title="змінити">✎</button>
      <button class="btn danger sm" data-action="del" data-id="${t.id}">✕</button>
    </div>`).join('');
}

/* фон профілю/шер-картки з фото користувача: cover + фокусна точка + затемнення як у панелі */
function accBgStyle(p) {
  if (!p.bg) return '';
  const vis = Math.max(0, Math.min(100, p.bgOp == null ? 45 : p.bgOp)) / 100;
  const a = Math.max(0.58, 1 - vis);
  return 'background-image:linear-gradient(rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a.toFixed(2) + ')),url(' + p.bg + '),linear-gradient(115deg,#46543f,#1d241c);' +
    `background-size:auto,cover,auto;background-position:0 0,${p.bgX ?? 50}% ${p.bgY ?? 50}%,0 0;background-repeat:no-repeat;`;
}

function openTasksMgr() {
  const rows = taskRowsHTML();
  const catRows = Object.entries(CATS).map(([k, c]) => {
    const n = S.tasks.filter(t => t.cat === k).length;
    const cl = catLevel(k);
    return `<div class="manage-row">
      <span class="cat-chip" style="${catStyle(k)}">${esc(c.n)}</span><i class="clvl" title="рівень ${cl.lvl} · ${fmtNum(cl.xp)} XP · наступний за ${fmtNum(cl.next)} XP">р${cl.lvl}</i>
      <div class="grow"><div class="t-sub">${n} завд.</div></div>
      <button class="btn ghost sm" data-action="cat-ren" data-id="${k}" title="перейменувати категорію">✎</button>
      ${k === 'other' ? '' : `<button class="btn danger sm" data-action="cat-del" data-id="${k}" title="видалити — завдання перейдуть у «Інше»">✕</button>`}
    </div>`;
  }).join('');
  const m = document.getElementById('modal');
  m.classList.remove('accwide');
  m.classList.add('wide');
  m.innerHTML = `<h3>Мої завдання · ${S.tasks.length}</h3>
    <div class="tm-wrap">
      <div class="tm-tasks">
        <div class="muted">Тягни за ⠿, щоб змінити порядок</div>
        ${rows || '<div class="muted">Список порожній — додайте перше завдання</div>'}
      </div>
      <div class="tm-cats">
        <div class="misc-h">Категорії</div>
        ${catRows}
        <div class="muted" style="margin-top:10px">✎ — перейменувати · ✕ — видалити (завдання перейдуть у «Інше»; саме «Інше» видалити не можна)</div>
      </div>
    </div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap">
      <button class="btn ghost" data-action="export">Експорт даних</button>
      <button class="btn lime" data-action="add">+ Додати завдання</button>
      <button class="btn" data-action="close-modal">Закрити</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
}

/* фарбування повзунка за значенням: заповнення кольором зелений(мін) → червоний(макс) */
function paintRange(inp) {
  const min = +inp.min || 0, max = +inp.max || 100, v = +inp.value;
  const p = (v - min) / (max - min) * 100;
  const h = Math.round(120 - p * 1.2);
  const c = `hsl(${h},68%,42%)`;
  inp.style.background = `linear-gradient(90deg,${c} ${p}%,#e4e7dd ${p}%)`;
  inp.style.setProperty('--c', c);
}

/* ================= модалка ================= */
function openTaskForm(id) {
  const t = id ? S.tasks.find(t => t.id === id) : null;
  const days = t ? t.days : ALL;
  const rep = t?.date ? 'once' : t?.mdays?.length ? 'month' : (t && t.days.length === 7 ? 'day' : 'week');
  const mdays = t?.mdays || [];
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.classList.remove('accwide');
  m.classList.add('wide');
  m.innerHTML = `
    <h3 class="add-heading">${addIcon('task')}${t ? 'Редагувати завдання' : 'Нове завдання'}</h3>
    <div class="f2">
      <div class="f2-l">
        <div class="f-sec">1 · Завдання</div>
        <div class="f-row"><label>Назва</label>
          <input type="text" id="fName" value="${t ? esc(t.name) : ''}" placeholder="Наприклад: Читання книги" maxlength="120"></div>
        <div class="f-2col">
          <div class="f-row"><label>Категорія <span class="f-info" title="Група завдань. Категорії качаються окремо — виконання дає XP категорії і піднімає її рівень">i</span></label>
            <select id="fCat">${Object.entries(CATS).map(([k, c]) =>
              `<option value="${k}" ${t?.cat === k ? 'selected' : ''}>${c.n}</option>`).join('')}
              <option value="__new" class="f-newcat">＋ Нова категорія…</option></select></div>
          <div class="f-row"><label>Час <span class="f-info" title="Плановий час виконання — показується біля назви і нагадує в стрічці. Необов'язково">i</span></label>
            <input type="time" id="fTime" class="t-in" value="${t?.time || ''}"></div>
        </div>
        <div class="f-sec">2 · Бали</div>
        <div class="f-row"><label>Важкість: <span class="w-out" id="fWv">${t ? t.w : 5}</span> / 10 <span class="f-info" title="Наскільки велика це справа. Дрібна (полити квіти, винести сміття) — 1–3 · звичайна — 4–6 · велика (тренування, генеральне прибирання) — 7–10. Більша вага = більше відсотків у підсумку дня">i</span></label>
          <div class="w-range-row"><input type="range" class="f-range" id="fW" min="1" max="10" step="1" value="${t ? t.w : 5}"></div>
        </div>
        <div class="f-row"><label>Пріоритет: <b id="fPv">${t?.prio || 3} — ${['низький', 'середній', 'важливий', 'дуже важливий', 'критичний'][(t?.prio || 3) - 1]}</b> <span class="f-info" title="Наскільки терміново. 1 — можна коли-завгодно · 3 — звичайне · 5 — критичне, не можна пропускати. Кожен рівень додає +10% до максимуму балів: вага × 10 + пріоритет × 10">i</span></label>
          <input type="range" class="f-range" id="fPrio" min="1" max="5" step="1" value="${t?.prio || 3}">
        </div>
        <input type="hidden" id="fD0" value="${t?.diff0 || 5}"><span id="fD0v" hidden>${t?.diff0 || 5}</span>
        <div class="f-sec">3 · Кількість <span class="f-opt">— необов'язково</span></div>
        <div class="f-row"><label class="f-check"><input type="checkbox" id="fHasM" ${t?.metric ? 'checked' : ''}> Рахувати кількість (сторінки, км, грн…)</label>
          <div id="fMbox" class="f-mbox" style="${t?.metric ? '' : 'display:none'}">
            <label class="f-sublabel">Чим вимірюємо</label>
            <div class="f-units">
              ${['хв', 'стор.', 'км', 'грн', 'рази', 'кг'].map(u =>
                `<button type="button" class="f-unit" data-u="${u}" ${t?.metric?.unit === u ? 'data-on' : ''}>${u}</button>`).join('')}
            </div>
            <input type="text" id="fUnit" class="f-unit-in" value="${t?.metric ? esc(t.metric.unit) : ''}" placeholder="…або своя одиниця (напр. км греблі)">
          </div></div>
      </div>
      <div class="f2-r">
        <div class="f-sec">Розклад</div>
        <div class="f-row"><label>Повтор</label>
          <select id="fRep">
            <option value="day" ${rep === 'day' ? 'selected' : ''}>щодня</option>
            <option value="week" ${rep === 'week' ? 'selected' : ''}>дні тижня</option>
            <option value="month" ${rep === 'month' ? 'selected' : ''}>дати місяця</option>
            <option value="once" ${rep === 'once' ? 'selected' : ''}>один раз (дата)</option>
          </select></div>
        <div class="f-row" id="fWeekBox" style="${rep === 'week' ? '' : 'display:none'}"><label>Дні виконання</label>
          <div class="day-chips">${DAYS.map((n, i) =>
            `<label class="day-chip"><input type="checkbox" class="fDay" value="${i}" ${days.includes(i) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
          <div class="f-presets">
            <button type="button" class="f-pre" data-days="0,1,2,3,4,5,6">Всі</button>
            <button type="button" class="f-pre" data-days="0,1,2,3,4">Будні</button>
            <button type="button" class="f-pre" data-days="5,6">Вихідні</button>
          </div></div>
        <div class="f-row" id="fMonthBox" style="${rep === 'month' ? '' : 'display:none'}"><label>Числа місяця <span class="f-info" title="У місяцях без такого числа завдання просто пропускається">i</span></label>
          <div class="day-chips mdays">${Array.from({ length: 31 }, (_, i) => i + 1).map(dn =>
            `<label class="day-chip"><input type="checkbox" class="fMDay" value="${dn}" ${mdays.includes(dn) ? 'checked' : ''}><span>${dn}</span></label>`).join('')}</div>
        </div>
        <div class="f-row" id="fOnceBox" style="${rep === 'once' ? '' : 'display:none'}"><label>Дата виконання <span class="f-info" title="Завдання з'явиться лише в цей єдиний день">i</span></label>
          <input type="date" id="fDate" class="date-in" value="${t?.date || fmtD(addDays(today(), S.ui.dayOffset || 0))}">
        </div>
        <div class="f-row" id="fFromBox" style="${rep === 'once' ? 'display:none' : ''}"><label>Діє з дати <span class="f-info" title="Раніше цієї дати завдання не показується і не рахується у статистиці">i</span></label>
          <input type="date" id="fFrom" class="date-in" value="${t?.from || fmtD(today())}">
        </div>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn" data-action="save-task" data-id="${t ? t.id : ''}">Зберегти</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  wireTaskForm(m, t);
}

/* спільна розв'язка слухачів форми завдання — використовується і повною формою, і візардом */
function wireTaskForm(m, t) {
  const PRIO_N = ['низький', 'середній', 'важливий', 'дуже важливий', 'критичний'];
  const updMax = () => {
    const pr = +m.querySelector('#fPrio').value;
    m.querySelector('#fWv').textContent = m.querySelector('#fW').value;
    const pv = m.querySelector('#fPv');
    pv.textContent = pr + ' — ' + PRIO_N[pr - 1];
    pv.style.color = `hsl(${130 - (pr - 1) * 32},68%,${document.body.classList.contains('dark') ? 72 : 31}%)`;
  };
  ['fW', 'fPrio', 'fD0'].forEach(id => {
    const inp = m.querySelector('#' + id);
    paintRange(inp);
    inp.addEventListener('input', () => paintRange(inp));
  });
  ['fW', 'fPrio'].forEach(id => m.querySelector('#' + id).addEventListener('input', updMax));
  m.querySelector('#fD0').addEventListener('input', e => m.querySelector('#fD0v').textContent = e.target.value);
  updMax();
  m.querySelectorAll('.f-pre').forEach(b => b.addEventListener('click', () => {
    const set = new Set(b.dataset.days.split(',').map(Number));
    m.querySelectorAll('.fDay').forEach(cb => cb.checked = set.has(+cb.value));
  }));
  m.querySelector('#fRep').addEventListener('change', e => {
    const v = e.target.value;
    m.querySelector('#fWeekBox').style.display = v === 'week' ? '' : 'none';
    m.querySelector('#fMonthBox').style.display = v === 'month' ? '' : 'none';
    m.querySelector('#fOnceBox').style.display = v === 'once' ? '' : 'none';
    m.querySelector('#fFromBox').style.display = v === 'once' ? 'none' : '';
  });
  m.querySelector('#fCat').addEventListener('change', async e => {
    if (e.target.value !== '__new') return;
    if (Object.keys(CATS).length >= 12) { uiAlert('Максимум 12 категорій'); e.target.value = t?.cat || 'other'; return; }
    const name = ((await uiPrompt('Назва нової категорії:')) || '').trim();
    if (!name) { e.target.value = t?.cat || 'other'; return; }
    const key = 'x' + Math.random().toString(36).slice(2, 8);
    const col = CAT_PALETTE[Object.keys(CATS).length % CAT_PALETTE.length];
    (G().customCats = G().customCats || {})[key] = { n: name.slice(0, 20), c: col };
    syncCats(); save();
    const opt = document.createElement('option'); opt.value = key; opt.textContent = name.slice(0, 20);
    e.target.insertBefore(opt, e.target.querySelector('option[value="__new"]'));
    e.target.value = key;
  });
  m.querySelector('#fHasM').addEventListener('change', e =>
    m.querySelector('#fMbox').style.display = e.target.checked ? '' : 'none');
  m.querySelectorAll('.f-unit').forEach(b => b.addEventListener('click', () => {
    m.querySelector('#fUnit').value = b.dataset.u;
    m.querySelectorAll('.f-unit').forEach(x => x.removeAttribute('data-on'));
    b.setAttribute('data-on', '');
    m.querySelector('#fUnit').dispatchEvent(new Event('input'));
  }));
  m.querySelector('#fName').focus();
}

/* -------- візард створення завдання (пошаровий) -------- */
function openModal(id) {
  if (id) return openTaskForm(id);   // редагування — повна форма
  openTaskWiz();
}

function openTaskWiz() {
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  const EXAMPLES = ['Ранкова зарядка', 'Читання 20 сторінок', 'Підйом о 6:30', 'Англійська 15 хв',
                    'Прогулянка 5 км', 'Без солодкого', 'Тренування', 'Вода 2 літри'];
  m.innerHTML = `
    <h3 class="add-heading">${addIcon('task')}Нове завдання</h3>
    <div class="wiz-dots"><i class="on"></i><i></i><i></i><i></i></div>

    <div class="wiz-step" data-s="1">
      <div class="f-sec">Крок 1 · Що ти хочеш робити?</div>
      <div class="f-row"><label>Назва завдання</label>
        <input type="text" id="fName" placeholder="Наприклад: Читання книги" maxlength="120"></div>
      <div class="wiz-ex"><span class="muted">або обери ідею:</span>
        <div class="wiz-ex-chips">${EXAMPLES.map(x => `<button type="button" class="wiz-chip" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      </div>
    </div>

    <div class="wiz-step" data-s="2" hidden>
      <div class="f-sec">Крок 2 · Категорія і час</div>
      <div class="f-row"><label>Категорія <span class="f-info" title="Група завдань. Категорії качаються окремо — виконання дає XP категорії і піднімає її рівень">i</span></label>
        <select id="fCat">${Object.entries(CATS).map(([k, c]) =>
          `<option value="${k}">${c.n}</option>`).join('')}
          <option value="__new" class="f-newcat">＋ Нова категорія…</option></select></div>
      <div class="f-row"><label>Час виконання <span class="f-opt">— необов'язково</span> <span class="f-info" title="Плановий час виконання — показується біля назви і нагадує в стрічці">i</span></label>
        <input type="time" id="fTime" class="t-in" value=""></div>
      <div class="f-row"><label class="f-check"><input type="checkbox" id="fHasM"> Рахувати кількість (сторінки, км, грн…) <span class="f-opt">— необов'язково</span></label>
        <div id="fMbox" class="f-mbox" style="display:none">
          <label class="f-sublabel">Чим вимірюємо</label>
          <div class="f-units">
            ${['хв', 'стор.', 'км', 'грн', 'рази', 'кг'].map(u =>
              `<button type="button" class="f-unit" data-u="${u}">${u}</button>`).join('')}
          </div>
          <input type="text" id="fUnit" class="f-unit-in" value="" placeholder="…або своя одиниця (напр. км греблі)">
        </div></div>
    </div>

    <div class="wiz-step" data-s="3" hidden>
      <div class="f-sec">Крок 3 · Скільки балів варте?</div>
      <div class="f-row"><label>Важкість: <span class="w-out" id="fWv">5</span> / 10 <span class="f-info" title="Наскільки велика це справа. Дрібна (полити квіти) — 1–3 · звичайна — 4–6 · велика (тренування) — 7–10. Більша вага = більше відсотків у підсумку дня">i</span></label>
        <div class="w-range-row"><input type="range" class="f-range" id="fW" min="1" max="10" step="1" value="5"></div>
      </div>
      <div class="f-row"><label>Пріоритет: <b id="fPv">3 — важливий</b> <span class="f-info" title="Наскільки терміново. Кожен рівень додає +10% до максимуму балів">i</span></label>
        <input type="range" class="f-range" id="fPrio" min="1" max="5" step="1" value="3">
      </div>
      <input type="hidden" id="fD0" value="5"><span id="fD0v" hidden>5</span>
    </div>

    <div class="wiz-step" data-s="4" hidden>
      <div class="f-sec">Крок 4 · Коли виконувати?</div>
      <div class="f-row"><label>Повтор</label>
        <select id="fRep">
          <option value="week" selected>дні тижня</option>
          <option value="day">щодня</option>
          <option value="month">дати місяця</option>
          <option value="once">один раз (дата)</option>
        </select></div>
      <div class="f-row" id="fWeekBox"><label>Дні виконання</label>
        <div class="day-chips">${DAYS.map((n, i) =>
          `<label class="day-chip"><input type="checkbox" class="fDay" value="${i}"><span>${n}</span></label>`).join('')}</div>
        <div class="f-presets">
          <button type="button" class="f-pre" data-days="0,1,2,3,4,5,6">Всі</button>
          <button type="button" class="f-pre" data-days="0,1,2,3,4">Будні</button>
          <button type="button" class="f-pre" data-days="5,6">Вихідні</button>
        </div></div>
      <div class="f-row" id="fMonthBox" style="display:none"><label>Числа місяця</label>
        <div class="day-chips mdays">${Array.from({ length: 31 }, (_, i) => i + 1).map(dn =>
          `<label class="day-chip"><input type="checkbox" class="fMDay" value="${dn}"><span>${dn}</span></label>`).join('')}</div>
      </div>
      <div class="f-row" id="fOnceBox" style="display:none"><label>Дата виконання</label>
        <input type="date" id="fDate" class="date-in" value="${fmtD(addDays(today(), S.ui.dayOffset || 0))}">
      </div>
      <div class="f-row" id="fFromBox"><label>Діє з дати</label>
        <input type="date" id="fFrom" class="date-in" value="${fmtD(today())}">
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn ghost" id="wizBack" hidden>← Назад</button>
      <button class="btn" id="wizNext">Далі →</button>
      <button class="btn lime" data-action="save-task" data-id="" id="wizSave" hidden>Зберегти ✓</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;

  let ws = 1;
  const showW = n => {
    ws = n;
    m.querySelectorAll('.wiz-step').forEach(s => s.hidden = +s.dataset.s !== n);
    m.querySelectorAll('.wiz-dots i').forEach((d, k) => d.classList.toggle('on', k < n));
    m.querySelector('#wizBack').hidden = n === 1;
    m.querySelector('#wizNext').hidden = n === 4;
    m.querySelector('#wizSave').hidden = n !== 4;
    if (n === 4) {   // показати правильні розкладні блоки
      const v = m.querySelector('#fRep').value;
      m.querySelector('#fWeekBox').style.display = v === 'week' ? '' : 'none';
      m.querySelector('#fMonthBox').style.display = v === 'month' ? '' : 'none';
      m.querySelector('#fOnceBox').style.display = v === 'once' ? '' : 'none';
      m.querySelector('#fFromBox').style.display = v === 'once' ? 'none' : '';
    }
  };
  m.querySelector('#wizNext').addEventListener('click', () => {
    if (ws === 1) {
      const nm = m.querySelector('#fName');
      if (!nm.value.trim()) { nm.focus(); nm.classList.add('shake'); setTimeout(() => nm.classList.remove('shake'), 500); return; }
    }
    if (ws < 4) showW(ws + 1);
  });
  m.querySelector('#wizBack').addEventListener('click', () => { if (ws > 1) showW(ws - 1); });
  m.querySelectorAll('.wiz-chip').forEach(b => b.addEventListener('click', () => {
    const nm = m.querySelector('#fName');
    nm.value = b.dataset.x;
    nm.focus();
  }));
  wireTaskForm(m, null);
  showW(1);
}


/* примітка до завдання на конкретний день */
/* ---------- мобільна шторка дій по завданню ---------- */
function closeTaskSheet() {
  const x = document.querySelector('.tsheet-bd');
  if (x) x.remove();
}
function openTaskSheet(ds, id) {
  closeTaskSheet();
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const e = entry(ds, id);
  const done = !!e?.done, fail = !!e?.fail;
  const bd = document.createElement('div');
  bd.className = 'tsheet-bd';
  bd.innerHTML = `<div class="tsheet">
    <div class="tsheet-name">${esc(t.name)}</div>
    <div class="tsheet-btns">
      <button class="tsheet-btn ok${done ? ' on' : ''}" data-action="toggle" data-date="${ds}" data-id="${id}">✓<span>Виконано</span></button>
      <button class="tsheet-btn no${fail ? ' on' : ''}" data-action="fail" data-date="${ds}" data-id="${id}">✕<span>Не виконано</span></button>
      <button class="tsheet-btn wide" data-action="timer-start" data-id="${id}">⏱<span>Таймер</span></button>
    </div>
    <button class="tsheet-close">Скасувати</button>
  </div>`;
  document.body.appendChild(bd);
  bd.addEventListener('click', ev => {
    if (ev.target === bd || ev.target.closest('.tsheet-close')) { closeTaskSheet(); return; }
    const act = ev.target.closest('[data-action]');
    if (act && act.dataset.action !== 'note-open') setTimeout(closeTaskSheet, 140);
  });
}

function openTaskNote(dateStr, id) {
  const t = S.tasks.find(x => x.id === id);
  if (!t) return;
  const e = entry(dateStr, id) || {};
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `
    <h3 style="font-size:15px;line-height:1.35">${esc(t.name)}</h3>
    <div class="muted" style="margin:-8px 0 14px">${esc(dateStr)} · примітка до цього дня</div>
    <div class="f-row">
      <textarea id="fNote" class="note-ta" placeholder="Деталі, думки, результати, нагадування…">${esc(e.note || '')}</textarea>
    </div>
    <div class="modal-actions">
      ${e.note ? `<button class="btn danger" data-action="note-clear" data-date="${dateStr}" data-id="${t.id}">Очистити</button>` : ''}
      <button class="btn ghost" data-action="close-modal">Закрити</button>
      <button class="btn" data-action="task-note-save" data-date="${dateStr}" data-id="${t.id}">Зберегти</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  m.querySelector('#fNote').focus();
}

function saveTaskNote(dateStr, id) {
  const text = document.getElementById('fNote').value.trim();
  const day = S.log[dateStr] || (S.log[dateStr] = {});
  const e = day[id] || (day[id] = {});
  e.note = text || null;
  save();
  document.getElementById('modalBackdrop').hidden = true;
  render();
}

function saveTask(id) {
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  const name = m.querySelector('#fName').value.trim();
  if (!name) { m.querySelector('#fName').focus(); return; }
  const rep = m.querySelector('#fRep')?.value || 'week';
  let days, mdays = null, date = null;
  if (rep === 'once') {
    days = ALL.slice();
    date = m.querySelector('#fDate').value;
    if (!date) return uiAlert('Вибери дату виконання.');
  }
  else if (rep === 'day') days = ALL.slice();
  else if (rep === 'month') {
    mdays = [...m.querySelectorAll('.fMDay:checked')].map(x => +x.value).sort((a, b) => a - b);
    days = ALL.slice();
    if (!mdays.length) return uiAlert('Вибери хоча б одне число місяця.');
  }
  else {
    days = [...m.querySelectorAll('.fDay:checked')].map(x => +x.value).sort();
    if (!days.length) return uiAlert('Вибери хоча б один день тижня.');
  }
  const hasM = m.querySelector('#fHasM').checked;
  const unit = m.querySelector('#fUnit').value.trim() || 'од.';
  let metric = null;
  const oldT = id ? S.tasks.find(t2 => t2.id === id) : null;
  if (hasM) metric = oldT?.metric?.unit === unit ? {...oldT.metric} : {unit};
  const data = { name, cat: m.querySelector('#fCat').value, w: +m.querySelector('#fW').value,
                 days, mdays, date, metric,
                 from: rep === 'once' ? null : (m.querySelector('#fFrom').value || fmtD(today())),
                 prio: +m.querySelector('#fPrio').value || 3,
                 diff0: +m.querySelector('#fD0').value || 5,
                 time: m.querySelector('#fTime').value || null,
                 est: oldT?.est ?? null };                       // поле «орієнтовно хв» прибране — старі дані лишаються
  if (id) {
    const t = S.tasks.find(t => t.id === id);
    if (t) Object.assign(t, data);
  } else {
    const nt = { id: uid(), ...data };
    // якщо порядок уже задано вручну — нове завдання стає в кінець
    if (S.tasks.some(x => x.order != null))
      nt.order = Math.max(0, ...S.tasks.map(x => x.order || 0)) + 1;
    S.tasks.push(nt);
  }
  save();
  document.getElementById('modalBackdrop').hidden = true;
  render();
}

function exportData() {
  const blob = new Blob([JSON.stringify({ tasks: S.tasks, log: S.log }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tracker-${fmtD(today())}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* повна резервна копія: усі акаунти — файл сумісний із data.json десктопної версії */
function exportAcc(snapshot) {
  if (!snapshot && _saveTimer) _saveNow();
  const json = JSON.stringify(snapshot || ACC);
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `treker-dnya-${fmtD(today())}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importAcc(file) {
  const r = new FileReader();
  r.onerror = () => uiAlert('Не вдалося прочитати файл. Вибери його ще раз.');
  r.onload = async () => {
    try {
      const d = JSON.parse(r.result);
      if (!checkStore(d)) throw 0;
      const ids = Object.keys(d.accounts);
      if (!ids.length) throw 0;
      const existing = ACC;
      const matches = ids.filter(id => Object.hasOwn(ACC.accounts, id)).length;
      if (!(await uiConfirm(`Профілів у файлі: ${ids.length}. Буде додано: ${ids.length - matches}. Буде замінено: ${matches}.\nІнші профілі залишаться без змін.`, { ok: 'Імпортувати', title: '📥 Імпорт акаунтів' }))) return;
      if (existing !== ACC) return uiAlert('Профілі змінилися. Вибери файл повторно.');
      if (_saveTimer) _saveNow();
      const replaceActive = ACC.current && Object.hasOwn(d.accounts, ACC.current);
      const candidate = {...ACC, current: replaceActive ? null : ACC.current,
        accounts: {...ACC.accounts, ...d.accounts}};
      if (!persistAcc(candidate)) return uiAlert('Імпорт не виконано. Перевір вільне місце й оновлення в інших вкладках. Поточні профілі не замінено.');
      if (replaceActive) clearActiveProfile();
      document.getElementById('modalBackdrop').hidden = true;
      showAccPicker(false, !!ACC.current);
      if (typeof gToast === 'function') gToast('📥', 'Імпортовано', `акаунтів: ${ids.length}`);
    } catch { uiAlert('Файл не схожий на дані «Трекера дня»'); }
  };
  r.readAsText(file);
}

/* ================= швидке додавання (Ctrl+N) ================= */
const ADD_TYPES = {
  task: ['Завдання', 'Нове завдання', 'Розклад, повтори й бали', 'M4 4h16v16H4zM8 12l3 3 6-7'],
  temp: ['Справа', 'Нова справа', 'Разове нагадування без балів', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2'],
  note: ['Нотатка', 'Нова нотатка', 'Запис у блокноті', 'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8M8 12h4'],
  dream: ['Мрія', 'Нова мрія', 'Ціль або майбутня покупка', 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z']
};
function addIcon(kind) {
  return `<svg class="add-icon ${kind}" aria-hidden="true" viewBox="0 0 24 24"><path d="${ADD_TYPES[kind][3]}"/></svg>`;
}
function showAddMenu() {
  document.getElementById('addChoices').innerHTML = Object.entries(ADD_TYPES).map(([k, [name,, hint]]) =>
    `<button data-action="qa-open" data-k="${k}">${addIcon(k)}<span>${name}<small>${hint}</small></span></button>`).join('');
  document.getElementById('addMenu').showModal();
}
function openQuickAdd(kind) {
  pendingRate = null;                                  // не лишати «висіти» недозаповнену оцінку
  if ((kind || S.ui.qaKind || 'task') === 'task') { openModal(null); return; }   // завдання — одразу повна форма
  S.ui.qaKind = kind || S.ui.qaKind || 'task';
  const k = S.ui.qaKind;
  const now = new Date(), defH = pad(Math.min(now.getHours() + 1, 23));
  const forms = {
    temp: `<div class="f-params" style="margin-top:0">
        <div><label>час</label><input type="time" id="qaTime" value="${defH}:00"></div>
        <div><label>дата</label><input type="date" id="qaDate" class="date-in" value="${fmtD(today())}"></div></div>
      <div class="f-row" style="margin-top:12px"><label>Текст</label>
        <input type="text" id="qaText" maxlength="140" placeholder="Що потрібно зробити?"></div>`,
    note: `<div class="f-row"><label>Назва</label>
        <input type="text" id="qaTitle" maxlength="80" placeholder="Назва нотатки…"></div>
      <div class="f-row"><label>Текст (не обов'язково)</label>
        <textarea id="qaText" class="note-ta" rows="4" placeholder="Текст нотатки…"></textarea></div>`,
    dream: `<div class="f-row"><label>Назва</label>
        <input type="text" id="qaTitle" maxlength="140" placeholder="Про що мрієш?"></div>
      <div class="f-params">
        <div><label>тип</label>
          <select id="qaDKind"><option value="buy">🛒 Купити</option><option value="do">🎯 Зробити</option></select></div>
        <div><label>ціна, грн (необов'язково)</label>
          <input type="number" id="qaPrice" min="0" step="1"></div></div>`
  };
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.innerHTML = `<h3 class="add-heading">${addIcon(k)}${ADD_TYPES[k][1]}</h3>
    ${forms[k]}
    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn lime" data-action="qa-save">Додати</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  const f = m.querySelector('#qaTitle') || m.querySelector('#qaText');
  if (f) f.focus();
}
function quickAddSave() {
  const m = document.getElementById('modal'), k = S.ui.qaKind || 'temp';
  let toast = null;
  if (k === 'temp') {
    const tx = m.querySelector('#qaText'), text = tx.value.trim();
    if (!text) { tx.focus(); return; }
    const time = m.querySelector('#qaTime').value;
    S.temp.push({ id: uid(), text, time, midnight:time === '00:00',
                  done: false, fired: false, date: m.querySelector('#qaDate').value || fmtD(today()) });
    maybeAskNotif(m.querySelector('#qaTime').value);
    toast = ['⏰', 'Справа додана', text];
  } else if (k === 'note') {
    const ti = m.querySelector('#qaTitle'), title = ti.value.trim();
    if (!title) { ti.focus(); return; }
    const n = { id: uid(), title, text: m.querySelector('#qaText').value, ts: Date.now() };
    S.notes.push(n); S.ui.noteId = n.id;
    toast = ['🗒', 'Нотатку створено', title];
  } else if (k === 'dream') {
    const ti = m.querySelector('#qaTitle'), title = ti.value.trim();
    if (!title) { ti.focus(); return; }
    const priceInput = m.querySelector('#qaPrice');
    if (!priceInput.reportValidity()) return;
    const price = +priceInput.value || null;
    S.dreams.push({ id: uid(), title, kind: m.querySelector('#qaDKind').value,
                    price, saved: price ? 0 : null, done: false, ts: Date.now(),
                    deadline: null, diff: 5, taskId: null });
    toast = ['🌟', 'Мрію додано', title];
  }
  save();
  document.getElementById('modalBackdrop').hidden = true;
  render();
  if (toast && typeof gToast === 'function') gToast(toast[0], toast[1], toast[2]);
}

/* ================= вигляд: ОРГАНАЙЗЕР (справи + блокнот + мрії) ================= */
/* домашня картка органайзера — стислий огляд усіх трьох розділів */
function vOrgHome() {
  const ds = fmtD(today()), now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  /* --- справи сьогодні --- */
  const tToday = (S.temp || []).filter(t => (t.date || ds) === ds);
  const tDone = tToday.filter(t => t.done).length;
  const tOver = (S.temp || []).filter(t => !t.done && !t.fail && (t.date || ds) < ds);
  const pending = tToday.filter(t => !t.done && !t.fail)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const upcoming = pending.filter(t => {
    const [h, m] = (t.time || '0:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0) >= nowMin;
  });
  const tBar = tToday.length
    ? `<li><div class="bar" title="виконано ${tDone} з ${tToday.length}"><i style="width:${Math.round(tDone / tToday.length * 100)}%"></i></div></li>` : '';
  const tList = tBar + ((upcoming.length ? upcoming : pending).slice(0, 4)
    .map(t => `<li><span class="tm-chip">${esc(t.time || '--:--')}</span> ${esc(t.text)}</li>`).join('')
    || `<li class="muted">${tToday.length ? 'усі справи на сьогодні закриті' : 'справ на сьогодні немає'}</li>`);
  /* --- блокнот --- */
  const notes = (S.notes || []).slice().sort((a, b) => b.ts - a.ts);
  const nList = notes.slice(0, 3)
    .map(n => { const nd = new Date(n.ts);
      return `<li><b>${n.pinned ? '📌 ' : ''}${esc(n.title || 'Без назви')}</b>
        <span class="muted"> — ${esc((n.text || '').replace(/\s+/g, ' ').trim().slice(0, 45))}</span>
        <span class="muted" style="float:right;font-size:10.5px">${pad(nd.getDate())}.${pad(nd.getMonth() + 1)}</span></li>`; }).join('')
    || '<li class="muted">нотаток поки немає</li>';
  /* --- мрія --- */
  const dr = (S.dreams || []).filter(d => !d.done)
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  const dList = dr.slice(0, 3).map(d => {
    const left = d.deadline ? calendarOffset(d.deadline) : null;
    const pct = d.price ? Math.min(100, Math.round((d.saved || 0) / d.price * 100)) : null;
    return `<li><b>${esc(d.title)}</b>
      <span class="muted">${left === null ? 'без терміну' : left >= 0 ? `залишилось ${left} дн.` : `прострочено на ${-left} дн.`}</span>
      ${pct !== null ? `<div class="bar" style="margin-top:4px"><i style="width:${pct}%"></i></div>` : ''}</li>`;
  }).join('') || '<li class="muted">активних мрій немає</li>';

  const card = (k, s, name, stat, list) => `<div class="card org-card">
    <button class="org-link" data-action="misc-sec" data-s="${s}">
      ${addIcon(k)}<span>${name}<small>${stat}</small></span>
    </button>
    <ul class="org-list">${list}</ul>
    <button class="btn ghost org-create" data-action="qa-open" data-k="${k}">＋ ${ADD_TYPES[k][1]}</button>
  </div>`;
  return `<section class="org-home">
    ${card('temp', 'temp', 'Справи', `Сьогодні виконано ${tDone} з ${tToday.length}`,
      tList + (tOver.length ? `<li class="org-od">Прострочено: ${tOver.length}</li>` : ''))}
    ${card('note', 'notes', 'Блокнот', `Усього записів: ${notes.length}`, nList)}
    ${card('dream', 'dreams', 'Мрії', `Активних: ${dr.length}`, dList)}
  </section>`;
}

function vMisc() {
  const cur = S.ui.miscSec || 'home';
  const tabs = [['home','Огляд',vOrgHome], ['temp','Справи',vTemp], ['notes','Блокнот',vNotes], ['dreams','Мрії',vDreams]];
  const [id,, view] = tabs.find(([key]) => key === cur) || tabs[0];
  return `<nav class="org-nav" aria-label="Органайзер">${tabs.map(([key, label]) =>
    `<button data-action="misc-sec" data-s="${key}" ${key === id ? 'aria-current="page"' : ''}>${label}</button>`).join('')}</nav>
    <div id="misc-${id}">${view()}</div>`;
}

/* ================= рендер ================= */

function applyHeroBg() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const rank = document.querySelector('.rank-panel');
  const strip = document.querySelector('.gstrip');
  const p = (ACC.accounts && ACC.accounts[ACC.current] && ACC.accounts[ACC.current].profile) || {};
  if (!p.bg) {
    delete hero._photoLayout;
    delete hero._crop;
    for (const el of [hero, rank, strip]) {
      if (!el?._bgk) continue;
      delete el._bgk;
      for (const key of ['backgroundImage','backgroundSize','backgroundPosition','backgroundRepeat']) el.style[key] = '';
    }
    return;
  }
  const vis = Math.max(0, Math.min(100, p.bgOp == null ? 45 : p.bgOp)) / 100;
  const a = Math.max(0.25, 1 - vis);
  const a2 = Math.min(0.95, a + 0.33);
  const bx = Math.max(0, Math.min(100, p.bgX == null ? 50 : p.bgX)) / 100;
  const by = Math.max(0, Math.min(100, p.bgY == null ? 50 : p.bgY)) / 100;

  /* cover-математика: спільне полотно шириною в увесь рядок */
  const row = hero.parentElement;
  const W = row ? row.offsetWidth : hero.offsetWidth;
  // Зміни тексту, таймера та висоти вкладки не мають пересувати кадр.
  const layout = [W, strip, p.bg, p.bgW, p.bgH, vis, bx, by];
  if (hero._photoLayout && layout.every((v, i) => v === hero._photoLayout[i])) return;
  if (!W) return;
  hero._photoLayout = layout;
  let H = hero.offsetHeight || 120;
  if (strip) {
    /* полотно продовжується вертикально аж до низу смуги героя */
    const ext = strip.getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
    if (ext > H) H = ext;
  }
  const iw = p.bgW || 1600, ih = p.bgH || 900;
  /* запас 6% в обох осях: без нього на вузьких/широких екранах одна вісь знала нульовий
     переповнення — і виставлена користувачем фокусна точка кадру просто губилась */
  const scale = Math.max(W * 1.06 / iw, H * 1.06 / ih);
  const pw = Math.round(iw * scale), ph = Math.round(ih * scale);
  hero._crop = {W, H, pw, ph};
  const offX = -Math.round(Math.max(0, pw - W) * bx);
  const offY = -Math.round(Math.max(0, ph - H) * by);

  const overlay = 'linear-gradient(180deg,rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a2.toFixed(2) + '))';
  const tex = 'repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 16px),' +
    'repeating-linear-gradient(0deg,rgba(255,255,255,.02) 0 1px,transparent 1px 9px)';
  const base = 'linear-gradient(115deg,#46543f 0%,#2c352a 45%,#1d241c 100%)';

  const _setBg = (el, img, size, pos, rep) => {            // кеш: однаковий фон не перевиставляємо — інакше блимає
    const k = img + '|' + size + '|' + pos;
    if (el._bgk === k) return;
    el._bgk = k;
    el.style.backgroundImage = img;
    el.style.backgroundSize = size;
    el.style.backgroundPosition = pos;
    el.style.backgroundRepeat = rep;
  };
  _setBg(hero, overlay + ',' + tex + ',url("' + p.bg + '"),' + base,
    'auto,auto,auto,' + pw + 'px ' + ph + 'px,auto',
    '0 0,0 0,0 0,' + offX + 'px ' + offY + 'px,0 0',
    'no-repeat,no-repeat,no-repeat,no-repeat,no-repeat');

  if (rank) {
    /* ТОЙ САМИЙ масштаб полотна що й hero — інакше шов буде видно.
       зсув правої панелі відносно лівої — фото продовжується безшовно */
    const shift = rank.offsetLeft - hero.offsetLeft;
    const offXR = offX - shift;
    _setBg(rank, overlay + ',url("' + p.bg + '"),' + base,
      'auto,' + pw + 'px ' + ph + 'px,auto',
      '0 0,' + offXR + 'px ' + offY + 'px,0 0',
      'no-repeat,no-repeat,no-repeat');
  }

  if (strip && strip.getBoundingClientRect().height > 0) {
    /* смуга героя — вертикальне продовження того самого полотна */
    const sr = strip.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const dxS = Math.round(sr.left - hr.left), dyS = Math.round(sr.top - hr.top);
    _setBg(strip, overlay + ',url("' + p.bg + '"),' + base,
      'auto,' + pw + 'px ' + ph + 'px,auto',
      '0 0,' + (offX - dxS) + 'px ' + (offY - dyS) + 'px,0 0',
      'no-repeat,no-repeat,no-repeat');
  }
}
if (!window._heroBgRs) {
  window._heroBgRs = true;
  addEventListener('resize', () => {
    clearTimeout(window._heroBgRt);
    window._heroBgRt = setTimeout(() => {
      applyHeroBg();
      if (document.getElementById('bgCrop')?.clientWidth) initBgCrop();
    }, 200);
  });
}

/* живий повзунок прозорості фону (inline-обробник як у qslider) */
function bgXYLive(el, key) {
  const v = +el.value;
  const acc = ACC.accounts && ACC.accounts[ACC.current];
  if (!acc) return;
  acc.profile = acc.profile || {};
  acc.profile[key] = v;
  const out = document.getElementById(key + 'V');
  if (out) out.textContent = v + '%';
  applyHeroBg();
  clearTimeout(bgXYLive._t);
  bgXYLive._t = setTimeout(() => persistAcc(), 600);
}

function bgOpLive(el) {
  const v = +el.value;
  const out = document.getElementById('bgOpV');
  if (out) out.textContent = v + '%';
  const acc = ACC.accounts && ACC.accounts[ACC.current];
  if (!acc) return;
  acc.profile = acc.profile || {};
  acc.profile.bgOp = v;
  applyHeroBg();
  cropOverlayPaint(v);
  clearTimeout(bgOpLive._t);
  bgOpLive._t = setTimeout(() => persistAcc(), 600);
}

/* затемнення превью редактора — та сама формула що й у панелі */
function cropOverlayPaint(v) {
  const ov = document.querySelector('#bgCrop .bg-crop-ov');
  if (!ov) return;
  const vis = v / 100;
  const a = Math.max(0.25, 1 - vis), a2 = Math.min(0.95, a + 0.33);
  ov.style.background = 'linear-gradient(180deg,rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a2.toFixed(2) + '))';
}

/* інтерактивне перетягування області фото панелі */
function initBgCrop() {
  const frame = document.getElementById('bgCrop');
  const img = document.getElementById('bgCropImg');
  if (!frame || !img) return;
  const acc = ACC.accounts && ACC.accounts[ACC.current];
  if (!acc || !acc.profile || !acc.profile.bg) return;
  const p = acc.profile;
  // Зменшена копія спільного полотна шапки, звання і смуги героя.
  const crop = document.querySelector('.hero')?._crop;
  const fw = frame.clientWidth;
  if (!fw || !crop) return;
  const scale = fw / crop.W;
  const fh = Math.round(crop.H * scale);
  frame.style.height = fh + 'px';
  const pw = Math.round(crop.pw * scale), ph = Math.round(crop.ph * scale);
  img.style.width = pw + 'px';
  img.style.height = ph + 'px';
  img.style.backgroundImage = 'url("' + p.bg + '")';
  cropOverlayPaint(p.bgOp == null ? 45 : p.bgOp);
  const place = () => {
    const ox = -Math.round(Math.max(0, pw - fw) * (p.bgX == null ? 50 : p.bgX) / 100);
    const oy = -Math.round(Math.max(0, ph - fh) * (p.bgY == null ? 50 : p.bgY) / 100);
    img.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
    document.querySelectorAll('.acc-hero2,.acc-share-card').forEach(el => {
      el.style.backgroundPosition = `0 0,${p.bgX ?? 50}% ${p.bgY ?? 50}%,0 0`;
    });
  };
  place();
  frame.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    frame.setPointerCapture(e.pointerId);
    const sx = e.clientX, sy = e.clientY;
    const bx0 = p.bgX == null ? 50 : p.bgX, by0 = p.bgY == null ? 50 : p.bgY;
    const rx = Math.max(1, pw - fw), ry = Math.max(1, ph - fh);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      p.bgX = Math.max(0, Math.min(100, bx0 - (ev.clientX - sx) / rx * 100));
      p.bgY = Math.max(0, Math.min(100, by0 - (ev.clientY - sy) / ry * 100));
      place();
      applyHeroBg();
    };
    const up = ev => {
      if (ev.pointerId !== e.pointerId) return;
      frame.onpointermove = frame.onpointerup = frame.onpointercancel = frame.onlostpointercapture = null;
      if (ACC.accounts[ACC.current] !== acc) return;
      if (ev.type !== 'pointerup' || !persistAcc()) {
        p.bgX = bx0;
        p.bgY = by0;
        place();
        applyHeroBg();
      }
    };
    frame.onpointermove = move;
    frame.onpointerup = frame.onpointercancel = frame.onlostpointercapture = up;
  };
}


/* ---------------- перевірка оновлення застосунку (native) ----------------
   веб-версія оновлюється сама через service worker; нативна апка має зашиту
   версію — раз на день питаємо version.json з продакшну і показуємо банер */
function checkAppUpdate() {
  try {
    if (!window.Capacitor) return;
    if (window._updChecked) return;
    window._updChecked = true;
    fetch('https://treker.pp.ua/version.json?ts=' + Date.now())
      .then(r => r.ok ? r.json() : null)
      .then(j => {
        if (!j || !(j.v > (window.VER || 0))) return;
        if (document.querySelector('.upd-banner')) return;
        const b = document.createElement('div');
        b.className = 'upd-banner';
        b.innerHTML = '<span>⬆ Доступна нова версія <b>v' + j.v + '</b></span>' +
          '<b class="upd-go">Оновити</b><i class="upd-x" title="пізніше">✕</i>';
        b.querySelector('.upd-go').onclick = () =>
          window.open('https://play.google.com/store/apps/details?id=ua.pp.treker', '_blank');
        b.querySelector('.upd-x').onclick = () => b.remove();
        const panel = document.querySelector('.panel');
        if (panel) panel.prepend(b);
      })
      .catch(() => {});
  } catch (e) {}
}

function render() {
  if (!appReady || !ACC.current || !ACC.accounts[ACC.current]) return;
  catLvCache = null;                    // рівні категорій — перерахувати на цьому рендері
  document.body.classList.toggle('no-hero', S.ui.tab !== 'today');   // верхня панель лише на «Сьогодні»
  if (S.ui.tab === 'future') S.ui.tab = 'today';   // розділ видалений — відкат зі старих збережень
  renderNav();
  const v = document.getElementById('view');
  try {
    v.innerHTML = S.ui.tab === 'today' ? vToday()
                : S.ui.tab === 'hero' ? (typeof vHero === 'function' ? vHero() : '')
                : S.ui.tab === 'stats' ? vStats()
                : S.ui.tab === 'cal' ? vCal()
                : S.ui.tab === 'misc' ? vMisc()
                : S.ui.tab === 'awards' ? (typeof vAwards === 'function' ? vAwards() : '')
                : S.ui.tab === 'quotes' ? (typeof vQuotes === 'function' ? vQuotes() : '')
                : S.ui.tab === 'guide' ? (typeof vGuide === 'function' ? vGuide() : '')
                : S.ui.tab === 'support' ? vSupport()
                : vToday();
    if (typeof refreshGStrip === 'function') refreshGStrip();   // стрічка героя — не переписувати DOM без змін
  } catch (err) {
    console.error('render:', err);
    v.innerHTML = `<section class="card" style="border-color:#d08a7d">
      <h3 style="color:#b04030">⚠ Помилка рендера вкладки «${esc(S.ui.tab)}»</h3>
      <div style="font:12px/1.5 monospace;white-space:pre-wrap;color:#7a3428">${esc(err.message)}\n${esc((err.stack || '').split('\n').slice(0, 5).join('\n'))}</div></section>`;
  }
  demoAnim();
  applyHeroBg();
}

/* анімований приклад у порожній таблиці — друкує справу, додає рядок, відмічаеться */
let _demoGen = 0;
function demoAnim() {
  const box = document.getElementById('demoBox');
  if (!box || box.dataset.run) return;
  box.dataset.run = '1';
  const gen = ++_demoGen;
  const typeEl = document.getElementById('demoType');
  const row = document.getElementById('demoRow');
  const check = document.getElementById('demoCheck');
  const nameEl = document.getElementById('demoName');
  const txt = 'Пробіжка 20 хвилин';
  const alive = () => gen === _demoGen && document.contains(box);
  const step = (fn, ms) => setTimeout(() => { if (alive()) fn(); }, ms);
  let t = 700;
  for (let i = 1; i <= txt.length; i++) {
    const c = txt.slice(0, i);
    step(() => { typeEl.textContent = c; }, t);
    t += 60 + Math.random() * 55;
  }
  step(() => { row.hidden = false; nameEl.textContent = txt; typeEl.textContent = ''; }, t + 400); t += 1100;
  step(() => { check.classList.add('on'); row.classList.add('done'); }, t + 900); t += 1000;
  step(() => { box.classList.add('fade'); }, t + 1600); t += 2300;
  step(() => {
    box.classList.remove('fade'); row.hidden = true;
    check.classList.remove('on'); row.classList.remove('done');
    nameEl.textContent = ''; typeEl.textContent = '';
    box.dataset.run = ''; demoAnim();
  }, t + 600);
}

/* ================= події ================= */
/* миттєве перемикання розділів навпанелі по pointerdown — синтезований click на тачі
   іноді «з'їдається» першим дотиком, тож не чекаємо його */
let _navPdTs = 0;
document.addEventListener('pointerdown', e => {
  const pill = e.target.closest('#mainNav [data-action="tab"]');
  if (!pill || !e.isPrimary) return;
  const id = pill.dataset.tab;
  if (typeof S === 'undefined' || !S.ui || S.ui.tab === id) return;
  _navPdTs = Date.now();
  S.ui.tab = id;
  if (S.ui.tab === 'misc') S.ui.miscSec = 'home';
  if (S.ui.tab === 'today') S.ui.dayOffset = 0;
  try { const st = (G().stat = G().stat || {}); st.tabs = st.tabs || {}; st.tabs[id] = 1; } catch {}
  if (!PANEL && !hasPy()) history.replaceState(null, '', '#' + S.ui.tab);
  render();
  window.scrollTo(0, 0);
});

document.addEventListener('click', async e => {
  const dEl = e.target.closest('[data-dlg]');           // програмний діалог: ok → значення/true, скасувати → null
  if (dEl) { const inp = document.getElementById('dlgIn');
    _dlgDone(dEl.dataset.dlg === 'ok' ? (inp ? inp.value : true) : null); return; }
  if (e.target.id === 'dlgBackdrop') { _dlgDone(null); return; }
  if (e.target.id === 'addMenu') return e.target.close();
  const el = e.target.closest('[data-action]');
  if (!el) {
    if (e.target.id === 'modalBackdrop' || e.target.id === 'pvBackdrop' || e.target.id === 'alarmBackdrop') e.target.hidden = true;
    return;
  }
  const a = el.dataset.action;
  if (a === 'more') return document.getElementById('moreDialog').showModal();
  if (a === 'whats-new') { document.getElementById('moreDialog').close(); if (window.openUpdates) openUpdates(); return; }
  if (el.closest('#moreDialog') && a !== 'theme') document.getElementById('moreDialog').close();
  // статистика використання для досягнень
  try {
    const st = (G().stat = G().stat || {});
    st.seen = st.seen || {};
    st.seen[a] = (st.seen[a] || 0) + 1;
    if (a === 'widget' || a === 'timer-open' || a === 'notesw') st.wid = (st.wid || 0) + 1;
    if (a === 'timer-start') st.tmr = (st.tmr || 0) + 1;
    if (a === 'qt-add') st.qa = (st.qa || 0) + 1;
    if (a === 'tab') { st.tabs = st.tabs || {}; st.tabs[el.dataset.tab] = 1; }
  } catch {}
  if (a && a.startsWith('q-')) { if (typeof qAct === 'function') qAct(a, el); return; }
  if (a === 'tab') {
    if (S.ui.tab === el.dataset.tab && Date.now() - _navPdTs < 500) return;   // уже перемкнено pointerdown'ом
    S.ui.tab = el.dataset.tab;
    if (S.ui.tab === 'misc') S.ui.miscSec = 'home';
    if (S.ui.tab === 'today') S.ui.dayOffset = 0;
    if (!PANEL && !hasPy()) history.replaceState(null, '', '#' + S.ui.tab);
    render();
    window.scrollTo(0, 0);
  }
  else if (a === 'misc-sec') {
    S.ui.tab = 'misc'; S.ui.miscSec = el.dataset.s || 'home'; render();
    document.querySelector('.org-nav')?.scrollIntoView({block:'nearest'});
  }

  else if (a === 'guide-sec') { S.ui.guideSec = el.dataset.s; render(); return; }

  else if (a === 'fuse-pick') {
    const y = +el.dataset.y, g = G();
    if (S.ui.fuseSel == null) { S.ui.fuseSel = y; render(); return; }
    if (S.ui.fuseSel === y) { S.ui.fuseSel = null; render(); return; }
    const a1 = (g.awards || []).find(x => x.year === S.ui.fuseSel);
    const a2 = (g.awards || []).find(x => x.year === y);
    S.ui.fuseSel = null;
    if (!a1 || !a2) { render(); return; }
    const r1 = FULL_RANKS.indexOf(a1.rank), r2 = FULL_RANKS.indexOf(a2.rank);
    const res = RANK_G(r1) === RANK_G(r2) ? Math.round((r1 + r2) / 1.5) : Math.min(56, r1 + r2);
    (g.fusions = g.fusions || []).push({ a: { year: a1.year, rank: a1.rank }, b: { year: a2.year, rank: a2.rank }, res });
    save(); render(); return;
  }

  else if (a === 'fuse-split') {
    const g = G(); (g.fusions || []).splice(+el.dataset.i, 1); save(); render(); return;
  }

  else if (a === 'toggle') {
    if (lockedDay(el.dataset.date)) return;
    const e = entry(el.dataset.date, el.dataset.id);
    if (e?.done) {
      if (!e.rating || !e.diff) openRateModal(el.dataset.date, el.dataset.id, 'done');  // дозаповнити оцінки
      else toggleTask(el.dataset.date, el.dataset.id);                                  // зняття
    }
    else openRateModal(el.dataset.date, el.dataset.id, 'done');
  }
  else if (a === 'fail') {
    if (lockedDay(el.dataset.date)) return;
    const e = entry(el.dataset.date, el.dataset.id);
    toggleFail(el.dataset.date, el.dataset.id);
  }
  else if (a === 'rate-pick') {
    if (pendingRate) {
      const k = el.dataset.k || 'v';
      pendingRate[k] = +el.dataset.v;
      pendingRate[k === 'd' ? 'tD' : 'tV'] = true;
      const okB = document.getElementById('rateOkBtn');
      if (okB) okB.disabled = false;
      document.querySelectorAll(`.rate-chip[data-k="${k}"]`).forEach(c => c.classList.toggle('sel', +c.dataset.v === pendingRate[k]));
      document.getElementById(k === 'd' ? 'diffLbl' : 'rateLbl').textContent = (k === 'd' ? diffLabel : rateLabel)(pendingRate[k]);
    }
  }
  else if (a === 'rate-ok' || a === 'rate-skip') {
    const p = pendingRate;
    const mv = document.getElementById('rateMetric');
    const mval = mv && mv.value !== '' ? Math.max(0, Number(mv.value) || 0) : null;
    pendingRate = null;
    document.getElementById('modalBackdrop').hidden = true;
    if (p) {
      if (lockedDay(p.date)) return;
      if (a === 'rate-skip') { p.v = 5; p.d = 5; }
      const e0 = entry(p.date, p.id);
      const already = p.mode === 'done' ? e0?.done : e0?.fail;
      if (!already && p.mode === 'done') {
        toggleTask(p.date, p.id, {rating:p.v, diff:p.d, value:mval});
        return;
      }
      if (!already) toggleFail(p.date, p.id);
      const e = entry(p.date, p.id);
      if (e && (mval !== null || p.v || p.d)) {
        if (mval !== null) e.value = mval;
        if (p.v) e.rating = p.v; if (p.d) e.diff = p.d;
        save(); render();
      }
    }
  }
  else if (a === 'day-prev') { S.ui.dayOffset = Math.max(-backLimit(), (S.ui.dayOffset || 0) - 1); render(); }
  else if (a === 'day-next') { S.ui.dayOffset++; render(); }
  else if (a === 'day-now') { S.ui.dayOffset = 0; render(); }
  else if (a === 'note-open') openTaskNote(el.dataset.date, el.dataset.id);
  else if (a === 'task-menu') {
    openTaskSheet(el.dataset.date, el.dataset.id);
  }
  else if (a === 'task-note-save') saveTaskNote(el.dataset.date, el.dataset.id);
  else if (a === 'note-clear') {
    const day = S.log[el.dataset.date];
    if (day?.[el.dataset.id]) { day[el.dataset.id].note = null; save(); }
    document.getElementById('modalBackdrop').hidden = true; render();
  }
  else if (a === 'range') { S.ui.range = el.dataset.range; render(); }
  else if (a === 'tchart') openTaskChart(el.dataset.id);
  else if (a === 'eff-toggle') { effTableOpen = !effTableOpen; render(); }
  else if (a === 'tmgr-open') openTasksMgr();
  else if (a === 'cat-ren') {
    const k = el.dataset.id, cur = CATS[k];
    if (!cur) return;
    const name = ((await uiPrompt('Нова назва категорії:', cur.n)) || '').trim();
    if (!name || name === cur.n) return;
    (G().customCats = G().customCats || {})[k] = { n: name.slice(0, 20), c: cur.c };
    syncCats(); save(); render();
    if (!document.getElementById('modalBackdrop').hidden) openTasksMgr();
  }
  else if (a === 'cat-del') {
    const k = el.dataset.id, cur = CATS[k];
    if (!cur || k === 'other') return;
    const cnt = S.tasks.filter(t => t.cat === k).length;
    if (!(await uiConfirm(`Видалити категорію «${cur.n}»?${cnt ? `\n${cnt} завдань перейдуть у «Інше».` : ''}`, { danger: true, ok: 'Видалити', title: 'Категорія' }))) return;
    S.tasks.forEach(t => { if (t.cat === k) t.cat = 'other'; });
    const g = G();
    (g.delCats = g.delCats || {})[k] = 1;
    if (g.customCats) delete g.customCats[k];
    syncCats(); save(); render();
    if (!document.getElementById('modalBackdrop').hidden) openTasksMgr();
  }
  else if (a === 'stat-card') {
    const k = el.dataset.k;
    if (k === 'bonus') openAchBonus(); else openStatCard(k);
  }
  else if (a === 'cal-view') { S.ui.calView = el.dataset.v; render(); }
  else if (a === 'hm-mode') { S.ui.hmMode = el.dataset.v; render(); }
  else if (a === 'hm-m-prev' || a === 'hm-m-next') {
    const cy0 = new Date().getFullYear(), cm0 = new Date().getMonth();
    let hm = S.ui.hmM != null ? S.ui.hmM : ((S.ui.calY || cy0) === cy0 ? cm0 : 0);
    hm += a === 'hm-m-next' ? 1 : -1;
    if (hm < 0) { hm = 11; S.ui.calY = (S.ui.calY || cy0) - 1; }
    if (hm > 11) { hm = 0; S.ui.calY = (S.ui.calY || cy0) + 1; }
    S.ui.hmM = hm; render();
  }
  else if (a === 'cal-w-prev') { S.ui.calWeekOff = (S.ui.calWeekOff || 0) - 1; render(); }
  else if (a === 'cal-w-next') { S.ui.calWeekOff = (S.ui.calWeekOff || 0) + 1; render(); }
  else if (a === 'cal-m-prev' || a === 'cal-m-next') {
    const now2 = new Date();
    let y2 = S.ui.calY ?? now2.getFullYear(), m2 = S.ui.calM ?? now2.getMonth();
    m2 += a === 'cal-m-next' ? 1 : -1;
    if (m2 < 0) { m2 = 11; y2--; } else if (m2 > 11) { m2 = 0; y2++; }
    S.ui.calY = y2; S.ui.calM = m2; render();
  }
  else if (a === 'cal-y-prev') { S.ui.calY = (S.ui.calY || new Date().getFullYear()) - 1; render(); }
  else if (a === 'cal-y-next') {
    const cy2 = new Date().getFullYear();
    if ((S.ui.calY || cy2) < cy2) { S.ui.calY = (S.ui.calY || cy2) + 1; render(); }
  }
  else if (a === 'hide-done') { hideDone = !hideDone; render(); }
  else if (a === 'pause') openPause();
  else if (a === 'pause-cal') {
    const g = G(); g.paused = g.paused || {};
    if (g.paused[el.dataset.ds]) delete g.paused[el.dataset.ds];
    else g.paused[el.dataset.ds] = 1;
    save(); openPause(); render();
  }
  else if (a === 'pause-m-prev' || a === 'pause-m-next') {
    S.ui.pauseYM = (S.ui.pauseYM || 0) + (a === 'pause-m-next' ? 1 : -1);
    openPause();
  }
  else if (a === 'pause-week') {
    const g = G(); g.paused = g.paused || {};
    const ds0 = fmtD(addDays(today(), S.ui.dayOffset || 0));
    for (let d = new Date(ds0 + 'T12:00:00'), i = 0; i < 7; i++, d = addDays(d, 1))
      g.paused[fmtD(d)] = 1;
    save(); openPause(); render();
  }
  else if (a === 'theme') {
    const g = G();
    g.theme = THEMES[(THEMES.indexOf(g.theme || 'light') + 1) % THEMES.length];
    applyTheme(); save();
    // без render() — тема це лише клас на <body>, перемальовка ре-анімувала б усі смуги
    const tb = document.getElementById('themeBtn');
    if (tb) { const tm = THEME_META[g.theme]; tb.innerHTML = `<span class="mr-ic">${tm[0]}</span><span class="mr-t">Тема: ${tm[1]}</span>`; tb.title = `Тема: ${tm[1]} — натисни для наступної`; }
  }
  else if (a === 'acc-pick') {
    e.stopPropagation();
    const p = ACC.accounts[el.dataset.id]?.profile;
    if (p?.pw) showAccPw(el.dataset.id); else enterAccount(el.dataset.id);
  }
  else if (a === 'acc-login') {
    const id = el.dataset.id;
    const pw = document.getElementById('accPw').value;
    if (el.disabled) return;
    el.disabled = true;
    try {
      const profile = ACC.accounts[id].profile;
      if (!await pwVerify(pw, profile.pw)) return showAccPw(id, 'Невірний пароль');
      if (!el.isConnected) return;
      if (pwIsLegacy(profile.pw)) {
        profile.pw = await pwHash(pw);
        persistAcc();
      }
      if (el.isConnected) enterAccount(id);
    } catch { showAccPw(id, passwordError); }
  }
  else if (a === 'acc-new') { accNewPhoto = null; showAccNew(); }
  else if (a === 'cloud-in') { e.preventDefault(); cloudSignIn(); }
  else if (a === 'cloud-out') {
    e.preventDefault();
    if (!confirm('Вийти з Google на цьому пристрої? Локальні профілі залишаться в браузері.')) return;
    if (await cloudSignOut()) location.reload();
    else alert('Вихід не завершено. Перевір синхронізацію та резервну копію.');
  }
  else if (a === 'sync-status') {
    if (localSaveFailed) return exportAcc();
    if (syncConflict) {
      const dialog = document.getElementById('conflictDialog');
      dialog.conflict = syncConflict;
      const date = ts => ts ? new Date(ts).toLocaleString('uk-UA') : 'час невідомий';
      document.getElementById('conflictDates').textContent = `На пристрої: ${date(JSON.parse(syncConflict.raw).updatedAt)}. У хмарі: ${date(syncConflict.remote.updatedAt)}.`;
      dialog.showModal();
      return;
    }
    if (!cloudOn()) {
      openAccEdit();
      document.querySelector('[data-t="accCloudBody"]').click();
    } else {
      if (_saveTimer) _saveNow();
      syncBadge('syncing');
      await cloudPushNow();
      if (_cloudDown) alert('Перевір інтернет і вхід у той самий Google-акаунт. Якщо це інший користувач, відкрий окремий профіль браузера.');
    }
  }
  else if (a === 'sync-choice') {
    const dialog = document.getElementById('conflictDialog');
    const conflict = dialog.conflict;
    dialog.close();
    dialog.conflict = null;
    if (_saveTimer) _saveNow();
    if (localSaveFailed) return;
    if (!conflict || conflict.user !== supaUser?.id || conflict.version !== syncConflict?.version ||
        conflict.raw !== localStorage.getItem(LS_KEY)) {
      await cloudPull();
      alert('Поки ти обирав, дані змінилися. Перевір стан синхронізації ще раз.');
      return;
    }
    const source = el.dataset.source;
    if (!confirm('Замінити іншу версію повністю? Спочатку буде завантажено її резервну копію.')) return;
    exportAcc(source === 'local' ? conflict.remote : JSON.parse(conflict.raw));
    await cloudPull({...conflict, source});
  }
  else if (a === 'acc-list') { document.getElementById('modalBackdrop').hidden = true; showAccPicker(false, !!ACC.current); }
  else if (a === 'acc-cancel' && ACC.current) {
    document.getElementById('accBackdrop').hidden = true;
    document.querySelector('.page').inert = false;
  }
  else if (a === 'acc-photo') document.getElementById('accPhotoFile').click();
  else if (a === 'acc-create') {
    const name = document.getElementById('accName').value.trim();
    const p1 = document.getElementById('accP1').value, p2 = document.getElementById('accP2').value;
    const err = document.getElementById('createError');
    if (!name) return err.textContent = "Введи ім'я";
    if (p1 !== p2) return err.textContent = 'Паролі не збігаються';
    if (p1 && !validPassword(p1)) return err.textContent = passwordHint;
    const bday = document.getElementById('accBday').value;
    if (bday > fmtD(today())) return err.textContent = 'Дата народження не може бути в майбутньому';
    el.disabled = true;
    let pw = '';
    try { if (p1) pw = await pwHash(p1); }
    catch { el.disabled = false; return err.textContent = passwordError; }
    if (!el.isConnected) return;
    const id = 'a' + Date.now();
    const data = freshData(accPackGet ? accPackGet() : 'empty');
    data.game = {name, started:fmtD(today())};
    const region = document.getElementById('accRegion').value;
    const city = document.getElementById('accCity').value.trim();
    ACC.accounts[id] = {profile:{name, bday, region, city, photo:accNewPhoto, pw}, data};
    enterAccount(id, true);
  }
  else if (a === 'acc-del') {
    e.stopPropagation();
    showAccDelete(el.dataset.id);
  }
  else if (a === 'acc-rename') {
    const cur = ACC.accounts[ACC.current];
    if (cur) {
      const nm = ((await uiPrompt("Ім'я гравця:", (cur.profile || {}).name || '', '✎ Перейменування')) || '').trim();
      if (nm) {
        cur.profile = cur.profile || {};
        cur.profile.name = nm;
        if (S.game) S.game.name = nm;
        persistAcc();
        save();
        render();
        openAccEdit();
      }
    }
  }
  else if (a === 'acc-locedit') {
    const cur = ACC.accounts[ACC.current];
    if (!cur) return;
    cur.profile = cur.profile || {};
    const obl = ['','Вінницька','Волинська','Дніпропетровська','Донецька','Житомирська','Закарпатська','Запорізька','Івано-Франківська','Київська','Кіровоградська','Луганська','Львівська','Миколаївська','Одеська','Полтавська','Рівненська','Сумська','Тернопільська','Харківська','Херсонська','Хмельницька','Черкаська','Чернівецька','Чернігівська','АР Крим','м. Київ'];
    const lst = obl.map((o,i) => (i ? i + '. ' : '0. — не вказувати — ') + o).join('\n');
    const rN = parseInt((await uiPrompt('Обери номер області:\n' + lst, String(Math.max(0, obl.indexOf(cur.profile.region || ''))), '📍 Область')) || '', 10);
    if (!isNaN(rN) && rN >= 0 && rN < obl.length) {
      cur.profile.region = obl[rN] || '';
      const cts = CITIES_UA[cur.profile.region] || [];
      let ct = '';
      if (cts.length) {
        const clst = cts.map((o, i) => (i + 1) + '. ' + o).join('\n');
        const curI = Math.max(0, cts.indexOf(cur.profile.city || '') + 1);
        const cN = parseInt((await uiPrompt('Обери номер міста (0 — не вказувати):\n0. — не вказувати —\n' + clst, String(curI), '📍 Місто')) || '', 10);
        if (!isNaN(cN) && cN >= 0 && cN <= cts.length) ct = cN ? cts[cN - 1] : (cur.profile.city || '');
        else ct = cur.profile.city || '';
      } else {
        ct = ((await uiPrompt('Місто/селище:', cur.profile.city || '', '📍 Місто')) || '').trim();
      }
      cur.profile.city = ct;
      persistAcc();
      openAccEdit();
    }
  }
  else if (a === 'acc-bgpick') {
    const acc = ACC.accounts[ACC.current];
    if (!acc) return;
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        if (ACC.accounts[ACC.current] !== acc || !el.isConnected || document.getElementById('modalBackdrop').hidden) return;
        const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
        cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const bg = cv.toDataURL('image/jpeg', 0.8);
        if (!bg.startsWith('data:image/jpeg')) throw new Error('Invalid photo');
        const profile = {...acc.profile, bg, bgW:cv.width, bgH:cv.height, bgX:50, bgY:50};
        const accounts = {...ACC.accounts, [ACC.current]:{...acc, profile}};
        if (!persistAcc({...ACC, accounts})) return uiAlert('Не вдалося зберегти фон. Перевір вільне місце та інші вкладки трекера.');
      } catch {
        return uiAlert('Не вдалося прочитати фото. Спробуй інший файл у форматі JPEG, PNG або WebP.');
      } finally {
        URL.revokeObjectURL(url);
      }
      applyHeroBg();
      openAccEdit();
      document.querySelector('[data-t="accBgBody"]')?.click();
    };
    inp.click();
  }
  else if (a === 'acc-bgpreset') {
    const acc = ACC.accounts[ACC.current];
    if (!acc) return;
    const n = +el.dataset.n;
    const dims = [1080, 1620];
    const profile = {...acc.profile, bg:'bg-presets/bg' + n + '.jpg', bgW:dims[0], bgH:dims[1], bgX:50, bgY:50, bgOp: acc.profile.bgOp == null ? 45 : acc.profile.bgOp};
    const accounts = {...ACC.accounts, [ACC.current]:{...acc, profile}};
    if (!persistAcc({...ACC, accounts})) return uiAlert('Не вдалося зберегти фон.');
    applyHeroBg();
    openAccEdit();
    document.querySelector('[data-t="accBgBody"]')?.click();
  }
  else if (a === 'acc-bgdel') {
    const acc = ACC.accounts[ACC.current];
    if (acc && acc.profile) {
      const profile = {...acc.profile};
      for (const key of ['bg','bgW','bgH','bgX','bgY','bgOp']) delete profile[key];
      const accounts = {...ACC.accounts, [ACC.current]:{...acc, profile}};
      if (!persistAcc({...ACC, accounts})) return uiAlert('Не вдалося зберегти зміни. Попередній фон залишився.');
      applyHeroBg();
      openAccEdit();
      document.querySelector('[data-t="accBgBody"]')?.click();
    }
  }
  else if (a === 'acc-delme') {
    const id = ACC.current;
    if (!id) return;
    document.getElementById('modalBackdrop').hidden = true;
    showAccPicker(false, true);
    showAccDelete(id);
  }
  else if (a === 'acc-del-ok') {
    const id = el.dataset.id, p = ACC.accounts[id]?.profile || {};
    const doDel = () => {
      if (_saveTimer) _saveNow();
      if (localSaveFailed) return;
      delete ACC.accounts[id];
      if (ACC.current === id) ACC.current = null;
      if (!persistAcc()) return;
      if (cloudOn()) cloudPushNow();
      if (!ACC.current) clearActiveProfile();
      showAccPicker(!Object.keys(ACC.accounts).length, !!ACC.current);
    };
    if (p.pw) {
      pwVerify(document.getElementById('accDelPw').value, p.pw).then(ok => {
        if (ok) doDel(); else document.getElementById('accDelErr').hidden = false;
      });
    } else doDel();
  }
  else if (a === 'rank-chart') openRankChart();
  else if (a === 'timeline') openTimeline();
  else if (a === 'rank-how') { if (typeof openRankHow === 'function') openRankHow(+el.dataset.r); }
  else if (a === 'acc-switch') openAccEdit();
  else if (a === 'app-update') {
    if (_saveTimer) _saveNow();
    if (localSaveFailed) return;
    try {
      await (await navigator.serviceWorker.getRegistration())?.update();
      location.reload();
    } catch { uiAlert('Не вдалося перевірити оновлення. Перевір інтернет.'); }
  }
  else if (a === 'acc-exit-site') { if (_saveTimer) _saveNow(); if (!localSaveFailed) location.href = 'index.html'; }
  else if (a === 'snow-toggle') {
    const on = localStorage.getItem('tdSnowOn') === '1';
    if (on) {
      localStorage.removeItem('tdSnowOn');
      const cvv = document.getElementById('snowCv');
      if (cvv) cvv.remove();
      openAccEdit();
      return;
    }
    localStorage.setItem('tdSnowOn', '1');
    save();
    location.reload();   // сніг ініціалізується на старті — потрібне перезавантаження
  }
  else if (a === 'qnotif-toggle') {
    const qn = (S.game.qNotif = S.game.qNotif || { time: '09:00' });
    qn.on = !qn.on;
    if (qn.on && typeof Notification !== 'undefined' && Notification.permission === 'default')
      Notification.requestPermission();
    save();
    openAccEdit();
  }
  else if (a === 'acc-share') accSharePng()
  else if (a === 'bonus-code') {
    const code = (await uiPrompt('Бонус-код:', '', '🎁 Активація бонуса')) || '';
    if (!code.trim()) return;
    const r = typeof redeemBonusCode === 'function' ? redeemBonusCode(code) : null;
    if (!r) return;
    if (!r.ok) { uiAlert(r.err); return; }
    save();
    if (typeof fanfare === 'function') fanfare();
    if (typeof confetti === 'function') confetti(30);
    if (typeof showPbonusAward === 'function') showPbonusAward(r.b);
    else if (typeof gToast === 'function') gToast(r.b.i, `Відзнака №${r.b.num}: ${r.b.n}`, `+${r.b.p}% до % місяця — назавжди`);
  }
  else if (a === 'acc-coll') {
    const body = document.getElementById(el.dataset.t);
    if (!body) return;
    body.hidden = !body.hidden;
    el.setAttribute('aria-expanded', String(!body.hidden));
    const ico = el.querySelector('.acc-coll-ico');
    if (ico) ico.textContent = body.hidden ? '▸' : '▾';
    if (!body.hidden) {
      if (body.id === 'accBgBody') initBgCrop();
      el.parentElement.scrollIntoView({block:'nearest'});
    }
  }
  else if (a === 'tour-again') {
    document.getElementById('modalBackdrop').hidden = true;
    setTimeout(() => openTour(0), 150);   // tourDone НЕ чіпаємо — інакше maybeTour перезапускає тур після фінішу
  }
  else if (a === 'acc-photo-set') document.getElementById('accEditPhotoFile')?.click();
  else if (a === 'acc-theme') {
    const g = G();
    g.theme = el.dataset.v;
    applyTheme(); save();
    const tb = document.getElementById('themeBtn');
    if (tb) { const tm = THEME_META[g.theme]; tb.innerHTML = `<span class="mr-ic">${tm[0]}</span><span class="mr-t">Тема: ${tm[1]}</span>`; tb.title = `Тема: ${tm[1]}`; }
    document.querySelectorAll('[data-action=acc-theme]').forEach(b =>
      b.classList.toggle('acc-theme-on', b.dataset.v === g.theme));
  }
  else if (a === 'acc-rate-open') {
    location.href = 'mailto:' + FB_MAIL + '?subject=' + encodeURIComponent('Відгук — Трекер дня') +
      '&body=' + encodeURIComponent('Оцінка (1-5):\n\nЩо сподобалось:\n\nЩо покращити:\n');
  }
  else if (a === 'acc-rate') {
    const v = +el.dataset.v || 5;
    location.href = 'mailto:' + FB_MAIL + '?subject=' + encodeURIComponent('Відгук: ' + v + '/5 — Трекер дня') +
      '&body=' + encodeURIComponent('Оцінка: ' + v + '/5\n\nЩо сподобалось:\n\nЩо покращити:\n');
  }
  else if (a === 'install-app') {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) {
      const m = document.getElementById('modal');
      m.classList.remove('wide', 'accwide');
      m.innerHTML = '<h3>🖥 Трекер на екрані «Додому»</h3>' +
        '<div style="line-height:1.7;font-size:14px">' +
        '<p>Apple не дозволяє сайтам ставити іконки автоматично, але це займає 20 секунд вручну:</p>' +
        '<ol style="padding-left:20px;margin:10px 0">' +
        '<li>Відкрий сайт у <b>Safari</b> (саме в ньому — в Chrome на iPhone цього немає)</li>' +
        '<li>Натисни кнопку <b>Поділитись</b> — квадратик зі стрілкою вгору внизу екрана</li>' +
        '<li>Прокруть вниз і обери <b>«На екран “Додому”»</b> / <b>Add to Home Screen</b></li>' +
        '<li>Натисни <b>«Додати»</b> — іконка з’явиться поруч з іншими застосунками</li>' +
        '</ol>' +
        '<p class="muted" style="font-size:12px">Відкриватиметься на весь екран без браузера, а оновлення приходитимуть автоматично — нічого перевстановлювати не треба.</p></div>' +
        '<div class="modal-actions"><button class="btn lime" data-action="close-modal">Зрозуміло</button></div>';
      document.getElementById('modalBackdrop').hidden = false;
      return;
    }
    if (deferredInstall) {
      deferredInstall.prompt();
      deferredInstall.userChoice.then(c => {
        if (c.outcome === 'accepted' && typeof gToast === 'function') gToast('🖥', 'Встановлено!', 'ярлик вже на робочому столі');
        deferredInstall = null;
      });
    } else {
      // рідне встановлення недоступне: апка ВЖЕ встановлена або браузер не дав подію.
      // замість битого .url-файла показуємо зрозумілі варіанти
      const m = document.getElementById('modal');
      m.classList.remove('wide', 'accwide');
      const andr = /Android/i.test(navigator.userAgent);
      m.innerHTML = '<h3>🖥 Трекер на головному екрані</h3>' +
        '<div style="line-height:1.7;font-size:14px">' +
        (andr
          ? '<p>Додай іконку на головний екран — 15 секунд:</p>' +
            '<ol style="padding-left:20px;margin:10px 0">' +
            '<li>Натисни <b>⋮</b> (три крапки) у браузері Chrome</li>' +
            '<li>Обери <b>«Додати на головний екран»</b> або <b>«Встановити застосунок»</b></li>' +
            '<li>Підтверди — іконка «Трекер дня» з\'явиться поруч з іншими застосунками</li>' +
            '</ol>' +
            '<p class="muted" style="font-size:12px">Відкриватиметься на весь екран без браузера, працюватиме офлайн і оновлюватиметься автоматично. Якщо апка вже встановлена — шукай іконку на головному екрані або в списку всіх застосунків.</p>'
          : '<p>Схоже, застосунок <b>вже встановлений</b> на цьому пристрої — перевір:</p>' +
            '<ol style="padding-left:20px;margin:10px 0">' +
            '<li>Подивись у <b>правий край адресного рядка</b> — кнопка «Відкрити в додатку» запускає апку у власному вікні</li>' +
            '<li>Ярлик «Трекер дня» шукай у <b>меню Пуск</b> або на робочому столі</li>' +
            '</ol>' +
            '<p>Якщо його там нема — встанови через браузер:</p>' +
            '<ol style="padding-left:20px;margin:10px 0">' +
            '<li><b>Chrome:</b> іконка монітора в адресному рядку або меню ⋮ → «Установити сторінку як застосунок…»</li>' +
            '<li><b>Edge:</b> меню ⋯ → «Програми» → «Інсталювати цей сайт як програму»</li>' +
            '</ol>' +
            '<p class="muted" style="font-size:12px">Застосунок відкривається без браузерного рядка, оновлюється автоматично і працює офлайн.</p>') +
        '</div>' +
        '<div class="modal-actions"><button class="btn lime" data-action="close-modal">Зрозуміло</button></div>';
      document.getElementById('modalBackdrop').hidden = false;
    }
  }
  else if (a === 'acc-pw-save') {
    const p = ACC.accounts[ACC.current]?.profile || {};
    const err = document.getElementById('accEditErr');
    const bad = t => { if (err) { err.textContent = t; err.hidden = false; } };
    const cur = document.getElementById('accCurPw')?.value || '';
    const nw = document.getElementById('accNewPw').value;
    if (!validPassword(nw)) return bad(passwordHint);
    if (nw !== document.getElementById('accRepeatPw').value) return bad('Паролі не збігаються');
    el.disabled = true;
    try {
      if (p.pw && !await pwVerify(cur, p.pw)) return bad('Невірний поточний пароль');
      const hash = await pwHash(nw);
      if (!el.isConnected || document.getElementById('modalBackdrop').hidden) return;
      const previous = p.pw;
      p.pw = hash;
      if (!persistAcc()) { p.pw = previous; return; }
      document.getElementById('modalBackdrop').hidden = true;
      if (typeof gToast === 'function') gToast('🔒', 'Пароль збережено', p.name || '');
    } catch { bad(passwordError); }
    finally { el.disabled = false; }
  }
  else if (a === 'acc-pw-del') {
    const p = ACC.accounts[ACC.current]?.profile || {};
    const err = document.getElementById('accEditErr');
    const cur = document.getElementById('accCurPw')?.value || '';
    el.disabled = true;
    try {
      const previous = p.pw;
      const valid = await pwVerify(cur, previous);
      if (!el.isConnected || document.getElementById('modalBackdrop').hidden || p.pw !== previous) return;
      if (!valid) { err.textContent = 'Невірний поточний пароль'; err.hidden = false; return; }
      p.pw = '';
      if (!persistAcc()) { p.pw = previous; return; }
      document.getElementById('modalBackdrop').hidden = true;
      if (typeof gToast === 'function') gToast('🔓', 'Пароль видалено', 'акаунт відкриватиметься без запиту');
    } catch { err.textContent = passwordError; err.hidden = false; }
    finally { el.disabled = false; }
  }
  else if (a === 'new-game') {
    if (!(await uiConfirm('НОВА ГРА: скинути ВЕСЬ прогрес — дні, %, звання, досягнення, серії?\n\nДалі обереш, чи видаляти також завдання.',
      { danger: true, ok: 'Скинути прогрес', title: '↻ Нова гра' }))) return;
    if (!(await uiConfirm('Точно? Це незворотно — історія днів буде очищена.',
      { danger: true, ok: 'Так, почати з нуля', title: '↻ Останнє попередження' }))) return;
    const rmTasks = await uiConfirm('Видалити також усі ЗАВДАННЯ, справи, мрії й блокнот?\n\nЦитати, фото й налаштування лишаться в будь-якому разі.',
      { danger: true, ok: 'Видалити все', cancel: 'Лишити списки', title: '↻ Нова гра' });
    const keep = {};
    const g = S.game || {};
    ['name', 'avatar', 'photo', 'theme', 'customCats', 'delCats', 'q'].forEach(k => {
      if (g[k] !== undefined) keep[k] = g[k];           // onboard НЕ зберігаємо — «Випускник» має зароблятися наново
    });
    S.log = {}; S.game = keep; S.game.started = fmtD(today()); S.appTime = 0;
    if (rmTasks) { S.tasks = []; S.temp = []; S.notes = []; S.dreams = []; }
    document.getElementById('modalBackdrop').hidden = true;
    save(); render();
    if (typeof gToast === 'function') gToast('↻', 'Нова гра', rmTasks ? 'скинуто все — чистий аркуш' : 'прогрес скинуто — списки на місці');
  }
  else if (a === 'ach-all') { S.ui.achAll = !S.ui.achAll; render(); }
  else if (a === 'ach-cat') {
    S.ui.achOpen = S.ui.achOpen === el.dataset.k ? null : el.dataset.k;
    // позначка «нове» зникає лише коли відкрити саму нагороду (ach-info),
    // інакше людина губить, яка саме з нагород нова
    render();
  }
  else if (a === 'ach-info' && typeof openAchChart === 'function') {
    openAchChart(el.dataset.id);
    const g_ = typeof G === 'function' ? G() : null;
    if (g_ && g_.achNew && g_.achNew[el.dataset.id]) { delete g_.achNew[el.dataset.id]; save(); }
  }
  else if (a === 'ach-flip') el.closest('.g-achp')?.classList.toggle('flip');
  else if (a === 'supp-copy') {
    const txt = MONO_CARD.replace(/\s/g, '');
    const done = () => { if (typeof gToast === 'function') gToast('💳', 'Скопійовано', 'номер картки у буфері'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done);
    else done();
  }
  else if (a === 'add') openModal(null);
  else if (a === 'add-menu') showAddMenu();
  else if (a === 'add-temp') { S.ui.tab = 'misc'; S.ui.miscSec = 'temp'; render(); setTimeout(() => document.getElementById('tText')?.focus(), 30); }
  else if (a === 'add-note') { S.ui.tab = 'misc'; S.ui.miscSec = 'notes'; render(); setTimeout(() => document.querySelector('[data-action="note-add"]')?.click(), 30); }
  else if (a === 'add-dream') { S.ui.tab = 'misc'; S.ui.miscSec = 'dreams'; render(); setTimeout(() => document.getElementById('dTitle')?.focus(), 30); }
  else if (a === 'edit') openModal(el.dataset.id);
  else if (a === 'del') {
    const t = S.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    pendingDel = t.id;
    const mm = document.getElementById('modal');
    mm.classList.remove('wide', 'accwide');
    mm.innerHTML = `<h3 style="font-size:15px">Видалити «${esc(t.name)}»?</h3>
      <div class="muted" style="margin-bottom:12px;font-size:12px">«Статистику зберегти» — завдання лишається сірим у минулих днях і в статистиці, але більше не планується.<br>«Видалити все» — стирається повністю разом з історією.</div>
      <div class="modal-actions" style="justify-content:space-between">
        <button class="btn ghost" data-action="close-modal">Скасувати</button>
        <span style="display:flex;gap:8px">
          <button class="btn" data-action="del-keep">Статистику зберегти</button>
          <button class="btn danger" data-action="del-all">Видалити все</button>
        </span>
      </div>`;
    document.getElementById('modalBackdrop').hidden = false;
  }
  else if (a === 'del-keep' || a === 'del-all') {
    const id = pendingDel; pendingDel = null;
    document.getElementById('modalBackdrop').hidden = true;
    const t = S.tasks.find(x => x.id === id);
    if (t && a === 'del-keep') t.until = fmtD(today());      // архів: видно в минулому, не планується
    else S.tasks = S.tasks.filter(x => x.id !== id);        // повне видалення
    save(); render(); openTasksMgr();
  }
  else if (a === 'task-restore') {
    const t = S.tasks.find(x => x.id === el.dataset.id);
    if (t) { delete t.until; save(); render(); }
    openTasksMgr();
  }
  else if (a === 'save-task') saveTask(el.dataset.id || null);
  else if (a === 'close-modal') document.getElementById('modalBackdrop').hidden = true;
  else if (a === 'export') exportData();
  else if (a === 'acc-export') exportAcc();
  else if (a === 'acc-import') document.getElementById('accImportFile').click();
  else if (a === 'win-min') { try { window.pywebview.api.win_min(); } catch {} }
  else if (a === 'win-full') { try { window.pywebview.api.win_full(); } catch {} }
  else if (a === 'win-close') { try { window.pywebview.api.win_close(); } catch {} }
  else if (a === 'widget') { try { window.pywebview.api.open_widget(); } catch {} }
  else if (a === 'panel-open') { try { window.pywebview.api.open_panel(S.ui.tab); } catch {} }
  else if (a === 'timer-open') {
    if (hasPy()) { try { window.pywebview.api.open_timer(); } catch {} }
    else if (S.timer) {
      const t = S.timer;
      const lf = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : (t.left || 0);
      const mmss = `${String(Math.floor(lf / 60)).padStart(2, '0')}:${String(Math.floor(lf % 60)).padStart(2, '0')}`;
      const kind = t.mode === 'focus' ? `🍅 фокус, цикл ${t.cycle || 1}` : t.mode === 'break' ? '☕ перерва' : '⏱ таймер';
      const m = document.getElementById('modal');
      m.classList.remove('wide', 'accwide');
      m.innerHTML = `<h3>${kind}</h3>
        <div style="text-align:center;padding:8px 0 4px">
          <div style="font-size:15px;font-weight:600;margin-bottom:4px">${esc(t.label || 'Таймер')}</div>
          <div id="timerDisplay" style="font-size:44px;font-weight:800;letter-spacing:2px;font-variant-numeric:tabular-nums">${mmss}</div>
          <div class="muted" style="margin-top:2px">${t.running ? 'йде зараз' : 'на паузі'}</div>
        </div>
        <div class="modal-actions" style="justify-content:center;gap:10px">
          <button class="btn ghost" data-action="timer-pause">${t.running ? '⏸ Пауза' : '▶ Продовжити'}</button>
          <button class="btn danger" data-action="timer-stop">✕ Зупинити</button>
        </div>
        <div class="modal-actions"><button class="btn" data-action="close-modal">Закрити</button></div>`;
      document.getElementById('modalBackdrop').hidden = false;
    } else if (typeof gToast === 'function') gToast('⏱', 'Таймер не запущений', 'натисни ⏱ біля завдання, щоб увімкнути');
  }
  else if (a === 'timer-pause') {
    const t = S.timer;
    if (t) {
      if (t.running) { t.left = Math.max(0, (t.end - Date.now()) / 1000); t.running = false; }
      else { t.end = Date.now() + (t.left || 0) * 1000; t.running = true; }
      save();
    }
    document.getElementById('modalBackdrop').hidden = true;
    render();
  }
  else if (a === 'timer-stop') {
    if (S.timer) {
      // помодоро-фокус зупинений достроково — залікуємо витрачені хвилини (логіка в pomoTick через snap)
      const t = S.timer;
      if (t.mode === 'focus') {
        const remain = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : (t.left || 0);
        const elapsed = ((t.total || 0) - remain) / 60;
        if (elapsed >= 1) creditFocus(elapsed, focusDs(t));
      }
      S.timer = null; lastTimerSnap = null;
      save(); render();
    }
    document.getElementById('modalBackdrop').hidden = true;
  }
  else if (a === 'timer-start') {
    const t = S.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (S.timer && !await uiConfirm('Замінити поточний таймер?', {ok:'Замінити'})) return;
    if (await uiConfirm(`🍅 Помодоро «${t.name}»?\n\n25 хв фокус → 5 хв перерва, циклами — або звичайний таймер на свої хвилини`,
      { ok: '🍅 Помодоро', cancel: '⏱ Свій таймер', title: 'Таймер задачі' })) {
      S.timer = { label: t.name, taskId: t.id, mode: 'focus', cycle: 1,
                  total: FOCUS_MIN * 60, left: FOCUS_MIN * 60,
                  end: Date.now() + FOCUS_MIN * 60000, running: true };
      save(); render();
      try { window.pywebview.api.open_timer(); } catch {}
      return;
    }
    const mins = +(await uiPrompt(`Таймер «${t?.name || 'задача'}» — хвилин:`, String(t?.est || 25), '⏱ Свій таймер') || 0);
    if (Number.isFinite(mins) && mins > 0) {
      S.timer = { label: t.name, taskId: t.id, total: mins * 60, left: mins * 60, end: Date.now() + mins * 60000, running: true };
      save(); render();
      try { window.pywebview.api.open_timer(); } catch {}
    }
  }
  else if (a === 'pomo-start') {
    e.stopPropagation();
    if (S.timer && S.timer.mode) {                       // помодоро вже йде → вимкнути
      const snap = { ...S.timer };
      if (snap.mode === 'focus') {
        const remain = snap.running ? Math.max(0, (snap.end - Date.now()) / 1000) : (snap.left || 0);
        const elapsed = (snap.total - remain) / 60;
        if (elapsed >= 1) creditFocus(elapsed, focusDs(snap));
      }
      S.timer = null; lastTimerSnap = null; save(); render();
      if (typeof gToast === 'function') gToast('🍅', 'Помодоро зупинено', 'напрацьовані хвилини зараховано');
    } else {
      if (S.timer && !(await uiConfirm('Замінити поточний таймер помодоро-сесією?', { ok: 'Замінити' }))) return;
      S.timer = { label: 'Фокус-сесія', mode: 'focus', cycle: 1,
                  total: FOCUS_MIN * 60, left: FOCUS_MIN * 60,
                  end: Date.now() + FOCUS_MIN * 60000, running: true };
      save(); render();
      if (typeof gToast === 'function') gToast('🍅', 'Помодоро стартував', '25 хв фокус → 5 хв перерва');
      try { window.pywebview.api.open_timer(); } catch {}
    }
  }
  else if (a === 'flower-play') { try { flowerPlay(el); } catch (err) { uiAlert('Анімація: ' + (err && err.message)); } }
  else if (a === 'week-review') openWeekReview(addDays(mondayOf(today()), -7));
  else if (a === 'wr-plan') {
    const nm = mondayOf(today());
    const tg = new Date().getDay() === 0 ? addDays(nm, 7) : nm;   // у неділю — завтрашній понеділок
    S.ui.dayOffset = Math.round((tg - today()) / 86400000);
    S.ui.tab = 'today';
    document.getElementById('modalBackdrop').hidden = true;
    render();
  }
  else if (a === 'notesw') { try { window.pywebview.api.open_notes(); } catch {} }
  else if (a === 'temp-add') {
    const tt = document.getElementById('tTime'), tx = document.getElementById('tText');
    const td = document.getElementById('tDate');
    const text = tx.value.trim();
    if (!text) { tx.focus(); return; }
    S.temp.push({ id: uid(), text, time: tt.value, midnight:tt.value === '00:00', done: false, fired: false, date: (td && td.value) || fmtD(today()) });
    maybeAskNotif(tt.value);
    tx.value = ''; save(); render();
  }
  else if (a === 'qt-add') {
    const tx = document.getElementById('qtText'), tm = document.getElementById('qtTime');
    const text = (tx?.value || '').trim();
    if (!text) { tx?.focus(); return; }
    const time = tm?.value || '';
    const ds2 = fmtD(addDays(today(), S.ui.dayOffset || 0));
    S.temp.push({ id: uid(), text, time, midnight:time === '00:00', done: false, fired: false, date: ds2 });
    maybeAskNotif(time);
    save(); render();
  }
  else if (a === 'qa-open') { document.getElementById('addMenu').close(); openQuickAdd(el.dataset.k); }
  else if (a === 'wr-open') openWeekReview(mondayOf(today()));
  else if (a === 'tour-start') { if (S.ui.tab !== 'today') { S.ui.tab = 'today'; render(); } openTour(0); }
  else if (a === 'tour-next') {
    if (_tourStep >= TOUR.length - 1) { tourEnd(); document.getElementById('modalBackdrop').hidden = true;
      G().onboard = 1; save(); render();                          // досягнення «Випускник» — тур пройдено
    }
    else openTour(_tourStep + 1);
  }
  else if (a === 'tour-prev') openTour(_tourStep - 1);
  else if (a === 'tour-skip') { tourEnd(); document.getElementById('modalBackdrop').hidden = true; }
  else if (a === 'temp-done') {
    const t = S.temp.find(x => x.id === el.dataset.id);
    if (t) {
      t.done = !t.done;
      if (t.done) { t.fired = true; t.ts = Date.now(); t.doneDate = fmtD(today()); t.fail = false; delete t.failDate; }
      else { delete t.doneDate; t.fired = false; t.ts = null; }
      save(); render();
    }
  }
  else if (a === 'temp-fail') {
    const t = S.temp.find(x => x.id === el.dataset.id);
    if (t) {
      t.fail = !t.fail;
      if (t.fail) { t.failDate = fmtD(today()); t.done = false; delete t.doneDate; }
      else delete t.failDate;
      save(); render();
    }
  }
  else if (a === 'temp-del') { S.temp = S.temp.filter(x => x.id !== el.dataset.id); save(); render(); }
  else if (a === 'temp-clear') { S.temp = S.temp.filter(x => !x.done); save(); render(); }
  else if (a === 'dream-add') {
    const title = document.getElementById('dTitle').value.trim();
    if (!title) { document.getElementById('dTitle').focus(); return; }
    const price = +document.getElementById('dPrice').value || null;
    S.dreams.push({ id: uid(), title, kind: document.getElementById('dKind').value,
                    price, saved: price ? 0 : null, done: false, ts: Date.now(),
                    deadline: document.getElementById('dDeadline').value || null,
                    diff: Math.max(1, Math.min(10, +document.getElementById('dDiff').value || 5)),
                    taskId: document.getElementById('dTask').value || null });
    save(); render();
  }
  else if (a === 'dream-done') {
    const d = S.dreams.find(x => x.id === el.dataset.id);
    if (d) { d.done = !d.done; save(); render(); }
  }
  else if (a === 'dream-del') {
    if (await uiConfirm('Видалити мрію?', { danger: true, ok: 'Видалити', title: '🌟 Мрія' })) { S.dreams = S.dreams.filter(x => x.id !== el.dataset.id); save(); render(); }
  }
  else if (a === 'dream-edit') { openDreamModal(el.dataset.id); }
  else if (a === 'dream-save') {
    const d = S.dreams.find(x => x.id === el.dataset.id);
    const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
    if (d) {
      const title = m.querySelector('#dETitle').value.trim();
      if (title) d.title = title;
      d.kind = m.querySelector('#dEKind').value;
      d.price = +m.querySelector('#dEPrice').value || null;
      d.saved = d.price ? Math.max(0, +m.querySelector('#dESaved').value || 0) : null;
      d.deadline = m.querySelector('#dEDeadline').value || null;
      d.diff = Math.max(1, Math.min(10, +m.querySelector('#dEDiff').value || 5));
      d.taskId = m.querySelector('#dETask').value || null;
      save();
    }
    document.getElementById('modalBackdrop').hidden = true; render();
  }
  else if (a === 'dream-photo') {
    pendingPhotoId = el.dataset.id;
    document.getElementById('dPhotoFile')?.click();
  }
  else if (a === 'dream-photo-del') {
    if (await uiConfirm('Прибрати фото з картки?', { ok: 'Прибрати', title: '📷 Фото' })) {
      const d = S.dreams.find(x => x.id === el.dataset.id);
      if (d) {
        if (d.photo?.startsWith('attachments/') && hasPy()) {
          try { window.pywebview.api.del_attach(d.photo.split('/').pop()); } catch {}
        }
        d.photo = null; save(); render();
      }
    }
  }
  else if (a === 'note-add') {
    const n = { id: uid(), title: '', text: '', ts: Date.now() };
    S.notes.push(n); S.ui.noteId = n.id; save(); render();
    setTimeout(() => document.getElementById('noteTitle')?.focus(), 30);
  }
  else if (a === 'note-save') {
    save();
    const s = document.getElementById('noteSaved');
    if (s) { s.hidden = false; s.textContent = 'Збережено о ' + new Date().toLocaleTimeString('uk-UA'); }
  }
  else if (a === 'attach-btn') { document.getElementById('attachFile')?.click(); }
  else if (a === 'attach-open') { openAttach(el.dataset.id); }
  else if (a === 'attach-dl' || a === 'pv-dl') { openAttach(el.dataset.id, true); }
  else if (a === 'pv-close') { document.getElementById('pvBackdrop').hidden = true; }
  else if (a === 'attach-del') {
    if (await uiConfirm('Видалити прикріплений файл?', { danger: true, ok: 'Видалити', title: '📎 Вкладення' })) {
      const n = S.notes.find(x => x.id === S.ui.noteId);
      const a = n?.attachments?.find(x => x.id === el.dataset.id);
      if (a) {
        if (a.file && hasPy()) { try { window.pywebview.api.del_attach(a.file); } catch {} }
        n.attachments = n.attachments.filter(x => x.id !== el.dataset.id);
        save(); render();
      }
    }
  }
  else if (a === 'note-sel') { S.ui.noteId = el.dataset.id; render(); }
  else if (a === 'note-pin') {
    const n = S.notes.find(x => x.id === el.dataset.id);
    if (n) { n.pinned = !n.pinned; save(); render(); }
  }
  else if (a === 'note-export') {
    const n = S.notes.find(x => x.id === (el.dataset.id || S.ui.noteId));
    if (!n) return;
    const blob = new Blob([`${n.title || 'Без назви'}\n\n${n.text || ''}`], { type: 'text/plain;charset=utf-8' });
    const l = document.createElement('a');
    l.href = URL.createObjectURL(blob);
    l.download = ((n.title || 'нотатка').replace(/[\\/:*?"<>|]/g, '_').trim().slice(0, 60) || 'нотатка') + '.txt';
    l.click();
    URL.revokeObjectURL(l.href);
    if (typeof gToast === 'function') gToast('⬇', 'Нотатку збережено у файл', l.download);
  }
  else if (a === 'note-check') {
    const n = S.notes.find(x => x.id === S.ui.noteId);
    if (!n) return;
    const i = +el.dataset.line, lines = (n.text || '').split('\n');
    if (i < 0 || i >= lines.length) return;
    lines[i] = lines[i].replace(/\[( |x|X)\]/, m => m === '[ ]' ? '[x]' : '[ ]');
    n.text = lines.join('\n');
    n.ts = Date.now();
    save(); render();
  }
  else if (a === 'qa-save') quickAddSave();
  else if (a === 'note-del') {
    if (await uiConfirm('Видалити нотатку?', { danger: true, ok: 'Видалити', title: '🗒 Блокнот' })) {
      S.notes = S.notes.filter(x => x.id !== el.dataset.id);
      if (S.ui.noteId === el.dataset.id) S.ui.noteId = null;
      save(); render();
    }
  }
  else if (a === 'alarm-done') {
    const t = S.temp.find(x => x.id === el.dataset.id);
    if (t) { t.done = true; t.fail = false; delete t.failDate; t.doneDate = fmtD(today()); t.ts = Date.now(); save(); }
    document.getElementById('alarmBackdrop').hidden = true; render();
  }
  else if (a === 'alarm-snooze') {
    const t = S.temp.find(x => x.id === el.dataset.id);
    if (t) {
      const n = new Date(Date.now() + 10 * 60000);
      t.time = pad(n.getHours()) + ':' + pad(n.getMinutes());
      t.date = fmtD(n);
      t.midnight = t.time === '00:00';
      t.fired = false; save();
    }
    document.getElementById('alarmBackdrop').hidden = true; render();
  }
});

document.addEventListener('change', async e => {
  const el = e.target.closest('[data-action="metric"]');
  if (el) { setMetric(el.dataset.date, el.dataset.id, el.value); render(); }
  const ds = e.target.closest('[data-action="dream-saved"]');
  if (ds) {
    const d = S.dreams.find(x => x.id === ds.dataset.id);
    if (d) { d.saved = Math.max(0, +e.target.value || 0); save(); render(); }
  }
  if ((e.target.id === 'fW' || e.target.id === 'fPrio') && document.getElementById('fMaxA')) {
    const w = +document.getElementById('fW').value, pr = +document.getElementById('fPrio').value;
    const mx = w * 10 + pr * 10;
    document.getElementById('fMaxA').textContent = mx + '%';
    document.getElementById('fMaxB').textContent = (mx + 1) + '%';
  }
  if (e.target.id === 'dayPicker' && e.target.value) {
    S.ui.dayOffset = Math.max(-backLimit(), calendarOffset(e.target.value));
    render();
  }
  if (e.target.id === 'dPhotoFile' && e.target.files[0]) {
    const f = e.target.files[0];
    const d = S.dreams.find(x => x.id === pendingPhotoId);
    pendingPhotoId = null;
    if (!d) return;
    let dataUrl;
    try { dataUrl = await imgCompressFile(f, 1280, 0.82); }
    catch { e.target.value = ''; return; }
    const b64 = dataUrl.split(',')[1];
    let att = null;
    if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
    d.photo = att ? 'attachments/' + att.file : dataUrl;
    save(); render();
    e.target.value = '';
  }
  if (e.target.id === 'attachFile' && e.target.files.length) {
    const n = S.notes.find(x => x.id === S.ui.noteId);
    if (!n) return;
    for (const f of e.target.files) {
      let dataUrl;
      if ((f.type || '').startsWith('image/')) {
        try { dataUrl = await imgCompressFile(f, 1600, 0.82); } catch { continue; }
      } else {
        dataUrl = await new Promise(res => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.readAsDataURL(f);
        });
      }
      const b64 = dataUrl.split(',')[1];
      let att = null;
      if (hasPy()) {
        try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {}
      }
      if (!att) att = { id: uid(), name: f.name, size: f.size, dataUrl };
      att.mime = f.type;
      (n.attachments = n.attachments || []).push(att);
    }
    n.ts = Date.now();
    save(); render();
    e.target.value = '';
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'noteQ') {
    S.ui.noteQ = e.target.value;
    const l = document.getElementById('noteList');
    if (l) l.innerHTML = noteItemsHtml(S.notes.find(x => x.id === S.ui.noteId));
    const c = document.getElementById('noteQCount');
    if (c) c.textContent = S.ui.noteQ.trim() ? `знайдено ${notesFiltered().length}` : '';
    return;
  }
  if (e.target.id === 'noteText' || e.target.id === 'noteTitle') {
    const n = S.notes.find(x => x.id === S.ui.noteId);
    if (!n) return;
    if (e.target.id === 'noteText') {
      n.text = e.target.value;
      const nc = document.getElementById('noteChecks');
      if (nc) nc.innerHTML = noteChecksHtml(n);   // живий чек-лист без перерендеру (фокус не губиться)
    }
    else n.title = e.target.value;
    n.ts = Date.now();
    save();
    const s = document.getElementById('noteSaved');
    if (s) { s.hidden = false; s.textContent = 'Збережено о ' + new Date().toLocaleTimeString('uk-UA'); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && _dlgRes) { _dlgDone(null); return; }
  if (!ACC.current || !document.getElementById('accBackdrop').hidden || document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyN') {   // Ctrl+N / Ctrl+Alt+N — швидке додавання
    e.preventDefault();
    openQuickAdd();
    return;
  }
  if (e.key === 'Escape') {
    if (document.querySelector('.tsheet-bd')) return closeTaskSheet();
    _dlgDone(null);
    document.getElementById('modalBackdrop').hidden = true;
    document.getElementById('alarmBackdrop').hidden = true;
    document.getElementById('pvBackdrop').hidden = true;
  }
  if (e.key === 'Enter' && e.target.id === 'dlgIn') {
    document.querySelector('#dlgBox [data-dlg="ok"]')?.click();
  }
  if (e.key === 'Enter' && e.target.id === 'tText') {
    document.querySelector('[data-action="temp-add"]')?.click();
  }
  if (e.key === 'Enter' && e.target.id === 'qtText') {
    document.querySelector('[data-action="qt-add"]')?.click();
  }

  if (e.key === 'Enter' && e.target.id === 'dTitle') {
    document.querySelector('[data-action="dream-add"]')?.click();
  }
  if (e.key === 'Enter' && (e.target.id === 'qaTitle' || e.target.id === 'qaText')
      && e.target.tagName !== 'TEXTAREA') {
    document.querySelector('[data-action="qa-save"]')?.click();
  }
});

/* ================= drag&drop: ручний порядок завдань ================= */
function moveTask(src, dest) {
  const from = S.tasks.findIndex(t => t.id === src);
  const to = S.tasks.findIndex(t => t.id === dest);
  if (from < 0 || to < 0 || from === to) return;
  const [task] = S.tasks.splice(from, 1);
  S.tasks.splice(to, 0, task);
  S.tasks.forEach((t, i) => { t.order = i + 1; });
  save();
  render();
}

function moveManagerRow(row, target) {
  if (row === target || !target?.dataset.drag) return;
  const handle = row.querySelector('.task-handle');
  const focused = document.activeElement === handle;
  const below = row.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING;
  if (below) target.after(row); else target.before(row);
  moveTask(row.dataset.drag, target.dataset.drag);
  if (focused) handle.focus({preventScroll:true});
}
document.addEventListener('keydown', e => {
  if (!e.target.matches?.('.task-handle') || !['ArrowUp','ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const row = e.target.closest('.manage-row');
  moveManagerRow(row, e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling);
  row.scrollIntoView({block:'nearest'});
});

// Під час жесту показуємо лише місце вставки. Збереження — тільки на pointerup.
document.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.task-handle');
  if (!handle || !e.isPrimary || e.button !== 0) return;
  const row = handle.closest('.manage-row'), list = row.parentElement;
  const modal = list.closest('#modal');
  const scroller = getComputedStyle(list).overflowY === 'auto' ? list : modal;
  const start = row.getBoundingClientRect().top;
  const scroll = scroller.scrollTop;
  const events = new AbortController(), opts = {signal:events.signal};
  let y = e.clientY, frame, target = row;
  handle.setPointerCapture(e.pointerId);
  function position() {
    cancelAnimationFrame(frame);
    if (!row.isConnected || modal.parentElement.hidden) return finish();
    const box = scroller.getBoundingClientRect();
    const delta = y < box.top + 38 ? -8 : y > box.bottom - 38 ? 8 : 0;
    const prev = scroller.scrollTop;
    if (delta) scroller.scrollTop += delta;
    if (prev !== scroller.scrollTop) frame = requestAnimationFrame(position);
    const dy = y - e.clientY + scroller.scrollTop - scroll;
    row.style.transform = `translateY(${dy}px)`;
    row.classList.add('moving');
    target.classList.remove('drop-before','drop-after');
    target = row;
    const top = start + scroll - scroller.scrollTop;
    if (y >= top && y < top + row.offsetHeight) return;
    const down = y > top;
    for (let other = down ? row.nextElementSibling : row.previousElementSibling;
         other?.dataset.drag; other = down ? other.nextElementSibling : other.previousElementSibling) {
      const rect = other.getBoundingClientRect();
      if (down ? rect.top > y : rect.bottom < y) break;
      target = other;
    }
    if (target !== row) target.classList.add(down ? 'drop-after' : 'drop-before');
  }
  function finish(event) {
    if (event && event.pointerId !== e.pointerId) return;
    events.abort();
    cancelAnimationFrame(frame);
    row.style.transform = '';
    row.classList.remove('moving');
    target.classList.remove('drop-before','drop-after');
    if (event?.type === 'pointerup' && row.isConnected && !modal.parentElement.hidden) moveManagerRow(row, target);
  }
  handle.addEventListener('pointermove', ev => {
    if (ev.pointerId !== e.pointerId) return;
    y = ev.clientY;
    position();
  }, opts);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type, finish, opts);
  window.addEventListener('blur', () => finish(), opts);
});

/* Нативне перетягування у таблиці «Сьогодні». */
let ddSrc = null;
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('[data-drag]');
  if (!el) return;
  ddSrc = el.dataset.drag;
  try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ddSrc); } catch (x) {}
});
document.addEventListener('dragover', e => {
  if (!ddSrc) return;
  const row = e.target.closest && e.target.closest('tr[data-drag], .manage-row[data-drag]');
  if (!row || row.dataset.drag === ddSrc) return;
  e.preventDefault();
  try { e.dataTransfer.dropEffect = 'move'; } catch (x) {}
  document.querySelectorAll('.dd-over').forEach(x => x.classList.remove('dd-over'));
  row.classList.add('dd-over');
});
document.addEventListener('drop', e => {
  if (!ddSrc) return;
  const row = e.target.closest && e.target.closest('tr[data-drag], .manage-row[data-drag]');
  e.preventDefault();
  const src = ddSrc; ddSrc = null;
  document.querySelectorAll('.dd-over').forEach(x => x.classList.remove('dd-over'));
  if (!row || row.dataset.drag === src) return;
  moveTask(src, row.dataset.drag);
});
document.addEventListener('dragend', () => {
  ddSrc = null;
  document.querySelectorAll('.dd-over').forEach(x => x.classList.remove('dd-over'));
});

/* ================= запуск ================= */
let syncing = false;
function clearActiveProfile() {
  ACC.current = null;
  applyData({});
  S.ui = {tab:'today', range:'week', dayOffset:0, noteId:null};
  for (const id of ['view','gsHost','mainNav','rankBadge','modal']) document.getElementById(id).replaceChildren();
  document.getElementById('mainNav')._h = null;
  document.getElementById('modalBackdrop').hidden = true;
}
function _applyRaw(raw) {
  if (_saveTimer || localSaveFailed || document.activeElement?.matches('input,textarea,select')) return;
  let d;
  try { d = JSON.parse(raw); } catch { return; }
  if (!checkStore(d)) return;
  const id = ACC.current, previous = ACC.accounts[id];
  lastSaved = raw;
  ACC = d;
  if (!id || !d.accounts[id] || previous?.profile.pw !== d.accounts[id].profile.pw) {
    clearActiveProfile();
    showAccPicker(!Object.keys(d.accounts).length);
    return;
  }
  ACC.current = id;
  applyData(d.accounts[id].data);
  render();
}
async function sync() {
  if (!ACC.current) return;
  if (syncing) return; syncing = true;
  try {
    // дешевий поллінг: повний файл читаємо лише коли він реально змінився
    if (hasPy() && window.pywebview.api.stat) {
      const st = await window.pywebview.api.stat();
      const sig = st ? `${st.m}:${st.s}` : 'none';
      if (sig === sync._sig) return;
      const raw = await readRaw();
      sync._sig = sig;
      if (raw && raw !== lastSaved) _applyRaw(raw);
      return;
    }
    const raw = await readRaw();
    if (raw && raw !== lastSaved) _applyRaw(raw);
  } finally { syncing = false; }
}

/* режим «панель»: вікно #panel:<tab> — дзеркало вкладки на другий монітор */
const PANEL = location.protocol === 'file:' && location.hash.startsWith('#panel');
const PANEL_TAB = (location.hash.split(':')[1] || 'hero');

/* PWA-встановлення: перехоплюємо нативний промпт, інакше — .url ярлик */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });

/* зірки відгуку: підсвітка при наведенні */
document.addEventListener('mouseover', e => {
  const b = e.target.closest && e.target.closest('.acc-stars button');
  if (!b) return;
  const v = +b.dataset.v;
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('hot', +x.dataset.v <= v));
});
document.addEventListener('mouseout', e => {
  const b = e.target.closest && e.target.closest('.acc-stars button');
  if (!b) return;
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('hot'));
});

async function boot() {
  loadSnd();
  if (!hasPy() && typeof cloudInit === 'function') {
    try {
      // бібліотека вантажиться ліниво — чекаємо її (макс 3 с), інакше сесію не відновити вчасно
      if (typeof loadSupaLib === 'function')
        await Promise.race([loadSupaLib(), new Promise(r => setTimeout(r, 3000))]);
      if (cloudInit()) {
        await cloudSession();
        if (supaUser)
          await Promise.race([cloudPull(), new Promise(r => setTimeout(r, 3500))]);
      }
    } catch {}
  }
  if (!hasPy()) {
    document.body.classList.add('web');
    window.addEventListener('online', () => { if (!supa) cloudInit(); });
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
    // iOS: встановлена PWA має ізольоване стійке сховище + нотифікації — підказуємо встановити
    try {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
      if (ios && !installed && !localStorage.getItem('td.iosHint')) {
        localStorage.setItem('td.iosHint', '1');
        setTimeout(() => {
          if (typeof gToast === 'function')
            gToast('📲', 'Додай на головний екран', 'Поділитися → «На початковий екран» — працюватиме як застосунок, офлайн і без ризику втратити дані');
        }, 5000);
      }
    } catch {}
  }
  let raw = await readRaw();
  if (!loadStore(raw)) {   // файл міг бути зайнятий записом віджета — пробуємо ще раз
    await new Promise(r => setTimeout(r, 600));
    raw = await readRaw();
    if (!loadStore(raw) && raw) throw Error('Не вдалося прочитати локальні дані.');
  }
  // (у веб-версії персональна міграція акаунта 'main' прибрана — пароль не має жити у вихідному коді)
  lastSaved = raw || '';
  try { await migratePhotos(); } catch {}   // пронос старих необтиснених фото, що блокували збереження
  appReady = true;
  const ids = Object.keys(ACC.accounts);
  const requested = sessionStorage.getItem('td.open');
  sessionStorage.removeItem('td.open');
  if (requested && ids.includes(requested)) {
    if (ACC.accounts[requested].profile.pw) {
      ACC.current = null;
      showAccPicker();
      showAccPw(requested);
    } else enterAccount(requested);
  } else if (!ids.length) {   // перший запуск — створюємо акаунт через екран входу
    showAccPicker(true);
  } else if (PANEL && ACC.current && ACC.accounts[ACC.current] && !ACC.accounts[ACC.current].profile.pw) {
    enterAccount(ACC.current);          // панель — одразу в поточний акаунт, без вибору
  } else if (ids.length === 1 && !ACC.accounts[ids[0]].profile?.pw) {
    enterAccount(ids[0]);
  } else {
    ACC.current = null;
    showAccPicker();
  }
  const boot = document.getElementById('boot');            // сплеш гасне лише коли апка реально зібралась
  if (boot) { boot.classList.add('off'); setTimeout(() => boot.remove(), 400); }
}

function enterAccount(id, created = false) {
  if (!ACC.accounts[id]) { ACC.current = null; showAccPicker(true); return; }
  if (_saveTimer) _saveNow();          // дозаписати незбережені зміни попереднього акаунта
  if (localSaveFailed) return;
  const before = JSON.stringify(ACC.accounts[id]);
  if (ACC.current !== id) S.ui = {tab:'today', range:'week', dayOffset:0, noteId:null};
  ACC.current = id;
  applyData(ACC.accounts[id].data);
  if (typeof syncAccProfile === 'function') syncAccProfile();   // застарілі фото профілю підтягуємо з гри
  document.getElementById('accBackdrop').hidden = true;
  document.querySelector('.page').inert = false;
  if (PANEL) {
    document.body.classList.add('panel-mode');
    if (!enterAccount._tabSet) { S.ui.tab = PANEL_TAB; enterAccount._tabSet = true; }
  }
  // глибокі посилання з PWA-ярликів маніфесту: app.html#stats → відкрити «Статистику»
  if (!PANEL) {
    const h = (location.hash || '').replace(/^#/, '');
    if (TABS.some(([k]) => k === h)) { S.ui.tab = h; S.ui.dayOffset = 0; }
  }
  for (const t of S.tasks) if (!t.from && !t.date) t.from = fmtD(today());   // разовим (t.date) «діє з» не потрібно
  if (hasPy()) {
    document.getElementById('widgetBtn').hidden = false;
    document.getElementById('notesBtn').hidden = false;
    document.getElementById('timerBtn').hidden = false;
    document.getElementById('panelBtn').hidden = false;
  }
  ACC.accounts[id].data = packData();
  if (created || !lastSaved || JSON.stringify(ACC.accounts[id]) !== before) save();
  render();
  if (S.ui.tab === 'today') {
    maybeTour();
    yearReportAuto();
    weekReviewAuto();
    maybeDayCal();
  }
  syncBadge(_saveTimer ? 'saving' : cloudState());
  if (!enterAccount._iv) {
    enterAccount._iv = true;
    let renderedDate = fmtD(today());
    const refreshDay = () => {
      const ds = fmtD(today());
      if (!ACC.current || ds === renderedDate || document.hidden || document.activeElement?.matches('input,textarea,select')) return;
      renderedDate = ds;
      S.ui.dayOffset = 0;
      bumpDataRev();
      render();
    };
    setInterval(refreshDay, 30000);
    document.addEventListener('visibilitychange', refreshDay);
    setInterval(sync, 2000);
    setInterval(checkAlarms, 15000);
    checkAppUpdate();   // нативна апка: банер «доступне оновлення», якщо на проді новіша версія
    setInterval(eveningReminder, 300000); eveningReminder();
    setInterval(() => {
      // тихий запис часу в апці: БЕЗ бампа updatedAt і БЕЗ пушу в хмару —
      // інакше фонові записи перекривали б свіжі дані з інших пристроїв
      if (!document.hidden && ACC.current && ACC.accounts[ACC.current]) {
        S.appTime = (S.appTime || 0) + 60;
        ACC.accounts[ACC.current].data = packData();
        try {
          if (!hasPy() && !_saveTimer && !localSaveFailed && localStorage.getItem(LS_KEY) === lastSaved) {
            const qj = JSON.stringify(ACC);
            localStorage.setItem(LS_KEY, qj);
            lastSaved = qj;   // інакше sync() щохвилини бачив фантомну зміну і робив зайвий re-render
          }
        } catch {}
      }
    }, 60000);
    setInterval(() => {   // живий відлік таймера у стрічці + помодоро-фази
      pomoTick();
      const t = S.timer;
      if (t) {
        const lf = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : (t.left || 0);
        const txt = t.running && lf <= 0 ? '⏰ час!'
          : `${String(Math.floor(lf / 60)).padStart(2, '0')}:${String(Math.floor(lf % 60)).padStart(2, '0')}`;
        const timerDisplay = document.getElementById('timerDisplay');
        if (timerDisplay) timerDisplay.textContent = txt;
        const el2 = document.getElementById('gsTimer');
        if (el2) {
          const pre = t.mode === 'focus' ? '🍅 ' : t.mode === 'break' ? '☕ ' : '⏱ ';
          el2.textContent = txt === '⏰ час!' ? txt : pre + txt;
        }
        const el3 = document.querySelector('[data-tmrrow]');   // відлік на самому завданні
        if (el3) el3.textContent = txt;
        // простий таймер (без помодоро-режиму) добіг кінця → повноекранне сповіщення
        if (!t.mode && t.running && t.end - Date.now() <= 0) {
          t.running = false; t.left = 0;
          save();
          timerAlarm(t.label || 'Таймер');
        }
      }
    }, 1000);
  }
}

/* ================= екран входу / акаунти ================= */
const accAge = b => { if (!b) return ''; const d = new Date(b + 'T12:00:00'); if (isNaN(d)) return '';
  const a = Math.floor((today() - d) / 31557600000); return a > 0 ? ` · ${a} р.` : ''; };

/* екран підтвердження видалення акаунта — спільний для пікера і вікна акаунта */
function showAccDelete(id) {
  const p = ACC.accounts[id]?.profile || {};
  document.getElementById('accBox').innerHTML = `<h2>Видалити «${esc(p.name || 'Акаунт')}»?</h2>
    <div class="muted" style="margin-bottom:14px">Профіль і його прогрес буде видалено з пристрою.${cloudOn() ? ' Після синхронізації зміна пошириться на хмару й інші пристрої.' : ''}</div>
    <div class="acc-err" id="accDelErr" hidden>невірний пароль</div>
    ${p.pw ? '<input type="password" id="accDelPw" class="acc-in" placeholder="пароль акаунта" autocomplete="off">' : ''}
    <div class="modal-actions"><button class="btn ghost" data-action="acc-list">← назад</button>
      <button class="btn danger" data-action="acc-del-ok" data-id="${id}">Видалити</button></div>`;
  const i = document.getElementById('accDelPw'); if (i) i.focus();
}

function showAccPicker(first = false, back = false) {
  document.querySelector('.page').inert = true;
  const box = document.getElementById('accBox');
  const ids = Object.keys(ACC.accounts);
  const cards = ids.map(id => {
    const a = ACC.accounts[id], p = a.profile || {};
    const n = Object.keys((a.data || {}).log || {}).length;
    return `<div class="acc-card" data-action="acc-pick" data-id="${id}">
      <button class="acc-del" data-action="acc-del" data-id="${id}" title="видалити акаунт">✕</button>
      <div class="acc-ph">${p.photo ? `<img src="${p.photo}">` : '🧍'}</div>
      <b>${esc(p.name || 'Акаунт')}</b>
      <span class="acc-sub">${p.bday ? 'нар. ' + p.bday.split('-').reverse().join('.') + accAge(p.bday) : ''}${n ? ` · ${n} дн.` : ''}${p.pw ? ' · 🔒' : ''}</span>
    </div>`;
  }).join('');
  box.innerHTML = `<h2>Трекер дня</h2>
    <div class="muted" style="margin-bottom:16px">${first ? 'створи перший акаунт — у кожного свій прогрес' : 'обери акаунт'}</div>
    ${typeof cloudStatus === 'function' ? cloudStatus() : ''}
    <div class="acc-grid">${cards}
      <button class="acc-card acc-new" data-action="acc-new"><div class="acc-ph">+</div><b>Новий акаунт</b><span class="acc-sub">почати з нуля</span></button>
    </div>
    <button class="btn ghost sm" data-action="acc-import" style="margin-top:14px;width:100%;justify-content:center">📥 Імпорт акаунта з файлу</button>
    <div class="muted" style="margin-top:16px;font-size:11px;text-align:center;opacity:.75">
      <a href="privacy.html" style="color:inherit" target="_blank">Конфіденційність</a> ·
      <a href="terms.html" style="color:inherit" target="_blank">Умови використання</a> ·
      локально за замовчуванням · хмара — за бажанням</div>
    ${back ? '<button class="btn ghost" data-action="acc-cancel" style="margin-top:10px">Скасувати</button>' : ''}`;
  document.getElementById('accBackdrop').hidden = false;
}

/* статус хмари в екрані вибору акаунта */
function cloudStatus() {
  if (hasPy()) return '';
  if (supaUser) {
    const down = typeof cloudIsDown === 'function' && cloudIsDown();
    return `<div class="muted" style="margin-bottom:14px">☁ ${esc(supaUser.email || 'акаунт Google')} — ${syncConflict ? '<button data-action="sync-status">Дві версії прогресу</button>' : down ? '<span class="cloud-warn">хмара недоступна, дані локально</span>' : 'підключено'} · <a href="#" data-action="cloud-out">вийти</a></div>`;
  }
  return `<button class="btn ghost" data-action="cloud-in" style="width:100%;justify-content:center;margin-bottom:14px">🔵 Увійти через Google — синхронізація між пристроями</button>`;
}

function showAccPw(id, err) {
  const p = ACC.accounts[id]?.profile || {};
  document.getElementById('accBox').innerHTML = `<h2>${esc(p.name || 'Акаунт')}</h2>
    <div class="muted" style="margin-bottom:14px">введи пароль</div>
    ${err ? `<div class="acc-err">${err}</div>` : ''}
    <input type="password" id="accPw" class="acc-in" placeholder="пароль" autocomplete="off">
    <div class="modal-actions"><button class="btn ghost" data-action="acc-list">← назад</button>
      <button class="btn" data-action="acc-login" data-id="${id}">Увійти</button></div>`;
  const i = document.getElementById('accPw'); i.focus();
  i.onkeydown = e => { if (e.key === 'Enter') document.querySelector('[data-action="acc-login"]').click(); };
}

/* міста України по областях: обласні центри + значні міста/смт — вибір без помилок у написанні */
const CITIES_UA = {"Вінницька": ["Вінниця", "Жмеринка", "Могилів-Подільський", "Хмільник", "Козятин", "Ладижин", "Тульчин", "Гайсин", "Бар", "Калинівка", "Немирів", "Погребище", "Шаргород", "Ямпіль", "Іллінці", "Липовець"], "Волинська": ["Луцьк", "Володимир", "Ковель", "Нововолинськ", "Рожище", "Ківерці", "Локачі", "Маневичі", "Ратне", "Шацьк", "Любомль", "Горохів", "Камінь-Каширський"], "Дніпропетровська": ["Дніпро", "Кривий Ріг", "Кам'янське", "Нікополь", "Павлоград", "Новомосковськ", "Марганець", "Покров", "Жовті Води", "Синельникове", "Тернівка", "Першотравенськ", "Вільногірськ", "П'ятихатки", "Апостолове", "Петропавлівка", "Солоне", "Царичанка"], "Донецька": ["Донецьк", "Маріуполь", "Макіївка", "Горлівка", "Краматорськ", "Слов'янськ", "Бахмут", "Покровськ", "Костянтинівка", "Дружківка", "Лиман", "Торецьк", "Авдіївка", "Волноваха", "Добропілля", "Святогірськ", "Мирноград", "Селидове", "Угледар", "Ясинувата"], "Житомирська": ["Житомир", "Бердичів", "Коростень", "Новоград-Волинський", "Малин", "Овруч", "Радомишль", "Баранівка", "Олевськ", "Андрушівка", "Чуднів", "Попільня", "Ружин", "Народичі"], "Закарпатська": ["Ужгород", "Мукачево", "Хуст", "Берегове", "Виноградів", "Тячів", "Рахів", "Свалява", "Іршава", "Воловець", "Міжгір'я", "Великий Бичків", "Ясіня", "Солотвино"], "Запорізька": ["Запоріжжя", "Мелітополь", "Бердянськ", "Енергодар", "Токмак", "Пологи", "Василівка", "Дніпрорудне", "Гуляйполе", "Оріхів", "Приморськ", "Кам'янка-Дніпровська", "Кирилівка"], "Івано-Франківська": ["Івано-Франківськ", "Калуш", "Коломия", "Долина", "Бурштин", "Надвірна", "Болехів", "Снятин", "Городенка", "Тисмениця", "Косів", "Верховина", "Яремче", "Тлумач", "Рогатин", "Галич"], "Київська": ["Біла Церква", "Бровари", "Бориспіль", "Фастів", "Ірпінь", "Буча", "Вишневе", "Обухів", "Славутич", "Васильків", "Боярка", "Вишгород", "Гостомель", "Миронівка", "Сквира", "Узин", "Яготин", "Кагарлик", "Тетіїв", "Переяслав"], "Кіровоградська": ["Кропивницький", "Олександрія", "Світловодськ", "Знам'янка", "Долинська", "Гайворон", "Новомиргород", "Мала Виска", "Новоукраїнка", "Помічна", "Бобринець"], "Луганська": ["Луганськ", "Сєвєродонецьк", "Лисичанськ", "Рубіжне", "Алчевськ", "Кадіївка", "Кремінна", "Сватове", "Старобільськ", "Новопсков", "Біловодськ", "Марківка", "Троїцьке"], "Львівська": ["Львів", "Дрогобич", "Червоноград", "Стрий", "Самбір", "Трускавець", "Борислав", "Моршин", "Новий Розділ", "Золочів", "Броди", "Буськ", "Городок", "Жовква", "Кам'янка-Бузька", "Миколаїв", "Перемишляни", "Пустомити", "Радехів", "Сколе", "Сокаль", "Старий Самбір", "Стебник", "Турка", "Яворів", "Новояворівськ", "Жидачів", "Рава-Руська", "Винники"], "Миколаївська": ["Миколаїв", "Первомайськ", "Вознесенськ", "Южноукраїнськ", "Новий Буг", "Очаків", "Снігурівка", "Баштанка", "Нова Одеса", "Коблево"], "Одеська": ["Одеса", "Чорноморськ", "Ізмаїл", "Білгород-Дністровський", "Подільськ", "Южне", "Кілія", "Рені", "Балта", "Кодима", "Березівка", "Арциз", "Татарбунари", "Сарата", "Теплодар", "Біляївка", "Роздільна", "Вилкове", "Болград"], "Полтавська": ["Полтава", "Кременчук", "Горішні Плавні", "Лубни", "Миргород", "Гадяч", "Зіньків", "Карлівка", "Кобеляки", "Решетилівка", "Хорол", "Пирятин", "Гребінка", "Диканька", "Шишаки", "Чорнухи", "Нові Санжари"], "Рівненська": ["Рівне", "Вараш", "Дубно", "Острог", "Здолбунів", "Костопіль", "Сарни", "Радивилів", "Березне", "Корець", "Демидівка", "Млинів"], "Сумська": ["Суми", "Конотоп", "Шостка", "Охтирка", "Ромни", "Глухів", "Лебедин", "Путивль", "Білопілля", "Кролевець", "Буринь", "Тростянець", "Ворожба", "Недригайлів", "Ямпіль", "Середина-Буда"], "Тернопільська": ["Тернопіль", "Чортків", "Кременець", "Бережани", "Збараж", "Бучач", "Почаїв", "Залізці", "Гусятин", "Ланівці", "Шумськ", "Підволочиськ", "Скалат", "Теребовля", "Копичинці", "Зборів"], "Харківська": ["Харків", "Лозова", "Ізюм", "Куп'янськ", "Чугуїв", "Балаклія", "Мерефа", "Люботин", "Первомайський", "Вовчанськ", "Дергачі", "Зміїв", "Красноград", "Барвінкове", "Богодухів", "Валки", "Південне", "Солоницівка", "Пісочин"], "Херсонська": ["Херсон", "Нова Каховка", "Каховка", "Олешки", "Скадовськ", "Гола Пристань", "Генічеськ", "Чаплинка", "Берислав", "Таврійськ", "Калинівське", "Великі Копані", "Асканія-Нова"], "Хмельницька": ["Хмельницький", "Кам'янець-Подільський", "Шепетівка", "Нетішин", "Славута", "Старокостянтинів", "Полонне", "Ізяслав", "Волочиськ", "Городок", "Деражня", "Дунаївці", "Красилів", "Летичів", "Чорний Острів", "Ярмолинці"], "Черкаська": ["Черкаси", "Умань", "Сміла", "Золотоноша", "Канів", "Корсунь-Шевченківський", "Шпола", "Звенигородка", "Тальне", "Чигирин", "Христинівка", "Катеринопіль", "Маньківка", "Лисянка"], "Чернівецька": ["Чернівці", "Новодністровськ", "Хотин", "Сторожинець", "Кіцмань", "Заставна", "Вижниця", "Сокиряни", "Новоселиця", "Герца", "Вашківці"], "Чернігівська": ["Чернігів", "Ніжин", "Прилуки", "Бахмач", "Носівка", "Корюківка", "Ічня", "Козелець", "Ріпки", "Сновськ", "Мена", "Седнів", "Куликівка"], "АР Крим": ["Сімферополь", "Севастополь", "Керч", "Ялта", "Феодосія", "Євпаторія", "Алушта", "Бахчисарай", "Джанкой", "Судак", "Саки", "Армянськ", "Красноперекопськ", "Білогірськ", "Щолкіне", "Коктебель"], "м. Київ": ["Київ"]};

let accNewPhoto = null, accPackGet = null;
function showAccNew() {
  document.getElementById('accBox').innerHTML = `<h2>Новий акаунт</h2>
    <div id="createError" role="alert" class="acc-err"></div>
    <div class="acc-sec-h">👤 Хто ти</div>
    <div class="f-row"><label>Ім'я</label><input type="text" id="accName" class="acc-in" placeholder="напр. Дмитро" maxlength="30"></div>
    <div class="f-row"><label>День народження</label><input type="date" id="accBday" class="acc-in"></div>
    <div class="acc-sec-h">📍 Звідки ти</div>
    <div class="f-row"><label>Область</label><select id="accRegion" class="acc-in">
      <option value="">— не вказувати —</option>
      ${['Вінницька','Волинська','Дніпропетровська','Донецька','Житомирська','Закарпатська','Запорізька','Івано-Франківська','Київська','Кіровоградська','Луганська','Львівська','Миколаївська','Одеська','Полтавська','Рівненська','Сумська','Тернопільська','Харківська','Херсонська','Хмельницька','Черкаська','Чернівецька','Чернігівська','АР Крим','м. Київ'].map(r => `<option>${r}</option>`).join('')}
    </select></div>
    <div class="f-row"><label>Місто</label><select id="accCity" class="acc-in" disabled>
      <option value="">— спочатку оберіть область —</option>
    </select></div>
    <div class="acc-sec-h">🖼 Фото</div>
    <div class="f-row"><label>Фото профілю</label>
      <div style="display:flex;gap:10px;align-items:center">
        <span class="acc-ph sm" id="accPhotoPrev">${accNewPhoto ? `<img src="${accNewPhoto}">` : '🧍'}</span>
        <button class="btn ghost sm" data-action="acc-photo">Обрати фото</button>
        <input type="file" id="accPhotoFile" accept="image/*" hidden></div></div>
    <div class="acc-sec-h">🔒 Безпека — не обов'язково</div>
    <div class="f-row"><label>Локальний пароль</label><input type="password" id="accP1" class="acc-in" placeholder="Щонайменше 12 символів" autocomplete="new-password"></div>
    <div class="f-row"><label>Повтори пароль</label><input type="password" id="accP2" class="acc-in" placeholder="ще раз" autocomplete="new-password"></div>
    <div class="acc-sec-h">🚀 Старт</div>
    <div class="f-row"><label>Стартовий набір завдань</label>
      <div class="pack-grid" id="accPackGrid"></div></div>
    <div class="modal-actions"><button class="btn ghost" data-action="acc-list">← назад</button>
      <button class="btn" data-action="acc-create">Створити</button></div>`;
  accPackGet = renderPackGrid(document.getElementById('accPackGrid'), 'empty');
  document.getElementById('accRegion').addEventListener('change', ev => {
    const cs = document.getElementById('accCity');
    const list = CITIES_UA[ev.target.value] || [];
    cs.innerHTML = list.length
      ? '<option value="">— оберіть місто —</option>' + list.map(ct => `<option>${ct}</option>`).join('')
      : '<option value="">— спочатку оберіть область —</option>';
    cs.disabled = !list.length;
  });
  document.getElementById('accPhotoFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const photo = await openAvatarCropper(f);
    if (!photo) return;
    accNewPhoto = photo;
    document.getElementById('accPhotoPrev').innerHTML = `<img src="${accNewPhoto}">`;
  };
  document.getElementById('accName').focus();
}

let booted = false;
const start = () => {
  if (booted) return;
  booted = true;
  boot().catch(err => {
    console.error('boot:', err);
    const boot = document.getElementById('boot');
    boot.innerHTML = '<div style="color:white;max-width:380px;padding:24px">Не вдалося відкрити трекер. Перевір доступ браузера до сховища. Не очищай дані сайту.<p><button class="btn lime">Повторити</button></p></div>';
    boot.querySelector('button').onclick = () => location.reload();
  });
};
window.addEventListener('pywebviewready', start, { once: true });
if (location.protocol.startsWith('http')) {
  window.addEventListener('DOMContentLoaded', start, {once:true});
} else if (window.pywebview && window.pywebview.api) {
  start();
} else {
  // file:// у десктопному вікні — чекаємо на ін'єкцію pywebview api (до ~2с)
  let tries = 0;
  const iv = setInterval(() => {
    if ((window.pywebview && window.pywebview.api) || ++tries > 20) {
      clearInterval(iv);
      start();
    }
  }, 100);
}

// спливаюча підказка для графіків (data-tip)
(function(){
  let tip = null;
  document.addEventListener('mousemove', e => {
    const el = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!el) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; document.body.appendChild(tip); }
    tip.textContent = el.dataset.tip.split('|').join('\n');
    tip.hidden = false;
    const pad = 12, r = tip.getBoundingClientRect();
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  });
})();
