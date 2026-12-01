/* ---------- Центр оновлень: таймлайн новинок Трекера ---------- */
/* Формат запису: { d:'дата', i:'емодзі', t:'заголовок', x:'опис' } — новіші ЗВЕРХУ */
const UPDATES = [
  { d: '01.12.2026', i: '💬', t: 'Апка заговорила по-людськи', x: 'Підбадьорюючі повідомлення з характером і гумором: перші дні — підтримка, повністю закритий день — привітання з мудрим нагадуванням про відпочинок.' },
  { d: '01.12.2026', i: '☁️', t: 'Синхронізація нарешті надійна', x: 'Знайшли і знешкодили підступного жука: фонові записи затирали хмарні дані. Тепер фон, фото і прогрес мандрують між пристроями без втрат.' },
  { d: '01.12.2026', i: '📱', t: 'Мобільна версія — нова якість', x: 'Шторка дій по завданню, компактна дата, меню в одній кнопці, стабільний масштаб без зуму, клавіатура більше не зсуває екран.' },
  { d: '01.12.2026', i: '🖥', t: 'Встановлення як застосунок', x: 'Трекер став справжнім застосунком: власне вікно без браузера, іконка на робочому столі й головному екрані телефона, робота офлайн.' },
  { d: '30.11.2026', i: '🎖', t: 'Погони ожили', x: 'Кожне звання має власні шеврони — від чистого погона рекрута до булев генерала. Разом з фоном панелі — справжня військова кампанія твого дня.' },
  { d: '28.11.2026', i: '🖼', t: 'Твій фон — твої правила', x: 'Власне фото панелі з інтерактивним кадруванням: просто тягниш фото як обкладинку — і панель звання продовжує полотно безшовно.' },
  { d: '25.11.2026', i: '💬', t: 'Бібліотека цитат під контролем', x: 'Понад 500 настанов, свої цитати, редагування, пошук — і щодня нова цитата, що не повторюється, доки не мине коло.' },
  { d: '20.11.2026', i: '🏆', t: 'Досягнення і нагороди', x: 'Від «Першої крові» до «Місяця вогню» — колекція випробувань, які перетворюють дисципліну на полювання за трофеями.' },
  { d: '15.11.2026', i: '🌟', t: 'Мрії зі зтатискою', x: 'Великі цілі діляться на кроки, прив\'язані завдання дають бонусні бали — і кожен день видно, як мрія наближається.' },
  { d: '10.11.2026', i: '⚔️', t: 'Квести дня та скарбниця', x: 'Випадковий квест із подвійними балами, а ще економія палива й кави перетворюється на реальні гривні у скарбниці.' },
];

(function () {
  /* кнопка праворуч + панель таймлайну — все самодостатнє, просто підключити файл */
  const css = document.createElement('style');
  css.textContent = `
.upd-fab{position:fixed;right:0;top:38%;z-index:600;border:none;cursor:pointer;
  background:linear-gradient(135deg,#c8e35a,#94b722);color:#1e2416;font:700 13px/1 system-ui;
  padding:14px 10px;border-radius:14px 0 0 14px;box-shadow:-4px 6px 22px rgba(30,40,10,.3);
  writing-mode:vertical-rl;letter-spacing:.08em;transition:transform .2s,box-shadow .2s}
.upd-fab:hover{transform:translateX(-4px);box-shadow:-8px 8px 28px rgba(30,40,10,.4)}
.upd-fab::after{content:'';position:absolute;top:8px;left:6px;width:8px;height:8px;border-radius:50%;
  background:#fff;animation:updPulse 2s infinite}
@keyframes updPulse{0%,100%{opacity:.4;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
.upd-bd{position:fixed;inset:0;background:rgba(12,16,8,.5);backdrop-filter:blur(4px);z-index:700;
  opacity:0;pointer-events:none;transition:opacity .3s}
.upd-bd.open{opacity:1;pointer-events:auto}
.upd-panel{position:fixed;top:0;right:0;height:100%;width:min(420px,92vw);z-index:701;
  background:linear-gradient(165deg,#232a1c 0%,#161b11 100%);color:#eef2e6;
  transform:translateX(102%);transition:transform .38s cubic-bezier(.2,.9,.25,1);
  box-shadow:-14px 0 50px rgba(0,0,0,.45);display:flex;flex-direction:column;border-radius:22px 0 0 22px}
.upd-bd.open .upd-panel{transform:none}
.upd-head{padding:24px 22px 14px;display:flex;align-items:center;gap:12px;border-bottom:1px solid rgba(255,255,255,.08)}
.upd-head h2{margin:0;font-size:20px;letter-spacing:-.01em;flex:1}
.upd-close{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;
  width:36px;height:36px;border-radius:50%;font-size:15px;cursor:pointer;transition:background .2s}
.upd-close:hover{background:rgba(255,255,255,.16)}
.upd-list{flex:1;overflow-y:auto;padding:8px 22px 30px;scrollbar-width:thin}
.upd-item{display:flex;gap:14px;padding:16px 0;border-bottom:1px solid rgba(255,255,255,.06);
  opacity:0;transform:translateY(14px);transition:opacity .4s,transform .4s}
.upd-item.vis{opacity:1;transform:none}
.upd-ico{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;font-size:21px;
  background:linear-gradient(145deg,rgba(200,227,90,.18),rgba(200,227,90,.05));border:1px solid rgba(200,227,90,.25)}
.upd-item h4{margin:0 0 4px;font-size:15px;color:#f2f6ea}
.upd-item p{margin:0;font-size:13px;line-height:1.55;color:#b6c0a8}
.upd-date{display:inline-block;margin-top:7px;font-size:10.5px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:#c8e35a;opacity:.9}
.upd-foot{padding:12px 22px;font-size:11px;color:#8b9578;border-top:1px solid rgba(255,255,255,.08);text-align:center}
`;
  document.head.appendChild(css);

  const fab = document.createElement('button');
  fab.className = 'upd-fab';
  fab.title = 'Що нового в Трекері';
  fab.textContent = '✨ оновлення';
  document.body.appendChild(fab);

  const bd = document.createElement('div');
  bd.className = 'upd-bd';
  bd.innerHTML = `<div class="upd-panel" role="dialog" aria-label="Оновлення">
    <div class="upd-head"><h2>✨ Що нового</h2><button class="upd-close" title="закрити">✕</button></div>
    <div class="upd-list">${UPDATES.map(u => `
      <div class="upd-item">
        <div class="upd-ico">${u.i}</div>
        <div><h4>${u.t}</h4><p>${u.x}</p><span class="upd-date">${u.d}</span></div>
      </div>`).join('')}
    </div>
    <div class="upd-foot">Трекер дня — оновлюється щотижня 🚀</div>
  </div>`;
  document.body.appendChild(bd);

  const open = () => {
    bd.classList.add('open');
    bd.querySelectorAll('.upd-item').forEach((el, i) =>
      setTimeout(() => el.classList.add('vis'), 60 + i * 55));
  };
  const close = () => bd.classList.remove('open');
  fab.addEventListener('click', open);
  bd.addEventListener('click', e => { if (e.target === bd || e.target.closest('.upd-close')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
