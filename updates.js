/* ---------- Центр оновлень: іконка у хедері + центральне вікно ---------- */
/* Формат запису: { d, i, t, x, imgs?:[...], custom?:'html-ключ' } — новіші ЗВЕРХУ.
   Записи додаються ТІЛЬКИ на прохання власника — нічого автоматично. */
const UPDATES = [
  {
    d: 'грудень 2026', i: '🖼', t: 'Панель оживає з твоїми фото',
    x: 'Раніше панель була одноманітною — три стандартні теми на вибір, і все. Тепер завантажуй власне фото: панель «Огляд дня», смуга звання і погон зливаються в одне безшовне полотно. Область кадру виставляється простим перетягуванням, видимість — повзунком. Синхронізується між усіма пристроями.',
    custom: 'bgCompare'
  },
];

/* ---------- Дорожня карта: заплановані оновлення (показуються окремим блоком) ---------- */
const ROADMAP = [
  { i: '👥', t: 'Друзі', x: 'Додавай друзів за кодом — бачитимете прогрес одне одного й підтримуватимете серії разом.' },
  { i: '🏆', t: 'Рейтинг між друзями', x: 'Тижневі таблиці лідерів: хто стабільніший, у кого довша серія, хто набрав більше балів.' },
  { i: '🎓', t: 'Наставник', x: 'Досвідчений користувач може стати наставником: бачить твої дні, підказує й допомагає тримати дисципліну.' },
  { i: '🌍', t: 'Світова статистика', x: 'Анонімні зведені дані всіх користувачів: середня продуктивність країни, найпопулярніші звички, рекордні серії.' },
  { i: '🌐', t: 'Нові мови інтерфейсу', x: 'Англійська, польська, німецька, французька та іспанська — Трекер дня стане зрозумілим для друзів за кордоном.' },
];

/* «до/після» для оновлення фону: стандартні теми vs фото користувача */
function bgCompareHTML() {
  const shot = (src, cap) =>
    `<img class="uc-shot" src="${src}" alt="${cap}" loading="lazy">`;
  return `<div class="uc-cmp">
    <div class="uc-cap">😴 як було — плоска однотонна панель</div>
    <div class="uc-row2">
      ${shot('updates/before1.jpg', 'темна тема')}
      ${shot('updates/before2.jpg', 'пісочна тема')}
    </div>
    <div class="uc-cap">🔥 як стало — фото заливає всю панель безшовно</div>
    <div class="uc-row3">
      ${shot('updates/after1.jpg', 'пасовисько')}
      ${shot('updates/after2.jpg', 'лучка')}
      ${shot('updates/after3.jpg', 'вітрильник')}
    </div>
  </div>`;
}

(function () {
  const css = document.createElement('style');
  css.textContent = `
.upd-btn{margin-left:auto;display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(30,40,16,.18);
  background:rgba(255,255,255,.55);color:#2a3320;font:700 13px/1 system-ui;padding:9px 15px;
  border-radius:999px;cursor:pointer;transition:transform .18s,box-shadow .18s,background .18s;backdrop-filter:blur(6px)}
.upd-btn:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(30,40,10,.18);background:#fff}
.upd-btn .upd-dot{width:7px;height:7px;border-radius:50%;background:#94b722;animation:updPulse 2s infinite}
@keyframes updPulse{0%,100%{opacity:.4;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}
.upd-bd{position:fixed;inset:0;background:rgba(14,18,9,.55);backdrop-filter:blur(5px);z-index:800;
  display:none;align-items:center;justify-content:center;padding:20px}
.upd-bd.open{display:flex}
.upd-win{width:min(760px,95vw);max-height:min(86vh,860px);display:flex;flex-direction:column;
  background:linear-gradient(165deg,#242b1d 0%,#171c12 100%);color:#eef2e6;border-radius:26px;
  box-shadow:0 40px 90px rgba(0,0,0,.5);overflow:hidden;
  animation:updIn .35s cubic-bezier(.2,1.1,.3,1)}
@keyframes updIn{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:none}}
.upd-head{padding:20px 24px 14px;display:flex;align-items:center;gap:12px;border-bottom:1px solid rgba(255,255,255,.08)}
.upd-head h2{margin:0;font-size:21px;letter-spacing:-.01em;flex:1}
.upd-close{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;
  width:34px;height:34px;border-radius:50%;font-size:14px;cursor:pointer;transition:background .2s}
.upd-close:hover{background:rgba(255,255,255,.16)}
.upd-list{flex:1;overflow-y:auto;padding:8px 24px 26px;scrollbar-width:thin}
.upd-item{display:flex;gap:15px;align-items:flex-start;padding:20px 4px;border-bottom:1px solid rgba(255,255,255,.06);
  opacity:0;transform:translateY(12px);transition:opacity .35s,transform .35s}
.upd-item.vis{opacity:1;transform:none}
.upd-item:last-child{border-bottom:none}
.upd-ico{flex:none;width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:22px;
  background:linear-gradient(145deg,rgba(200,227,90,.18),rgba(200,227,90,.05));border:1px solid rgba(200,227,90,.25)}
.upd-item h4{margin:0 0 5px;font-size:17px;color:#f2f6ea}
.upd-item p{margin:0;font-size:13.5px;line-height:1.6;color:#b6c0a8}
.upd-date{display:inline-block;margin-top:8px;font-size:10.5px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:#c8e35a;opacity:.9}
/* вітрина до/після */
.uc-cmp{margin-top:12px}
.uc-cap{font-size:12px;font-weight:700;color:#d8e2c6;margin:10px 0 7px}
.uc-row{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.uc-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.uc-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
.uc-shot{width:100%;display:block;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.35);
  border:1px solid rgba(255,255,255,.12);cursor:zoom-in;transition:transform .18s}
.uc-shot:hover{transform:scale(1.02)}
.upd-zoom{position:fixed;inset:0;z-index:900;background:rgba(8,10,5,.88);backdrop-filter:blur(6px);
  display:none;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}
.upd-zoom.open{display:flex}
.upd-zoom img{max-width:min(1100px,94vw);max-height:88vh;border-radius:16px;
  box-shadow:0 30px 90px rgba(0,0,0,.7);animation:updIn .3s cubic-bezier(.2,1.1,.3,1)}
.uc-photo{background-size:cover;background-position:center;border-radius:12px;height:80px}
/* дорожня карта */
.upd-roadmap{margin-top:26px;padding-top:20px;border-top:2px solid rgba(200,227,90,.25)}
.upd-rm{padding:18px 4px}
.upd-rm h4{margin-top:2px}
.upd-rm .upd-ico{margin-top:2px}
.upd-rm-h{font-size:19px;font-weight:800;color:#f2f6ea;padding:14px 0 2px}
.upd-rm-sub{font-size:12.5px;color:#8a9578;margin:0 0 4px}
.upd-rm .upd-ico{background:linear-gradient(145deg,rgba(120,150,220,.16),rgba(120,150,220,.04));border-color:rgba(120,150,220,.3)}
.upd-soon{display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
  color:#8fb4e8;border:1px solid rgba(120,150,220,.45);border-radius:999px;padding:2px 8px;vertical-align:2px;margin-left:6px}
@media(max-width:560px){.uc-row2,.uc-row3{grid-template-columns:1fr}}
`;
  document.head.appendChild(css);

  const nav = document.querySelector('.nav-in, header nav, .nav');
  const btn = document.createElement('button');
  btn.className = 'upd-btn';
  btn.innerHTML = '<span class="upd-dot"></span>Що нового';
  if (nav) nav.appendChild(btn); else { btn.style.cssText += ';position:fixed;top:14px;right:16px;z-index:600'; document.body.appendChild(btn); }

  const bd = document.createElement('div');
  bd.className = 'upd-bd';
  bd.innerHTML = `<div class="upd-win" role="dialog" aria-label="Оновлення">
    <div class="upd-head"><h2>✨ Що нового в Трекері</h2><button class="upd-close" title="закрити">✕</button></div>
    <div class="upd-list">${UPDATES.map(u => `
      <div class="upd-item">
        <div style="flex:1;min-width:0"><h4>${u.i} ${u.t}</h4><p>${u.x}</p>
          ${u.custom === 'bgCompare' ? bgCompareHTML() : ''}
          ${u.imgs ? `<div class="uc-row" style="margin-top:10px">${u.imgs.map(src => `<div class="uc-photo" style="background-image:url('${src}')"></div>`).join('')}</div>` : ''}
          <span class="upd-date">${u.d}</span></div>
      </div>`).join('')}
      <div class="upd-roadmap">
        <div class="upd-rm-h">🔭 Далі в планах</div>
        <p class="upd-rm-sub">те, над чим уже працюємо — з\'явиться в наступних оновленнях</p>
        ${ROADMAP.map(r => `
        <div class="upd-item upd-rm">
          <div class="upd-ico">${r.i}</div>
          <div style="flex:1;min-width:0"><h4>${r.t} <span class="upd-soon">скоро</span></h4><p>${r.x}</p></div>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
  document.body.appendChild(bd);

  const open = () => {
    bd.classList.add('open');
    bd.querySelectorAll('.upd-item').forEach((el, i) =>
      setTimeout(() => el.classList.add('vis'), 80 + i * 60));
  };
  const close = () => bd.classList.remove('open');
  window.openUpdates = open;
  if (window.UPD_NO_BTN) btn.style.display = 'none';
  btn.addEventListener('click', open);
  bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('.upd-close')) close(); });
  const zoom = document.createElement('div');
  zoom.className = 'upd-zoom';
  zoom.innerHTML = '<img alt="перегляд">';
  document.body.appendChild(zoom);
  zoom.addEventListener('click', () => zoom.classList.remove('open'));
  bd.addEventListener('click', e => {
    const img = e.target.closest('img.uc-shot');
    if (img) {
      zoom.querySelector('img').src = img.src;
      zoom.classList.add('open');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (zoom.classList.contains('open')) zoom.classList.remove('open');
      else close();
    }
  });
})();
