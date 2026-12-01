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

/* «до/після» для оновлення фону: стандартні теми vs фото користувача */
function bgCompareHTML() {
  const theme = (name, bg, fg) =>
    `<div class="uc-theme" style="background:${bg};color:${fg}"><b>Огляд дня</b><span>${name}</span></div>`;
  const photos = [6, 0, 5].map(n =>
    `<div class="uc-photo" style="background-image:url('updates/bg${n}.jpg')"><b>Огляд дня</b></div>`).join('');
  return `<div class="uc-cmp">
    <div class="uc-cap">😴 як було — три однакові теми</div>
    <div class="uc-row">
      ${theme('світла', 'linear-gradient(115deg,#e8ecdd,#cfd6bd)', '#3a4430')}
      ${theme('темна', 'linear-gradient(115deg,#46543f,#1d241c)', '#edf2e8')}
      ${theme('пісочна', 'linear-gradient(115deg,#8a6f4d,#4d3d28)', '#f5e9d2')}
    </div>
    <div class="uc-cap">🔥 як стало — твоє фото, твій настрій</div>
    <div class="uc-row">${photos}</div>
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
.upd-item{display:flex;gap:15px;padding:18px 0;border-bottom:1px solid rgba(255,255,255,.06);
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
.uc-theme,.uc-photo{height:92px;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;
  font-size:11px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.uc-theme b,.uc-photo b{font-size:13px}
.uc-photo{background-size:cover;background-position:center;position:relative;color:#fff;
  text-shadow:0 1px 6px rgba(0,0,0,.7)}
.uc-photo::before{content:'';position:absolute;inset:0;border-radius:12px;background:linear-gradient(180deg,rgba(16,22,15,.25),rgba(16,22,15,.6))}
.uc-photo b{position:relative}
@media(max-width:560px){.uc-row{grid-template-columns:1fr 1fr}.uc-theme,.uc-photo{height:74px}}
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
        <div class="upd-ico">${u.i}</div>
        <div style="flex:1;min-width:0"><h4>${u.t}</h4><p>${u.x}</p>
          ${u.custom === 'bgCompare' ? bgCompareHTML() : ''}
          ${u.imgs ? `<div class="uc-row" style="margin-top:10px">${u.imgs.map(src => `<div class="uc-photo" style="background-image:url('${src}')"></div>`).join('')}</div>` : ''}
          <span class="upd-date">${u.d}</span></div>
      </div>`).join('')}
    </div>
  </div>`;
  document.body.appendChild(bd);

  const open = () => {
    bd.classList.add('open');
    bd.querySelectorAll('.upd-item').forEach((el, i) =>
      setTimeout(() => el.classList.add('vis'), 80 + i * 60));
  };
  const close = () => bd.classList.remove('open');
  btn.addEventListener('click', open);
  bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('.upd-close')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
