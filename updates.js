/* ---------- Центр оновлень: іконка у хедері + центральне вікно ---------- */
/* Формат запису: { d:'дата', i:'емодзі', t:'заголовок', x:'опис' } — новіші ЗВЕРХУ.
   Записи додаються ТІЛЬКИ на прохання власника — нічого автоматично. */
const UPDATES = [
  { d: '01.12.2026', i: '💬', t: 'Апка заговорила по-людськи', x: 'Підбадьорюючі повідомлення з характером і гумором: перші дні — підтримка, повністю закритий день — привітання з мудрим нагадуванням про відпочинок.' },
  { d: '01.12.2026', i: '☁️', t: 'Синхронізація нарешті надійна', x: 'Знайшли і знешкодили підступного жука: фонові записи затирали хмарні дані. Тепер фон, фото і прогрес мандрують між пристроями без втрат.' },
  { d: '01.12.2026', i: '📱', t: 'Мобільна версія — нова якість', x: 'Шторка дій по завданню, компактна дата, меню в одній кнопці, стабільний масштаб без зуму, клавіатура більше не зсуває екран.' },
  { d: '01.12.2026', i: '🖥', t: 'Встановлення як застосунок', x: 'Трекер став справжнім застосунком: власне вікно без браузера, іконка на робочому столі й головному екрані телефона, робота офлайн.' },
  { d: '30.11.2026', i: '🎖', t: 'Погони ожили', x: 'Кожне звання має власні шеврони — від чистого погона рекрута до булев генерала. Разом з фоном панелі — справжня військова кампанія твого дня.' },
  { d: '28.11.2026', i: '🖼', t: 'Твій фон — твої правила', x: 'Власне фото панелі з інтерактивним кадруванням: просто тягниш фото як обкладинку — і панель звання продовжує полотно безшовно.' },
];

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
.upd-win{width:min(520px,94vw);max-height:min(80vh,720px);display:flex;flex-direction:column;
  background:linear-gradient(165deg,#242b1d 0%,#171c12 100%);color:#eef2e6;border-radius:26px;
  box-shadow:0 40px 90px rgba(0,0,0,.5);overflow:hidden;
  animation:updIn .35s cubic-bezier(.2,1.1,.3,1)}
@keyframes updIn{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:none}}
.upd-head{padding:20px 22px 14px;display:flex;align-items:center;gap:12px;border-bottom:1px solid rgba(255,255,255,.08)}
.upd-head h2{margin:0;font-size:19px;letter-spacing:-.01em;flex:1}
.upd-close{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;
  width:34px;height:34px;border-radius:50%;font-size:14px;cursor:pointer;transition:background .2s}
.upd-close:hover{background:rgba(255,255,255,.16)}
.upd-list{flex:1;overflow-y:auto;padding:6px 22px 22px;scrollbar-width:thin}
.upd-item{display:flex;gap:13px;padding:15px 0;border-bottom:1px solid rgba(255,255,255,.06);
  opacity:0;transform:translateY(12px);transition:opacity .35s,transform .35s}
.upd-item.vis{opacity:1;transform:none}
.upd-item:last-child{border-bottom:none}
.upd-ico{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:20px;
  background:linear-gradient(145deg,rgba(200,227,90,.18),rgba(200,227,90,.05));border:1px solid rgba(200,227,90,.25)}
.upd-item h4{margin:0 0 4px;font-size:14.5px;color:#f2f6ea}
.upd-item p{margin:0;font-size:12.5px;line-height:1.55;color:#b6c0a8}
.upd-date{display:inline-block;margin-top:6px;font-size:10px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:#c8e35a;opacity:.9}
`;
  document.head.appendChild(css);

  /* вставляємо кнопку в хедер праворуч — шукаємо навігацію сайту */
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
        <div><h4>${u.t}</h4><p>${u.x}</p><span class="upd-date">${u.d}</span></div>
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
